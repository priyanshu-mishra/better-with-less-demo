"""Unified Inference Bundle for Arena & Production Pipeline.

Loads the portable `artifacts/` directory (tokenizers, 3 PyTorch checkpoints,
ESD tree, Rulebased regex engine, ZIP-BM25 index, and Bi-Encoder vector index)
and exposes:
  - `tokenize(text)`
  - `run_arena(raw_text, zip_code, use_zip_filter, use_trie_mask, tau_conf, tau_sim)`
  - `simulate_pipeline(raw_text, zip_code, tau_conf, tau_sim, use_zip_filter, use_trie_mask)`
"""

from __future__ import annotations

import json
import re
import time
import zlib
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
import torch

from ml.data.pos_noise_engine import (
    _random_receipt_hash,
    _random_store_id,
    abbreviate_words,
    corrupt_merchant_name,
    drop_vowels,
    normalize_pos_text,
)
from ml.models.baselines import ESDEngine, RulebasedEngine
from ml.models.prop_decoder import DecoderConfig, PropDecoderOnly
from ml.models.prop_encdec import EncDecConfig, PropEncDec
from ml.models.prop_encoder import EncoderConfig, PropEncoderOnly
from ml.retrieval.bm25_index import ZipBM25Index
from ml.retrieval.production_pipeline import ProductionPipeline
from ml.retrieval.vector_index import ZipVectorIndex
from ml.tokenizers.train_tokenizers import load_tokenizers, tokenize_comparison
from ml.train_all import resolve_device


STRESS_LEVELS: List[Dict[str, Any]] = [
    {"level": 0, "label": "Clean"},
    {"level": 1, "label": "Casing & spacing"},
    {"level": 2, "label": "Aggregator prefix"},
    {"level": 3, "label": "Vowel drop / abbreviation"},
    {"level": 4, "label": "Receipt hash + store ID"},
    {"level": 5, "label": "22-char truncation"},
]
_STRESS_PREFIXES = ["SQ *", "GOOGLE *", "TST*", "PAYPAL *", "SP *", "PP*"]
_STRESS_SEPS = ["  ", "-", ".", " "]
_STRESS_TRAIL = ["", ".", ",", ""]


def stress_seed(merchant_name: str) -> int:
    return zlib.crc32(merchant_name.encode("utf-8")) & 0x7FFFFFFF


def make_stress_text(merchant_name: str, level: int, seed: Optional[int] = None) -> str:
    """Deterministic cumulative corruption ladder (levels 0..5).

    All random draws happen up front in a fixed order, so level k+1 is strictly
    level k plus one extra corruption.
    """
    level = int(max(0, min(5, level)))
    seed = stress_seed(merchant_name) if seed is None else seed
    rng = np.random.default_rng(seed)
    sep = _STRESS_SEPS[int(rng.integers(0, len(_STRESS_SEPS)))]
    trail = _STRESS_TRAIL[int(rng.integers(0, len(_STRESS_TRAIL)))]
    prefix = _STRESS_PREFIXES[int(rng.integers(0, len(_STRESS_PREFIXES)))]
    mode = int(rng.integers(0, 2))
    sub_rng = np.random.default_rng(int(rng.integers(0, 2**31 - 1)))
    store = _random_store_id(rng)
    receipt = _random_receipt_hash(rng, 6, 9)

    words = merchant_name.upper().split()
    if level >= 3:
        orig = list(words)
        if mode == 0:
            words = drop_vowels(" ".join(words), sub_rng, aggressive=False).split()
        else:
            words = abbreviate_words(" ".join(words), sub_rng).split()
        if words == orig:  # guarantee level 3 actually corrupts the name
            words = drop_vowels(" ".join(orig), sub_rng, aggressive=True).split()
    body = " ".join(words)
    if level >= 1:
        body = sep.join(words) + trail
        body = "".join(c.lower() if i % 3 == 1 else c for i, c in enumerate(body))
    text = body
    if level >= 2:
        text = f"{prefix} {body}" if prefix.endswith(" *") else f"{prefix}{body}"
    if level >= 4:
        text = f"{text} {store} {receipt}"
    if level >= 5:
        text = re.sub(r"\s+", " ", text).strip()[:22].rstrip()
    return text


class InferenceBundle:
    def __init__(self, artifacts_dir: Path, device_str: str = "auto") -> None:
        self.artifacts_dir = artifacts_dir
        self.device = resolve_device(device_str)

        manifest_path = artifacts_dir / "manifest.json"
        self.manifest: Dict[str, Any] = (
            json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
        )

        # Load registry & tokenizers
        self.registry_df = pd.read_parquet(artifacts_dir / "data" / "merchant_registry.parquet")
        self.tokenizers = load_tokenizers(artifacts_dir / "tokenizers")

        # Load 3 PyTorch checkpoints
        model_dir = artifacts_dir / "models"

        dec_ckpt = torch.load(model_dir / "prop_decoder.pt", map_location=self.device, weights_only=True)
        self.decoder = PropDecoderOnly(DecoderConfig(**dec_ckpt["config"])).to(self.device)
        self.decoder.load_state_dict(dec_ckpt["state_dict"])
        self.decoder.eval()

        encdec_ckpt = torch.load(model_dir / "prop_encdec.pt", map_location=self.device, weights_only=True)
        self.encdec = PropEncDec(EncDecConfig(**encdec_ckpt["config"])).to(self.device)
        self.encdec.load_state_dict(encdec_ckpt["state_dict"])
        self.encdec.eval()

        enc_ckpt = torch.load(model_dir / "prop_encoder.pt", map_location=self.device, weights_only=True)
        self.encoder = PropEncoderOnly(EncoderConfig(**enc_ckpt["config"])).to(self.device)
        self.encoder.load_state_dict(enc_ckpt["state_dict"])
        self.encoder.eval()

        # Load baselines
        chain_names = self.registry_df[
            self.registry_df["is_chain"].astype(str).str.lower() == "true"
        ]["canonical_name"].tolist()
        self.rule_engine = RulebasedEngine(extra_chain_names=chain_names)
        self.esd_engine = ESDEngine.load(model_dir / "esd_tree.joblib")

        # Build / load retrieval indices
        self.bm25_index = ZipBM25Index(self.registry_df)
        emb_path = model_dir / "encoder_catalog_embs.npy"
        vec_idx_time = float(self.manifest.get("index_seconds", {}).get("vector", 0.0))
        if emb_path.exists():
            self.vec_index = ZipVectorIndex.from_saved(
                self.registry_df, emb_path, index_time_s=vec_idx_time
            )
        else:
            self.vec_index = ZipVectorIndex.build(
                self.registry_df, self.encoder, self.tokenizers["wordpiece_1000"], self.device
            )

        # Optional [EXTENSION] BM25 -> TinyCrossEncoder reranker (contract section 1).
        self.cross_encoder = None
        self._ce_rerank = None
        try:
            from ml.models.cross_encoder import load_cross_encoder, rerank

            ce_path = model_dir / "cross_encoder.pt"
            if ce_path.exists():
                self.cross_encoder = load_cross_encoder(ce_path, self.device)
                self.cross_encoder.eval()
                self._ce_rerank = rerank
        except (ImportError, FileNotFoundError):
            self.cross_encoder = None
            self._ce_rerank = None
        self._embedding_space_cache: Optional[Dict[str, Any]] = None

        self.pipeline = ProductionPipeline(
            rule_engine=self.rule_engine,
            esd_engine=self.esd_engine,
            decoder=self.decoder,
            bpe_tokenizer=self.tokenizers["bpe_500"],
            bm25_index=self.bm25_index,
            device=self.device,
        )

    @property
    def models_loaded(self) -> List[str]:
        ids = ["prop_decoder", "prop_encdec", "prop_encoder", "esd", "rulebased"]
        if self.cross_encoder is not None:
            ids.append("bm25_cross_encoder")
        return ids

    # ------------------------------------------------------------------ cross-encoder
    def cross_encoder_rerank(
        self, norm_text: str, zip_code: str, use_zip_filter: bool = True, top_k: int = 5
    ) -> List[Dict[str, Any]]:
        """ZIP-BM25 top-k -> TinyCrossEncoder rerank. Returns candidates sorted by ce_score."""
        if self.cross_encoder is None or self._ce_rerank is None:
            return []
        cands = self.bm25_index.search(
            norm_text, zip_code=zip_code, top_k=top_k, use_zip_filter=use_zip_filter
        )
        if not cands:
            return []
        ranked = self._ce_rerank(
            self.cross_encoder,
            self.tokenizers["wordpiece_1000"],
            norm_text,
            [c["canonical_name"] for c in cands],
            self.device,
        )
        out: List[Dict[str, Any]] = []
        for idx, score in ranked:
            c = cands[int(idx)]
            out.append(
                {
                    "merchant_id": c["merchant_id"],
                    "canonical_name": c["canonical_name"],
                    "zip_code": c["zip_code"],
                    "bm25_score": c["score"],
                    "ce_score": round(float(score), 4),
                }
            )
        return out

    def tokenize(self, text: str) -> Dict[str, List[str]]:
        return tokenize_comparison(text, self.tokenizers)

    def run_arena(
        self,
        raw_text: str,
        zip_code: str,
        use_zip_filter: bool = True,
        use_trie_mask: bool = False,
        tau_conf: float = 0.65,
        tau_sim: float = 0.60,
        trie_mode: str = "greedy",
    ) -> Dict[str, Any]:
        if trie_mode not in ("greedy", "rescore"):
            raise ValueError(f"trie_mode must be 'greedy' or 'rescore', got {trie_mode!r}")
        norm = normalize_pos_text(raw_text)
        tokenization = self.tokenize(norm)
        allowed_names = self.bm25_index.get_zip_names(zip_code) if use_trie_mask else None

        models_out: List[Dict[str, Any]] = []

        # 1. Proprietary Decoder-Only (1.72M)
        t0 = time.perf_counter()
        dec_scores: Optional[List[Dict[str, Any]]] = None
        if use_trie_mask and trie_mode == "rescore" and allowed_names:
            # [EXTENSION] whole-name rescoring of the ZIP catalog instead of greedy trie walk
            dec_scores = self.decoder.score_candidates(
                norm, self.tokenizers["bpe_500"], self.device, list(dict.fromkeys(allowed_names))
            )
        if dec_scores:
            dec_pred, dec_conf, dec_steps = dec_scores[0]["name"], float(dec_scores[0]["prob"]), []
        else:
            dec_scores = None
            dec_pred, dec_conf, dec_steps = self.decoder.generate(
                norm,
                tokenizer=self.tokenizers["bpe_500"],
                device=self.device,
                allowed_names=allowed_names,
            )
        dec_cands = self.bm25_index.search(
            dec_pred, zip_code=zip_code, top_k=5, use_zip_filter=use_zip_filter
        )
        dec_lat = (time.perf_counter() - t0) * 1000.0
        dec_top = dec_cands[0] if dec_cands else None
        dec_sim = float(dec_top["score"]) if dec_top else 0.0
        models_out.append(
            {
                "id": "prop_decoder",
                "name": f"Proprietary Decoder-Only ({self.decoder.count_parameters() / 1e6:.2f}M)",
                "predicted_name": dec_pred,
                "matched_merchant_id": dec_top["merchant_id"] if dec_top else None,
                "matched_merchant_name": dec_top["canonical_name"] if dec_top else None,
                "latency_ms": round(dec_lat, 2),
                "confidence": round(dec_conf, 4),
                "similarity": round(dec_sim, 4),
                "passed_gate": bool(dec_top and dec_conf >= tau_conf and dec_sim >= tau_sim),
                "token_steps": dec_steps,
                "top5_candidates": [
                    {
                        "merchant_id": c["merchant_id"],
                        "canonical_name": c["canonical_name"],
                        "zip_code": c["zip_code"],
                        "score": c["score"],
                    }
                    for c in dec_cands
                ],
                **({"candidate_scores": dec_scores} if dec_scores is not None else {}),
            }
        )

        # 2. Proprietary Encoder-Decoder (1.52M)
        t0 = time.perf_counter()
        ed_pred, ed_conf, ed_steps = self.encdec.generate(
            norm,
            tokenizer=self.tokenizers["bpe_500"],
            device=self.device,
            allowed_names=allowed_names,
        )
        ed_cands = self.bm25_index.search(
            ed_pred, zip_code=zip_code, top_k=5, use_zip_filter=use_zip_filter
        )
        ed_lat = (time.perf_counter() - t0) * 1000.0
        ed_top = ed_cands[0] if ed_cands else None
        ed_sim = float(ed_top["score"]) if ed_top else 0.0
        models_out.append(
            {
                "id": "prop_encdec",
                "name": f"Proprietary Encoder-Decoder ({self.encdec.count_parameters() / 1e6:.2f}M)",
                "predicted_name": ed_pred,
                "matched_merchant_id": ed_top["merchant_id"] if ed_top else None,
                "matched_merchant_name": ed_top["canonical_name"] if ed_top else None,
                "latency_ms": round(ed_lat, 2),
                "confidence": round(ed_conf, 4),
                "similarity": round(ed_sim, 4),
                "passed_gate": bool(ed_top and ed_conf >= tau_conf and ed_sim >= tau_sim),
                "token_steps": ed_steps,
                "top5_candidates": [
                    {
                        "merchant_id": c["merchant_id"],
                        "canonical_name": c["canonical_name"],
                        "zip_code": c["zip_code"],
                        "score": c["score"],
                    }
                    for c in ed_cands
                ],
            }
        )

        # 3. Proprietary Encoder-Only Bi-Encoder (11.03M)
        t0 = time.perf_counter()
        q_emb = self.encoder.encode_texts(
            [norm], tokenizer=self.tokenizers["wordpiece_1000"], device=self.device, batch_size=1
        )[0]
        enc_cands = self.vec_index.search_embedding(
            q_emb, zip_code=zip_code, top_k=5, use_zip_filter=use_zip_filter
        )
        enc_lat = (time.perf_counter() - t0) * 1000.0
        enc_top = enc_cands[0] if enc_cands else None
        enc_sim = float(enc_top["score"]) if enc_top else 0.0
        models_out.append(
            {
                "id": "prop_encoder",
                "name": f"Proprietary Encoder-Only ({self.encoder.count_parameters() / 1e6:.2f}M)",
                "predicted_name": enc_top["canonical_name"] if enc_top else "",
                "matched_merchant_id": enc_top["merchant_id"] if enc_top else None,
                "matched_merchant_name": enc_top["canonical_name"] if enc_top else None,
                "latency_ms": round(enc_lat, 2),
                "confidence": round(enc_sim, 4),
                "similarity": round(enc_sim, 4),
                "passed_gate": bool(enc_top and enc_sim >= tau_sim),
                "token_steps": [],
                "top5_candidates": [
                    {
                        "merchant_id": c["merchant_id"],
                        "canonical_name": c["canonical_name"],
                        "zip_code": c["zip_code"],
                        "score": c["score"],
                    }
                    for c in enc_cands
                ],
            }
        )

        # 4. ESD (String Distance + Decision Tree)
        t0 = time.perf_counter()
        zip_pool = (
            self.bm25_index.get_zip_merchants(zip_code)
            if use_zip_filter and self.bm25_index.get_zip_merchants(zip_code)
            else self.bm25_index.records[:100]
        )
        esd_hit, esd_cands = self.esd_engine.predict(norm, zip_pool)
        esd_lat = (time.perf_counter() - t0) * 1000.0
        esd_top = esd_cands[0] if esd_cands else None
        esd_score = float(esd_top["score"]) if esd_top else 0.0
        models_out.append(
            {
                "id": "esd",
                "name": "ESD (String Distance + Tree)",
                "predicted_name": esd_top["canonical_name"] if esd_top else "",
                "matched_merchant_id": esd_hit["merchant_id"] if esd_hit else None,
                "matched_merchant_name": esd_hit["canonical_name"] if esd_hit else None,
                "latency_ms": round(esd_lat, 2),
                "confidence": round(esd_score, 4),
                "similarity": round(float(esd_top["lexical_sim"]) if esd_top else 0.0, 4),
                "passed_gate": bool(esd_hit is not None),
                "token_steps": [],
                "top5_candidates": [
                    {
                        "merchant_id": c["merchant_id"],
                        "canonical_name": c["canonical_name"],
                        "zip_code": c["zip_code"],
                        "score": c["score"],
                    }
                    for c in esd_cands
                ],
            }
        )

        # 5. Rulebased (Regex Engine)
        t0 = time.perf_counter()
        rule_hit = self.rule_engine.predict(
            norm, zip_code=zip_code, registry_by_name=self.bm25_index.by_name_records
        )
        rule_lat = (time.perf_counter() - t0) * 1000.0
        models_out.append(
            {
                "id": "rulebased",
                "name": "Rulebased (Regex Engine)",
                "predicted_name": rule_hit["predicted_name"] if rule_hit else "",
                "matched_merchant_id": rule_hit["merchant_id"] if rule_hit else None,
                "matched_merchant_name": rule_hit["predicted_name"] if rule_hit else None,
                "latency_ms": round(rule_lat, 2),
                "confidence": 1.0 if rule_hit else 0.0,
                "similarity": 1.0 if rule_hit else 0.0,
                "passed_gate": bool(rule_hit is not None),
                "token_steps": [],
                "top5_candidates": (
                    [
                        {
                            "merchant_id": rule_hit["merchant_id"] or "",
                            "canonical_name": rule_hit["predicted_name"],
                            "zip_code": rule_hit["zip_code"],
                            "score": 1.0,
                        }
                    ]
                    if rule_hit
                    else []
                ),
            }
        )

        # 6. [EXTENSION] ZIP-BM25 Top-5 -> TinyCrossEncoder (only when checkpoint present)
        if self.cross_encoder is not None:
            t0 = time.perf_counter()
            ce_ranked = self.cross_encoder_rerank(norm, zip_code, use_zip_filter)
            ce_lat = (time.perf_counter() - t0) * 1000.0
            ce_top = ce_ranked[0] if ce_ranked else None
            ce_score = float(ce_top["ce_score"]) if ce_top else 0.0
            models_out.append(
                {
                    "id": "bm25_cross_encoder",
                    "name": f"BM25 + Cross-Encoder ({self.cross_encoder.count_parameters() / 1e6:.2f}M)",
                    "predicted_name": ce_top["canonical_name"] if ce_top else "",
                    "matched_merchant_id": ce_top["merchant_id"] if ce_top else None,
                    "matched_merchant_name": ce_top["canonical_name"] if ce_top else None,
                    "latency_ms": round(ce_lat, 2),
                    "confidence": round(ce_score, 4),
                    "similarity": round(ce_score, 4),
                    "passed_gate": bool(ce_top and ce_score >= tau_sim),
                    "token_steps": [],
                    "top5_candidates": [
                        {
                            "merchant_id": c["merchant_id"],
                            "canonical_name": c["canonical_name"],
                            "zip_code": c["zip_code"],
                            "score": c["ce_score"],
                        }
                        for c in ce_ranked
                    ],
                }
            )

        # Determine which Figure 5 cascade stage handles this transaction
        if rule_hit is not None:
            pipeline_stage = "rulebased"
        elif esd_hit is not None:
            pipeline_stage = "esd"
        elif dec_top and dec_conf >= tau_conf and dec_sim >= tau_sim:
            pipeline_stage = "decoder_bm25"
        else:
            pipeline_stage = "unmatched"

        return {
            "tokenization": tokenization,
            "models": models_out,
            "pipeline_stage": pipeline_stage,
        }

    def simulate_pipeline(
        self,
        raw_text: str,
        zip_code: str,
        tau_conf: float = 0.65,
        tau_sim: float = 0.60,
        use_zip_filter: bool = True,
        use_trie_mask: bool = False,
    ) -> Dict[str, Any]:
        return self.pipeline.simulate(
            raw_text=raw_text,
            zip_code=zip_code,
            tau_conf=tau_conf,
            tau_sim=tau_sim,
            use_zip_filter=use_zip_filter,
            use_trie_mask=use_trie_mask,
        )


    # ------------------------------------------------------------------ attention
    def attention(self, raw_text: str, zip_code: str = "") -> Dict[str, Any]:
        """Writer (decoder) attention X-ray, unconstrained greedy decode (contract section 3)."""
        norm = normalize_pos_text(raw_text)
        pred, conf, _steps, attn = self.decoder.generate(
            norm,
            tokenizer=self.tokenizers["bpe_500"],
            device=self.device,
            return_attention=True,
        )
        attn["predicted_name"] = pred
        return attn

    # ------------------------------------------------------------------ stress test
    def stress(self, merchant_name: str, zip_code: str, level: int) -> Dict[str, Any]:
        """Run every available model on one stress level of a merchant. Returns {raw_text, results}."""
        raw = make_stress_text(merchant_name, level)
        rows = self.registry_df[
            (self.registry_df["canonical_name"] == merchant_name)
            & (self.registry_df["zip_code"].astype(str) == str(zip_code))
        ]
        merchant_id = str(rows.iloc[0]["merchant_id"]) if len(rows) else None
        arena = self.run_arena(raw, zip_code, use_zip_filter=True, use_trie_mask=False)
        results: Dict[str, Any] = {}
        for m in arena["models"]:
            pred = m["matched_merchant_name"] or m["predicted_name"] or ""
            correct = bool(
                (merchant_id and m["matched_merchant_id"] == merchant_id)
                or pred.strip().lower() == merchant_name.strip().lower()
            )
            results[m["id"]] = {
                "prediction": pred,
                "correct": correct,
                "confidence": round(float(m["confidence"]), 3),
                "latency_ms": round(float(m["latency_ms"]), 2),
            }
        return {"raw_text": raw, "results": results}

    # ------------------------------------------------------------------ embedding space
    EMBED_ANCHOR_IDS = [
        "JPMC000", "JPMC006",  # Panera
        "JPMC003", "JPMC012", "QUIZ004", "QUIZ004B", "QUIZ004C",  # Southwest family
        "JPMC005", "JPMC016", "JPMC017", "QUIZ002B", "QUIZ002C",  # Google family
        "QUIZ002",  # Bloomberg Terminal
        "QUIZ003", "QUIZ003B",  # Netflix / NFL Shop
        "QUIZ001",  # Walmart
        "JPMC002", "JPMC010",  # Microsoft
    ]
    EMBED_GROUPS = [
        ("southwest", "Southwest family (hard negatives)", ["JPMC003", "JPMC012", "QUIZ004", "QUIZ004B", "QUIZ004C"]),
        ("google", "Google family (Ads / Pay / Workspace)", ["JPMC005", "JPMC016", "JPMC017", "QUIZ002B", "QUIZ002C"]),
        ("bloomberg", "Bloomberg Terminal", ["QUIZ002"]),
        ("netflix", "Netflix vs NFL Shop", ["QUIZ003", "QUIZ003B"]),
        ("walmart", "Walmart", ["QUIZ001"]),
        ("panera", "Panera", ["JPMC000", "JPMC006"]),
        ("microsoft", "Microsoft", ["JPMC002", "JPMC010"]),
    ]

    def embedding_space(self, txns_per_anchor: int = 10, seed: int = 7) -> Dict[str, Any]:
        """2-D PCA of Matcher (PropEncoderOnly) embeddings: canonical anchors + noisy txns."""
        if self._embedding_space_cache is not None:
            return self._embedding_space_cache

        reg = self.registry_df.set_index("merchant_id", drop=False)
        anchor_ids = [i for i in self.EMBED_ANCHOR_IDS if i in reg.index]
        group_of = {mid: gid for gid, _lbl, ids in self.EMBED_GROUPS for mid in ids}
        anchors = [
            {
                "merchant_id": mid,
                "label": str(reg.loc[mid, "canonical_name"]),
                "zip": str(reg.loc[mid, "zip_code"]),
            }
            for mid in anchor_ids
        ]

        # Real test txns of the anchor merchants first, then deterministic noisy fills.
        real: Dict[str, List[tuple]] = {mid: [] for mid in anchor_ids}
        data_dir = self.artifacts_dir / "data"
        for pq in sorted(data_dir.glob("test_*.parquet")):
            df = pd.read_parquet(pq)
            df = df[df["merchant_id"].isin(anchor_ids)]
            for r in df.itertuples():
                real[str(r.merchant_id)].append((str(r.raw_text), str(getattr(r, "split", pq.stem[5:]))))

        txns: List[Dict[str, Any]] = []
        for a in anchors:
            mid = a["merchant_id"]
            seen = set()
            picked: List[tuple] = []
            for raw, split in real[mid]:
                if raw not in seen and len(picked) < txns_per_anchor:
                    seen.add(raw)
                    picked.append((raw, split))
            rng = np.random.default_rng(seed + stress_seed(mid) % 100000)
            tiers = ["rawcleansed", "esd_rd"]
            tries = 0
            while len(picked) < txns_per_anchor and tries < 200:
                raw = corrupt_merchant_name(a["label"], rng, tier=tiers[tries % 2])
                tries += 1
                if raw and raw not in seen:
                    seen.add(raw)
                    picked.append((raw, "synthetic"))
            for raw, split in picked:
                txns.append({"merchant_id": mid, "zip": a["zip"], "raw_text": raw, "split": split})

        tok = self.tokenizers["wordpiece_1000"]
        anchor_emb = self.encoder.encode_texts(
            [a["label"] for a in anchors], tokenizer=tok, device=self.device, batch_size=64
        )
        txn_emb = self.encoder.encode_texts(
            [normalize_pos_text(t["raw_text"]) for t in txns], tokenizer=tok, device=self.device, batch_size=64
        )

        # PCA via SVD on all points
        all_emb = np.vstack([anchor_emb, txn_emb]).astype(np.float64)
        centered = all_emb - all_emb.mean(axis=0, keepdims=True)
        _u, sing, vt = np.linalg.svd(centered, full_matrices=False)
        proj = centered @ vt[:2].T
        var = sing**2
        evr = (var / var.sum())[:2]
        span = float(np.abs(proj).max()) or 1.0
        proj = proj / span  # normalise to [-1, 1] for plotting

        zip_to_anchor_idx: Dict[str, List[int]] = {}
        for i, a in enumerate(anchors):
            zip_to_anchor_idx.setdefault(a["zip"], []).append(i)

        points: List[Dict[str, Any]] = []
        for i, a in enumerate(anchors):
            points.append(
                {
                    "x": round(float(proj[i, 0]), 4),
                    "y": round(float(proj[i, 1]), 4),
                    "kind": "canonical",
                    "merchant_id": a["merchant_id"],
                    "label": a["label"],
                    "group": group_of.get(a["merchant_id"], "other"),
                }
            )
        n_ok = n_ok_global = 0
        for j, t in enumerate(txns):
            sims = anchor_emb @ txn_emb[j]
            zi = zip_to_anchor_idx.get(t["zip"], [])
            cand = zi if len(zi) >= 2 else list(range(len(anchors)))
            nearest = max(cand, key=lambda k: float(sims[k]))
            nearest_global = int(np.argmax(sims))
            ok = anchors[nearest]["merchant_id"] == t["merchant_id"]
            n_ok += int(ok)
            n_ok_global += int(anchors[nearest_global]["merchant_id"] == t["merchant_id"])
            points.append(
                {
                    "x": round(float(proj[len(anchors) + j, 0]), 4),
                    "y": round(float(proj[len(anchors) + j, 1]), 4),
                    "kind": "txn",
                    "merchant_id": t["merchant_id"],
                    "label": reg.loc[t["merchant_id"], "canonical_name"],
                    "raw_text": t["raw_text"],
                    "split": t["split"],
                    "nearest_id": anchors[nearest]["merchant_id"],
                    "nearest_label": anchors[nearest]["label"],
                    "correct": bool(ok),
                    "group": group_of.get(t["merchant_id"], "other"),
                }
            )

        n_txn = max(len(txns), 1)
        self._embedding_space_cache = {
            "method": "pca",
            "explained_variance": [round(float(v), 4) for v in evr],
            "points": points,
            "groups": [{"id": gid, "label": lbl} for gid, lbl, _ in self.EMBED_GROUPS],
            "n_anchors": len(anchors),
            "n_txns": len(txns),
            "nearest_accuracy": round(n_ok / n_txn, 4),
            "nearest_accuracy_global": round(n_ok_global / n_txn, 4),
        }
        return self._embedding_space_cache
