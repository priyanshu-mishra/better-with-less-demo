"""ZIP-Filtered Dense Cosine Vector Index for the Bi-Encoder.

Demonstrates the architectural trade-off highlighted in Ding et al. (2025)
Section 4.3 & Table 3:
  - Fast per-query dot-product inference once indexed.
  - Requires encoding the entire merchant catalog (`O(|M|)` neural forward passes)
    and full re-indexing whenever the encoder weights are updated (~80 GPU-hours
    at JPMC's 7.8M catalog scale vs 6.5 min for BM25).
"""

from __future__ import annotations

import time
from collections import defaultdict
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
import torch
from tokenizers import Tokenizer

from ml.models.prop_encoder import PropEncoderOnly


class ZipVectorIndex:
    """L2-normalized cosine similarity index with ZIP partitioning."""

    def __init__(
        self,
        registry_df: pd.DataFrame,
        embeddings: np.ndarray,
        index_time_s: float = 0.0,
    ) -> None:
        self.records: List[Dict[str, Any]] = registry_df[
            ["merchant_id", "canonical_name", "zip_code", "category"]
        ].to_dict(orient="records")
        self.embeddings = embeddings.astype(np.float32)
        self.index_time_s = float(index_time_s)

        self.zip_indices: Dict[str, np.ndarray] = {}
        tmp: Dict[str, List[int]] = defaultdict(list)
        for i, rec in enumerate(self.records):
            tmp[str(rec["zip_code"])].append(i)
        for z, idxs in tmp.items():
            self.zip_indices[z] = np.asarray(idxs, dtype=np.int64)

    @classmethod
    def build(
        cls,
        registry_df: pd.DataFrame,
        encoder: PropEncoderOnly,
        tokenizer: Tokenizer,
        device: torch.device,
        batch_size: int = 256,
    ) -> "ZipVectorIndex":
        t0 = time.perf_counter()
        names = registry_df["canonical_name"].astype(str).tolist()
        embs = encoder.encode_texts(names, tokenizer=tokenizer, device=device, batch_size=batch_size)
        elapsed = time.perf_counter() - t0
        return cls(registry_df=registry_df, embeddings=embs, index_time_s=elapsed)

    def save_embeddings(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        np.save(path, self.embeddings)

    @classmethod
    def from_saved(
        cls,
        registry_df: pd.DataFrame,
        emb_path: Path,
        index_time_s: float = 0.0,
    ) -> "ZipVectorIndex":
        embs = np.load(emb_path)
        return cls(registry_df=registry_df, embeddings=embs, index_time_s=index_time_s)

    def search_embedding(
        self,
        query_emb: np.ndarray,
        zip_code: Optional[str] = None,
        top_k: int = 5,
        use_zip_filter: bool = True,
    ) -> List[Dict[str, Any]]:
        q = query_emb.reshape(-1).astype(np.float32)
        if use_zip_filter and zip_code and zip_code in self.zip_indices:
            idxs = self.zip_indices[zip_code]
            sub_embs = self.embeddings[idxs]
            sims = sub_embs @ q
            k = min(top_k, len(idxs))
            local_order = np.argsort(-sims)[:k]
            results = []
            for li in local_order:
                gi = int(idxs[int(li)])
                rec = self.records[gi]
                score = float(np.clip((sims[int(li)] + 1.0) / 2.0, 0.0, 1.0)) if sims[int(li)] < 0 else float(np.clip(sims[int(li)], 0.0, 1.0))
                results.append(
                    {
                        "merchant_id": str(rec["merchant_id"]),
                        "canonical_name": str(rec["canonical_name"]),
                        "zip_code": str(rec["zip_code"]),
                        "score": round(score, 4),
                        "cosine_raw": round(float(sims[int(li)]), 4),
                    }
                )
            return results

        # Global cosine search
        sims = self.embeddings @ q
        k = min(top_k, len(self.records))
        order = np.argsort(-sims)[:k]
        results = []
        for gi in order:
            rec = self.records[int(gi)]
            raw_c = float(sims[int(gi)])
            score = float(np.clip(raw_c, 0.0, 1.0))
            results.append(
                {
                    "merchant_id": str(rec["merchant_id"]),
                    "canonical_name": str(rec["canonical_name"]),
                    "zip_code": str(rec["zip_code"]),
                    "score": round(score, 4),
                    "cosine_raw": round(raw_c, 4),
                }
            )
        return results
