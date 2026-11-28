"""ZIP-Filtered BM25Okapi Merchant Index.

Mirrors the decoupled retrieval architecture of Ding et al. (2025):
  - Indexes canonical merchant names using word tokens + character 2-4 grams
    for high recall under spelling/truncation variation.
  - Supports ZIP-scoped search (O(|M_zip|) ~ 5-50 merchants) and global search
    fallback when `use_zip_filter=False` or ZIP is absent.
  - Zero neural re-indexing required when new merchants are added; tracks exact
    wall-clock indexing time (`index_time_s`).
"""

from __future__ import annotations

import re
import time
from collections import defaultdict
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
from rank_bm25 import BM25Okapi
from rapidfuzz import fuzz


def bm25_tokenize(text: str) -> List[str]:
    """Word tokens + character 2-4 grams for resilient merchant name matching."""
    cleaned = re.sub(r"[^a-z0-9\s]", " ", text.lower())
    words = [w for w in cleaned.split() if w]
    tokens: List[str] = list(words)
    joined = " ".join(words)
    for n in (2, 3, 4):
        if len(joined) >= n:
            for i in range(len(joined) - n + 1):
                g = joined[i : i + n]
                if g.strip():
                    tokens.append(f"c{n}:{g}")
    return tokens or ["_empty_"]


class ZipBM25Index:
    """ZIP-partitioned BM25Okapi index with global fallback."""

    def __init__(self, registry_df: pd.DataFrame) -> None:
        t0 = time.perf_counter()
        self.records: List[Dict[str, Any]] = registry_df[
            ["merchant_id", "canonical_name", "zip_code", "category"]
        ].to_dict(orient="records")

        self.by_zip_records: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
        self.by_name_records: Dict[str, List[Dict[str, Any]]] = defaultdict(list)

        global_corpus: List[List[str]] = []
        zip_corpora: Dict[str, List[List[str]]] = defaultdict(list)

        for rec in self.records:
            z = str(rec["zip_code"])
            name = str(rec["canonical_name"])
            toks = bm25_tokenize(name)
            self.by_zip_records[z].append(rec)
            self.by_name_records[name].append(rec)
            global_corpus.append(toks)
            zip_corpora[z].append(toks)

        self.global_bm25 = BM25Okapi(global_corpus) if global_corpus else None
        self.zip_bm25: Dict[str, BM25Okapi] = {
            z: BM25Okapi(corp) for z, corp in zip_corpora.items() if corp
        }
        self.index_time_s: float = time.perf_counter() - t0

    def get_zip_merchants(self, zip_code: Optional[str]) -> List[Dict[str, Any]]:
        if zip_code and zip_code in self.by_zip_records:
            return self.by_zip_records[zip_code]
        return []

    def get_zip_names(self, zip_code: Optional[str]) -> List[str]:
        return [str(r["canonical_name"]) for r in self.get_zip_merchants(zip_code)]

    def search(
        self,
        query: str,
        zip_code: Optional[str] = None,
        top_k: int = 5,
        use_zip_filter: bool = True,
    ) -> List[Dict[str, Any]]:
        q_norm = query.strip()
        if not q_norm:
            return []
        q_tokens = bm25_tokenize(q_norm)

        if use_zip_filter and zip_code and zip_code in self.zip_bm25:
            bm25 = self.zip_bm25[zip_code]
            pool = self.by_zip_records[zip_code]
        else:
            if self.global_bm25 is None:
                return []
            bm25 = self.global_bm25
            pool = self.records

        raw_scores = np.asarray(bm25.get_scores(q_tokens), dtype=np.float64)
        if len(raw_scores) == 0:
            return []

        k = min(top_k, len(pool))
        top_idxs = np.argsort(-raw_scores)[:k]

        # Compute calibrated similarity in [0, 1] combining normalized BM25 and lexical match
        max_bm25 = float(np.max(raw_scores)) if len(raw_scores) > 0 else 0.0
        results: List[Dict[str, Any]] = []
        for idx in top_idxs:
            rec = pool[int(idx)]
            cand_name = str(rec["canonical_name"])
            bm25_norm = float(raw_scores[int(idx)] / max_bm25) if max_bm25 > 1e-9 else 0.0
            lex_sim = (
                0.5 * (fuzz.ratio(q_norm.lower(), cand_name.lower()) / 100.0)
                + 0.5 * (fuzz.token_set_ratio(q_norm.lower(), cand_name.lower()) / 100.0)
            )
            # Exact match gets 1.0; otherwise calibrated blend
            if q_norm.lower() == cand_name.lower():
                sim = 1.0
            else:
                sim = min(0.99, 0.40 * bm25_norm + 0.60 * lex_sim)

            results.append(
                {
                    "merchant_id": str(rec["merchant_id"]),
                    "canonical_name": cand_name,
                    "zip_code": str(rec["zip_code"]),
                    "score": round(float(sim), 4),
                    "bm25_raw": round(float(raw_scores[int(idx)]), 4),
                }
            )
        results.sort(key=lambda r: r["score"], reverse=True)
        return results
