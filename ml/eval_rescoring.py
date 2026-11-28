"""[EXTENSION] Greedy vs. whole-name rescoring for the Decoder-Only Writer.

Compares on the 4 test splits (first N rows each):
  (a) unconstrained greedy + BM25 snap     (current production path; same matching
      logic as ml.train_all._evaluate_generative)
  (b) greedy + Zip-Trie constrained decode (+ BM25 snap, as the Arena does)
  (c) ZIP-catalog rescoring by length-normalised sequence log-prob

Writes artifacts/results/rescoring_eval.json.
"""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
import pandas as pd

from ml.data.make_splits import compute_weighted_accuracy
from ml.inference_bundle import InferenceBundle

SPLITS = ["rulebased", "esd_rd", "esd_zs", "rawcleansed"]


def _hit(pred: str, cands: List[Dict[str, Any]], gt: str) -> bool:
    top = cands[0]["canonical_name"].lower().strip() if cands else ""
    return top == gt or pred.lower().strip() == gt


def run(artifacts_dir: Path, device: str, limit: int, out: Path) -> Dict[str, Any]:
    b = InferenceBundle(artifacts_dir=artifacts_dir, device_str=device)
    tok = b.tokenizers["bpe_500"]
    methods = ["greedy_snap", "greedy_trie", "rescore"]
    acc = {m: {} for m in methods}
    lat = {m: [] for m in methods}
    catalog_sizes: List[int] = []
    flips = {"trie_wrong_rescore_right": 0, "trie_right_rescore_wrong": 0,
             "snap_wrong_rescore_right": 0, "snap_right_rescore_wrong": 0}
    n_total = 0
    for sp in SPLITS:
        df = pd.read_parquet(artifacts_dir / "data" / f"test_{sp}.parquet").head(limit)
        ok = {m: 0 for m in methods}
        for _, row in df.iterrows():
            raw, z = str(row["raw_text"]), str(row["zip_code"])
            gt = str(row["canonical_name"]).lower().strip()
            names = b.bm25_index.get_zip_names(z)
            uniq = list(dict.fromkeys(names))
            catalog_sizes.append(len(uniq))

            t0 = time.perf_counter()
            p, _, _ = b.decoder.generate(raw, tokenizer=tok, device=b.device)
            c = b.bm25_index.search(p, zip_code=z, top_k=5, use_zip_filter=True)
            lat["greedy_snap"].append((time.perf_counter() - t0) * 1000)
            r_a = _hit(p, c, gt)

            t0 = time.perf_counter()
            p, _, _ = b.decoder.generate(raw, tokenizer=tok, device=b.device, allowed_names=names)
            c = b.bm25_index.search(p, zip_code=z, top_k=5, use_zip_filter=True)
            lat["greedy_trie"].append((time.perf_counter() - t0) * 1000)
            r_b = _hit(p, c, gt)

            t0 = time.perf_counter()
            sc = b.decoder.score_candidates(raw, tok, b.device, uniq)
            lat["rescore"].append((time.perf_counter() - t0) * 1000)
            r_c = bool(sc) and sc[0]["name"].lower().strip() == gt

            ok["greedy_snap"] += r_a
            ok["greedy_trie"] += r_b
            ok["rescore"] += r_c
            flips["trie_wrong_rescore_right"] += (not r_b) and r_c
            flips["trie_right_rescore_wrong"] += r_b and (not r_c)
            flips["snap_wrong_rescore_right"] += (not r_a) and r_c
            flips["snap_right_rescore_wrong"] += r_a and (not r_c)
            n_total += 1
        for m in methods:
            acc[m][sp] = ok[m] / max(1, len(df))
        print(sp, {m: round(acc[m][sp], 4) for m in methods}, flush=True)

    rows = []
    labels = {"greedy_snap": "Greedy + BM25 snap (production)",
              "greedy_trie": "Greedy + Zip-Trie",
              "rescore": "ZIP-catalog rescoring"}
    for m in methods:
        a = acc[m]
        rows.append({
            "id": m, "name": labels[m],
            "acc_rule": round(a["rulebased"], 4), "acc_erd": round(a["esd_rd"], 4),
            "acc_ezs": round(a["esd_zs"], 4), "acc_raw": round(a["rawcleansed"], 4),
            "weighted_acc": round(compute_weighted_accuracy(a["rulebased"], a["esd_rd"], a["esd_zs"], a["rawcleansed"]), 4),
            "infer_ms_p50": round(float(np.percentile(lat[m], 50)), 2),
            "infer_ms_p95": round(float(np.percentile(lat[m], 95)), 2),
        })
    payload = {
        "meta": {"device": str(b.device), "rows_per_split": limit, "n_total": n_total,
                 "difficulty": b.manifest.get("difficulty"), "avg_catalog_size": round(float(np.mean(catalog_sizes)), 1),
                 "max_catalog_size": int(max(catalog_sizes)), "provenance": "EXTENSION"},
        "methods": rows,
        "flips": {k: int(v) for k, v in flips.items()},
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, indent=1))
    print(json.dumps(payload, indent=1))
    return payload


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--artifacts-dir", default="artifacts")
    ap.add_argument("--device", default="mps")
    ap.add_argument("--limit", type=int, default=300)
    ap.add_argument("--output", default="artifacts/results/rescoring_eval.json")
    a = ap.parse_args()
    run(Path(a.artifacts_dir), a.device, a.limit, Path(a.output))


if __name__ == "__main__":
    main()
