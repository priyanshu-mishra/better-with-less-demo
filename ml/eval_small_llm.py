"""[EXTENSION] Evaluate the small-LLM baseline on the same 4 splits / rows as train_all.

    python -m ml.eval_small_llm --variants zeroshot,fewshot,lora --device auto

Scoring is identical to `ml.train_all._evaluate_generative` (ZIP-scoped BM25 snap of
the generated string; correct if snapped top-1 == gold or generated string == gold;
weighted accuracy via `compute_weighted_accuracy`). Rows are upserted into
artifacts/results/eval_metrics.json `models`; extra string-level numbers go to
artifacts/results/small_llm_eval.json.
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
from ml.models.small_llm import (
    ADAPTER_DIR,
    BASE_MODEL,
    FALLBACK_MODEL,
    VARIANT_BY_KEY,
    SmallLLM,
    select_fewshot_examples,
    snap_to_catalogue,
    train_lora,
)
from ml.retrieval.bm25_index import ZipBM25Index

SPLITS = ["rulebased", "esd_rd", "esd_zs", "rawcleansed"]


def evaluate_variant(
    llm: SmallLLM, bm25: ZipBM25Index, splits: Dict[str, pd.DataFrame], limit: int
) -> Dict[str, Any]:
    acc: Dict[str, float] = {}
    raw_exact: Dict[str, float] = {}
    lats: List[float] = []
    for sp in SPLITS:
        sub = splits[sp].head(limit)
        ok = ok_raw = 0
        for _, row in sub.iterrows():
            raw, z = str(row["raw_text"]), str(row["zip_code"])
            gt = str(row["canonical_name"])
            t0 = time.perf_counter()
            g = llm.generate(raw, z)
            s = snap_to_catalogue(bm25, g["text"], z, gt)
            lats.append((time.perf_counter() - t0) * 1000.0)
            ok += s["snap_correct"]
            ok_raw += s["raw_correct"]
        acc[sp] = ok / max(1, len(sub))
        raw_exact[sp] = ok_raw / max(1, len(sub))
        print(f"    {sp:12s} snap-acc={acc[sp]:.3f}  string-exact={raw_exact[sp]:.3f}", flush=True)
    return {"acc": acc, "string_exact": raw_exact, "lats": lats}


def make_row(key: str, base_model: str, res: Dict[str, Any], params_m: float, train_s: float | None) -> Dict[str, Any]:
    a = res["acc"]
    wt = compute_weighted_accuracy(a["rulebased"], a["esd_rd"], a["esd_zs"], a["rawcleansed"])
    v = VARIANT_BY_KEY[key]
    row: Dict[str, Any] = {
        "id": v["id"],
        "name": v["label"],
        "params_m": round(params_m, 2),
        "acc_rule": round(a["rulebased"], 4),
        "acc_erd": round(a["esd_rd"], 4),
        "acc_ezs": round(a["esd_zs"], 4),
        "acc_raw": round(a["rawcleansed"], 4),
        "weighted_acc": round(wt, 4),
        "infer_ms_p50": round(float(np.percentile(res["lats"], 50)), 2),
        "infer_ms_p95": round(float(np.percentile(res["lats"], 95)), 2),
        "index_time_s": 0.0,
        "acc_raw_exact": round(res["string_exact"]["rawcleansed"], 4),
        "family": "llm",
        "base_model": base_model,
    }
    if train_s is not None:
        row["train_s"] = round(train_s, 1)
    return row


def main() -> None:
    ap = argparse.ArgumentParser(description="Evaluate the small-LLM baseline on the lecture eval splits.")
    ap.add_argument("--variants", default="zeroshot,fewshot,lora")
    ap.add_argument("--device", default="auto")
    ap.add_argument("--artifacts-dir", default="artifacts")
    ap.add_argument("--limit", type=int, default=300, help="rows per split (300 = lecture eval_limit)")
    ap.add_argument("--base-model", default=BASE_MODEL)
    ap.add_argument("--dtype", default="auto")
    ap.add_argument("--lora-pairs", type=int, default=4000)
    ap.add_argument("--lora-epochs", type=int, default=1)
    ap.add_argument("--lora-max-minutes", type=float, default=18.0)
    ap.add_argument("--retrain-lora", action="store_true")
    args = ap.parse_args()

    art = Path(args.artifacts_dir)
    registry = pd.read_parquet(art / "data" / "merchant_registry.parquet")
    train_df = pd.read_parquet(art / "data" / "train.parquet")
    splits = {sp: pd.read_parquet(art / "data" / f"test_{sp}.parquet") for sp in SPLITS}
    bm25 = ZipBM25Index(registry)
    fewshot = select_fewshot_examples(train_df, k=6, seed=42)
    eval_path = art / "results" / "eval_metrics.json"
    detail_path = art / "results" / "small_llm_eval.json"
    metrics = json.loads(eval_path.read_text())
    detail = json.loads(detail_path.read_text()) if detail_path.exists() else {"variants": {}}
    adapter = art / "models" / "small_llm_lora"
    base = args.base_model

    for key in [k.strip() for k in args.variants.split(",") if k.strip()]:
        if key not in VARIANT_BY_KEY:
            raise SystemExit(f"unknown variant {key!r}; choose from {list(VARIANT_BY_KEY)}")
        print(f"=== small_llm_{key} ({base}) ===", flush=True)
        train_s = None
        extra: Dict[str, Any] = {}
        if key == "lora":
            meta_path = adapter / "train_meta.json"
            if args.retrain_lora or not (adapter / "adapter_model.safetensors").exists():
                extra = train_lora(
                    train_df, out_dir=adapter, base_model=base, device=args.device,
                    n_pairs=args.lora_pairs, epochs=args.lora_epochs, max_minutes=args.lora_max_minutes,
                )
                meta_path.write_text(json.dumps(extra, indent=2))
            else:
                extra = json.loads(meta_path.read_text()) if meta_path.exists() else {}
            train_s = extra.get("train_s")
            print(f"  LoRA train: {extra}", flush=True)
        llm = SmallLLM(
            base_model=base, device=args.device, dtype=args.dtype,
            adapter_path=adapter if key == "lora" else None,
            fewshot=fewshot if key == "fewshot" else None,
        )
        llm.generate("WARMUP 000", "10001")
        res = evaluate_variant(llm, bm25, splits, args.limit)
        row = make_row(key, base, res, llm.params_m, train_s)
        detail["variants"][row["id"]] = {
            "string_exact_by_split": {k: round(v, 4) for k, v in res["string_exact"].items()},
            "snap_acc_by_split": {k: round(v, 4) for k, v in res["acc"].items()},
            "dtype": str(llm.torch_dtype), "device": llm.device, "lora": extra or None,
            "fewshot_examples": fewshot if key == "fewshot" else None,
        }
        metrics["models"] = [m for m in metrics["models"] if m["id"] != row["id"]] + [row]
        eval_path.write_text(json.dumps(metrics, indent=2))
        detail_path.write_text(json.dumps(detail, indent=2))
        print(f"  -> WA={row['weighted_acc']:.3f} Raw={row['acc_raw']:.3f} p50={row['infer_ms_p50']:.0f}ms", flush=True)
        del llm


if __name__ == "__main__":
    main()
