"""Figure 5 Production Inference Cascade.

Stage-by-stage implementation of Ding et al. (2025) Figure 5:
  1. Preprocess (deterministic POS text normalization)
  2. Rulebased Engine (~63% traffic, <0.2ms regex rules)
  3. ESD Engine (~17% traffic, rapidfuzz + Decision Tree)
  4. Proprietary Decoder-Only (1.72M BPE-500 causal Transformer)
  5. ZIP-Scoped BM25Okapi Merchant Index
  6. Dual Confidence & Similarity Gate (conf >= tau_conf AND sim >= tau_sim)
"""

from __future__ import annotations

import time
from typing import Any, Dict, Optional

import torch
from tokenizers import Tokenizer

from ml.data.pos_noise_engine import normalize_pos_text
from ml.models.baselines import ESDEngine, RulebasedEngine
from ml.models.prop_decoder import PropDecoderOnly
from ml.retrieval.bm25_index import ZipBM25Index


class ProductionPipeline:
    def __init__(
        self,
        rule_engine: RulebasedEngine,
        esd_engine: ESDEngine,
        decoder: PropDecoderOnly,
        bpe_tokenizer: Tokenizer,
        bm25_index: ZipBM25Index,
        device: torch.device,
    ) -> None:
        self.rule_engine = rule_engine
        self.esd_engine = esd_engine
        self.decoder = decoder
        self.bpe_tokenizer = bpe_tokenizer
        self.bm25_index = bm25_index
        self.device = device

    def simulate(
        self,
        raw_text: str,
        zip_code: str,
        tau_conf: float = 0.65,
        tau_sim: float = 0.60,
        use_zip_filter: bool = True,
        use_trie_mask: bool = False,
    ) -> Dict[str, Any]:
        # Stage 1: Preprocess
        t0 = time.perf_counter()
        normalized = normalize_pos_text(raw_text)
        t_pre = (time.perf_counter() - t0) * 1000.0

        preprocess_stage = {
            "status": "passed",
            "input": raw_text,
            "output": normalized,
            "latency_ms": round(t_pre, 3),
        }

        # Stage 2: Rulebased
        t0 = time.perf_counter()
        rule_hit = self.rule_engine.predict(
            normalized,
            zip_code=zip_code,
            registry_by_name=self.bm25_index.by_name_records,
        )
        t_rule = (time.perf_counter() - t0) * 1000.0

        if rule_hit is not None:
            rule_stage = {
                "status": "matched",
                "matched_name": rule_hit["predicted_name"],
                "merchant_id": rule_hit["merchant_id"],
                "rule_pattern": rule_hit["rule_pattern"],
                "latency_ms": round(t_rule, 3),
            }
            return {
                "preprocess": preprocess_stage,
                "rulebased": rule_stage,
                "esd": {"status": "skipped", "reason": "Resolved by Rulebased Engine"},
                "decoder": {"status": "skipped", "reason": "Resolved by Rulebased Engine"},
                "bm25": {"status": "skipped", "reason": "Resolved by Rulebased Engine"},
                "gate": {
                    "status": "bypassed",
                    "tau_conf": tau_conf,
                    "tau_sim": tau_sim,
                    "passed": True,
                },
                "handled_by": "rulebased",
                "final_decision": "ENRICHED",
                "matched_merchant": {
                    "merchant_id": rule_hit["merchant_id"],
                    "canonical_name": rule_hit["predicted_name"],
                    "zip_code": rule_hit["zip_code"],
                    "confidence": 1.0,
                    "similarity": 1.0,
                },
            }

        rule_stage = {
            "status": "miss",
            "matched_name": None,
            "latency_ms": round(t_rule, 3),
        }

        # Stage 3: ESD (Enhanced String Distance)
        t0 = time.perf_counter()
        zip_cands = self.bm25_index.get_zip_merchants(zip_code) if use_zip_filter else self.bm25_index.records[:50]
        esd_hit, esd_top5 = self.esd_engine.predict(normalized, zip_cands)
        t_esd = (time.perf_counter() - t0) * 1000.0

        if esd_hit is not None:
            esd_stage = {
                "status": "matched",
                "matched_name": esd_hit["canonical_name"],
                "merchant_id": esd_hit["merchant_id"],
                "score": esd_hit["score"],
                "threshold": self.esd_engine.reject_threshold,
                "top5": esd_top5,
                "latency_ms": round(t_esd, 3),
            }
            return {
                "preprocess": preprocess_stage,
                "rulebased": rule_stage,
                "esd": esd_stage,
                "decoder": {"status": "skipped", "reason": "Resolved by ESD Engine"},
                "bm25": {"status": "skipped", "reason": "Resolved by ESD Engine"},
                "gate": {
                    "status": "bypassed",
                    "tau_conf": tau_conf,
                    "tau_sim": tau_sim,
                    "passed": True,
                },
                "handled_by": "esd",
                "final_decision": "ENRICHED",
                "matched_merchant": {
                    "merchant_id": esd_hit["merchant_id"],
                    "canonical_name": esd_hit["canonical_name"],
                    "zip_code": esd_hit["zip_code"],
                    "confidence": esd_hit["score"],
                    "similarity": esd_hit["lexical_sim"],
                },
            }

        esd_stage = {
            "status": "rejected",
            "top_score": esd_top5[0]["score"] if esd_top5 else 0.0,
            "threshold": self.esd_engine.reject_threshold,
            "top5": esd_top5,
            "latency_ms": round(t_esd, 3),
        }

        # Stage 4: Proprietary Decoder-Only (1.72M)
        allowed_names = self.bm25_index.get_zip_names(zip_code) if use_trie_mask else None
        t0 = time.perf_counter()
        pred_name, confidence, token_steps = self.decoder.generate(
            normalized,
            tokenizer=self.bpe_tokenizer,
            device=self.device,
            allowed_names=allowed_names,
        )
        t_dec = (time.perf_counter() - t0) * 1000.0

        decoder_stage = {
            "status": "generated",
            "predicted_name": pred_name,
            "confidence": confidence,
            "trie_constrained": bool(use_trie_mask and allowed_names),
            "token_steps": token_steps,
            "latency_ms": round(t_dec, 3),
        }

        # Stage 5: ZIP-Scoped BM25Okapi Retrieval
        t0 = time.perf_counter()
        bm25_top5 = self.bm25_index.search(
            pred_name,
            zip_code=zip_code,
            top_k=5,
            use_zip_filter=use_zip_filter,
        )
        t_bm25 = (time.perf_counter() - t0) * 1000.0

        best = bm25_top5[0] if bm25_top5 else None
        sim_score = best["score"] if best else 0.0

        bm25_stage = {
            "status": "retrieved" if best else "empty",
            "zip_filtered": use_zip_filter,
            "top_candidate": best,
            "top5": bm25_top5,
            "similarity": sim_score,
            "latency_ms": round(t_bm25, 3),
        }

        # Stage 6: Dual Confidence & Similarity Gate
        passed = bool(best is not None and confidence >= tau_conf and sim_score >= tau_sim)
        gate_stage = {
            "status": "passed" if passed else "rejected",
            "tau_conf": tau_conf,
            "tau_sim": tau_sim,
            "confidence": confidence,
            "similarity": sim_score,
            "passed": passed,
        }

        return {
            "preprocess": preprocess_stage,
            "rulebased": rule_stage,
            "esd": esd_stage,
            "decoder": decoder_stage,
            "bm25": bm25_stage,
            "gate": gate_stage,
            "handled_by": "decoder_bm25" if passed else "unmatched",
            "final_decision": "ENRICHED" if passed else "ABSTAIN_RAW",
            "matched_merchant": (
                {
                    "merchant_id": best["merchant_id"],
                    "canonical_name": best["canonical_name"],
                    "zip_code": best["zip_code"],
                    "confidence": confidence,
                    "similarity": sim_score,
                }
                if passed and best
                else None
            ),
        }
