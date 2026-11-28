"""Export Real PyTorch Inference Traces to `shared/precomputed_traces.json`.

Runs the real trained PyTorch checkpoints (Decoder-Only 1.72M, Encoder-Decoder
1.52M, Encoder-Only 11.03M) + ESD + Rulebased engines on the 6 Figure 1 /
Table 1 paper examples plus 2 hard/ambiguous lecture demos, writing the exact
JSON schema consumed by the interactive web studio in Offline/Precomputed Mode.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any, Dict, List

from ml.data.pos_noise_engine import normalize_pos_text
from ml.inference_bundle import STRESS_LEVELS, InferenceBundle, make_stress_text

PRESET_EXAMPLES: List[Dict[str, str]] = [
    {
        "id": "ex_panera",
        "raw_text": "SQ PANERA BREAD RYGUSIZY6R4",
        "zip_code": "19971",
        "ground_truth_name": "Panera Bread",
        "ground_truth_id": "JPMC000",
    },
    {
        "id": "ex_hsn",
        "raw_text": "SQ * HM SP NTW P2FJOC4",
        "zip_code": "12345",
        "ground_truth_name": "Home Shopping Network",
        "ground_truth_id": "JPMC001",
    },
    {
        "id": "ex_msft",
        "raw_text": "AUTOMA MSFT * CORPO008",
        "zip_code": "67890",
        "ground_truth_name": "Microsoft",
        "ground_truth_id": "JPMC002",
    },
    {
        "id": "ex_swa",
        "raw_text": "SWA * EARLYBRD XQQJWQ9V4F4",
        "zip_code": "13579",
        "ground_truth_name": "Southwest Air",
        "ground_truth_id": "JPMC003",
    },
    {
        "id": "ex_famexp",
        "raw_text": "FAM EXP LDGX",
        "zip_code": "24680",
        "ground_truth_name": "Family Express",
        "ground_truth_id": "JPMC004",
    },
    {
        "id": "ex_googl",
        "raw_text": "GOOGL * ADSJL0CZ1DN",
        "zip_code": "98765",
        "ground_truth_name": "Google Ads",
        "ground_truth_id": "JPMC005",
    },
    # 2 additional hard / ambiguous lecture demos
    {
        "id": "ex_bluebottle",
        "raw_text": "SQ * BLU BTL COF #0419",
        "zip_code": "94107",
        "ground_truth_name": "Blue Bottle Coffee",
        "ground_truth_id": "JPMC018",
    },
    {
        "id": "ex_traderjoes",
        "raw_text": "POS TRDR JOES 0182 NY",
        "zip_code": "10003",
        "ground_truth_name": "Trader Joes",
        "ground_truth_id": "JPMC020",
    },
    # 4 Slide-3 In-Class Warm-Up Quiz examples
    {
        "id": "quiz_wmt",
        "raw_text": "WMT * NBR3341 AR",
        "zip_code": "72716",
        "ground_truth_name": "Walmart",
        "ground_truth_id": "QUIZ001",
    },
    {
        "id": "quiz_blmgrb",
        "raw_text": "GOOGLE * BLMGRB 71X",
        "zip_code": "10022",
        "ground_truth_name": "Bloomberg Terminal",
        "ground_truth_id": "QUIZ002",
    },
    {
        "id": "quiz_nflx",
        "raw_text": "AUTO DBT NFLX * 8Q7N",
        "zip_code": "95032",
        "ground_truth_name": "Netflix",
        "ground_truth_id": "QUIZ003",
    },
    {
        "id": "quiz_swvc",
        "raw_text": "SWVC EXP 991 TX",
        "zip_code": "75235",
        "ground_truth_name": "Southwest Vacations",
        "ground_truth_id": "QUIZ004",
    },
]


# Stress-test merchants: the 6 paper presets + 4 Slide-3 quiz merchants.
STRESS_PRESET_IDS = [
    "ex_panera", "ex_hsn", "ex_msft", "ex_swa", "ex_famexp", "ex_googl",
    "quiz_wmt", "quiz_blmgrb", "quiz_nflx", "quiz_swvc",
]


LLM_NOTE = (
    "Qwen2.5-0.5B-Instruct (~494M params, ~290x the Writer) is a general model run on the same eval rows. "
    "Its generated string is snapped to the ZIP catalogue with the same BM25 step the Writer uses, so accuracy "
    "compares the generators, not the retrieval. Confidence is the mean generated-token probability "
    "(uncalibrated). Latency is single-row greedy decoding on this machine (Apple MPS, fp16) incl. BM25; "
    "the LoRA variant is fine-tuned on only a few thousand train pairs. n=300 per split (about +/-2.5 pt)."
)


def collect_llm(bundle: InferenceBundle, artifacts_dir: Path, eval_models: List[Dict[str, Any]]) -> Dict[str, Any] | None:
    """Run each evaluated small-LLM variant on presets + stress levels. Returns None if deps/weights absent."""
    have = {m["id"] for m in eval_models if m.get("family") == "llm"}
    if not have:
        return None
    try:
        import pandas as pd

        from ml.models.small_llm import BASE_MODEL, VARIANTS, SmallLLM, build_user_prompt, select_fewshot_examples
    except Exception as exc:  # transformers/peft not installed
        print(f"[llm] skipped (deps missing): {exc}")
        return None
    train_df = pd.read_parquet(artifacts_dir / "data" / "train.parquet")
    fewshot = select_fewshot_examples(train_df, k=6, seed=42)
    adapter = artifacts_dir / "models" / "small_llm_lora"
    by_id = {e["id"]: e for e in PRESET_EXAMPLES}
    reg = bundle.registry_df
    preset_models: Dict[str, List[Dict[str, Any]]] = {e["id"]: [] for e in PRESET_EXAMPLES}
    stress: Dict[tuple, Dict[str, Any]] = {}
    variants_out: List[Dict[str, str]] = []
    params_m, chat_prompt = None, None
    for v in VARIANTS:
        if v["id"] not in have:
            continue
        try:
            llm = SmallLLM(
                base_model=BASE_MODEL,
                device=str(bundle.device),
                adapter_path=adapter if v["id"].endswith("lora") else None,
                fewshot=fewshot if v["id"].endswith("fewshot") else None,
                local_files_only=True,
            )
        except Exception as exc:
            print(f"[llm] skipped {v['id']} (weights unavailable): {exc}")
            continue
        llm.generate("WARMUP 000", "10001")
        params_m = round(llm.params_m, 2)

        def trace(raw: str, zip_code: str, with_steps: bool) -> Dict[str, Any]:
            g = llm.generate(raw, zip_code, with_steps=with_steps)
            cands = bundle.bm25_index.search(g["text"], zip_code=zip_code, top_k=5, use_zip_filter=True)
            top = cands[0] if cands else None
            sim = float(top["score"]) if top else 0.0
            lat = g["latency_ms"]
            return {
                "g": g, "top": top, "sim": sim, "lat": lat,
                "cands": cands,
            }

        for ex in PRESET_EXAMPLES:
            norm = normalize_pos_text(ex["raw_text"])
            t = trace(norm, ex["zip_code"], True)
            g, top = t["g"], t["top"]
            if v["id"].endswith("zeroshot") and ex["id"] == "quiz_blmgrb":
                chat_prompt = {"user": build_user_prompt(norm, ex["zip_code"]), "chat": llm.prompt_text(norm, ex["zip_code"])}
            preset_models[ex["id"]].append(
                {
                    "id": v["id"],
                    "name": f"{v['label']} ({llm.params_m:.0f}M)",
                    "predicted_name": g["text"],
                    "matched_merchant_id": top["merchant_id"] if top else None,
                    "matched_merchant_name": top["canonical_name"] if top else None,
                    "latency_ms": round(g["latency_ms"] + 0.0, 2),
                    "confidence": round(g["confidence"], 4),
                    "similarity": round(t["sim"], 4),
                    "passed_gate": bool(top and g["confidence"] >= 0.65 and t["sim"] >= 0.60),
                    "token_steps": g["token_steps"],
                    "top5_candidates": [
                        {"merchant_id": c["merchant_id"], "canonical_name": c["canonical_name"],
                         "zip_code": c["zip_code"], "score": c["score"]}
                        for c in t["cands"]
                    ],
                }
            )
        for pid in STRESS_PRESET_IDS:
            ex = by_id[pid]
            name, mid = ex["ground_truth_name"], ex["ground_truth_id"]
            for lv in STRESS_LEVELS:
                raw = make_stress_text(name, lv["level"])
                t = trace(raw, ex["zip_code"], False)
                top = t["top"]
                pred = (top["canonical_name"] if top else "") or t["g"]["text"]
                stress.setdefault((mid, lv["level"]), {})[v["id"]] = {
                    "prediction": pred,
                    "correct": bool((top and top["merchant_id"] == mid) or pred.strip().lower() == name.lower()),
                    "confidence": round(t["g"]["confidence"], 3),
                    "latency_ms": round(t["lat"], 2),
                }
        variants_out.append({k: v[k] for k in ("id", "label", "description")})
        del llm
    if not variants_out:
        return None
    return {
        "presets": preset_models,
        "stress": stress,
        "meta": {
            "base_model": BASE_MODEL,
            "params_m": params_m,
            "variants": variants_out,
            "prompt_example": chat_prompt["user"] if chat_prompt else "",
            "prompt_example_chat_template": chat_prompt["chat"] if chat_prompt else "",
            "note": LLM_NOTE,
        },
    }


def build_stress_test(bundle: InferenceBundle, llm_stress: Dict[tuple, Dict[str, Any]] | None = None) -> Dict[str, Any]:
    by_id = {e["id"]: e for e in PRESET_EXAMPLES}
    reg = bundle.registry_df
    merchants: List[Dict[str, Any]] = []
    for pid in STRESS_PRESET_IDS:
        ex = by_id[pid]
        name, mid = ex["ground_truth_name"], ex["ground_truth_id"]
        rows = reg[reg["merchant_id"] == mid]
        if len(rows) == 0 or str(rows.iloc[0]["canonical_name"]) != name:
            raise ValueError(f"Stress merchant {mid} / {name} missing from registry")
        levels = []
        for lv in STRESS_LEVELS:
            res = bundle.stress(name, ex["zip_code"], lv["level"])
            results = dict(res["results"])
            if llm_stress:
                results.update(llm_stress.get((mid, lv["level"]), {}))
            levels.append({"level": lv["level"], "raw_text": res["raw_text"], "results": results})
        merchants.append(
            {"merchant_id": mid, "canonical_name": name, "zip_code": ex["zip_code"], "levels": levels}
        )
    return {"levels": STRESS_LEVELS, "merchants": merchants}


def export_precomputed_traces(
    artifacts_dir: Path = Path("artifacts"),
    output_path: Path = Path("shared/precomputed_traces.json"),
    device_str: str = "auto",
) -> Dict[str, Any]:
    bundle = InferenceBundle(artifacts_dir=artifacts_dir, device_str=device_str)
    eval_path = artifacts_dir / "results" / "eval_metrics.json"
    eval_metrics = json.loads(eval_path.read_text()) if eval_path.exists() else {"models": [], "gate_sweep": []}

    # Specialist training time is recorded in the manifest, not in eval_metrics: copy it onto the eval rows
    # (the LLM LoRA row already carries its own train_s). bm25_cross_encoder trains as "cross_encoder".
    train_seconds = bundle.manifest.get("train_seconds") or {}
    manifest_key = {"bm25_cross_encoder": "cross_encoder"}
    for row in eval_metrics.get("models", []):
        key = manifest_key.get(row.get("id"), row.get("id"))
        if row.get("train_s") is None and key in train_seconds:
            row["train_s"] = float(train_seconds[key])

    llm = None
    try:
        llm = collect_llm(bundle, artifacts_dir, eval_metrics.get("models", []))
    except Exception as exc:  # never break export because of the optional LLM baseline
        print(f"[llm] skipped: {exc}")

    presets_out: List[Dict[str, Any]] = []
    ce_examples: List[Dict[str, Any]] = []
    for ex in PRESET_EXAMPLES:
        res = bundle.run_arena(
            raw_text=ex["raw_text"],
            zip_code=ex["zip_code"],
            use_zip_filter=True,
            use_trie_mask=False,
            tau_conf=0.65,
            tau_sim=0.60,
        )
        res_trie = bundle.run_arena(
            raw_text=ex["raw_text"],
            zip_code=ex["zip_code"],
            use_zip_filter=True,
            use_trie_mask=True,
            tau_conf=0.65,
            tau_sim=0.60,
        )
        attention = bundle.attention(ex["raw_text"], ex["zip_code"])
        # [EXTENSION] whole-name rescoring of the ZIP catalog (top 6)
        rescore = bundle.decoder.score_candidates(
            normalize_pos_text(ex["raw_text"]),
            bundle.tokenizers["bpe_500"],
            bundle.device,
            list(dict.fromkeys(bundle.bm25_index.get_zip_names(ex["zip_code"]))),
        )[:6]
        if bundle.cross_encoder is not None:
            ranked = bundle.cross_encoder_rerank(normalize_pos_text(ex["raw_text"]), ex["zip_code"])
            if ranked:
                ce_examples.append(
                    {
                        "preset_id": ex["id"],
                        "bm25_top5": [
                            {
                                "merchant_id": c["merchant_id"],
                                "merchant_name": c["canonical_name"],
                                "bm25_score": c["bm25_score"],
                                "ce_score": c["ce_score"],
                            }
                            for c in ranked
                        ],
                        "winner_id": ranked[0]["merchant_id"],
                    }
                )
        presets_out.append(
            {
                "id": ex["id"],
                "raw_text": ex["raw_text"],
                "zip_code": ex["zip_code"],
                "ground_truth_name": ex["ground_truth_name"],
                "ground_truth_id": ex["ground_truth_id"],
                "tokenization": res["tokenization"],
                "models": res["models"] + (llm["presets"][ex["id"]] if llm else []),
                "models_trie": res_trie["models"],
                "trie_rescore": rescore,
                "attention": attention,
            }
        )

    payload: Dict[str, Any] = {
        "meta": {
            "generated_by": "pytorch_real_export",
            "device": str(bundle.device),
            "mode": bundle.manifest.get("mode", "lecture"),
            "catalog_size": int(bundle.manifest.get("catalog_size", len(bundle.registry_df))),
            "seed": int(bundle.manifest.get("seed", 42)),
            "difficulty": bundle.manifest.get("difficulty", "easy"),
            "schema_version": 3,
        },
        "eval_metrics": {
            "models": eval_metrics.get("models", []),
            "gate_sweep": eval_metrics.get("gate_sweep", []),
        },
        "presets": presets_out,
        "stress_test": build_stress_test(bundle, llm["stress"] if llm else None),
        "embedding_space": bundle.embedding_space(),
    }
    if llm:
        payload["llm_meta"] = llm["meta"]
    if ce_examples:
        payload["cross_encoder_examples"] = ce_examples
    rescoring_path = artifacts_dir / "results" / "rescoring_eval.json"
    if rescoring_path.exists():
        payload["rescoring_eval"] = json.loads(rescoring_path.read_text())

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, indent=1, separators=(",", ": ")))
    print(f"Exported {len(presets_out)} real PyTorch traces -> {output_path}")
    return payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Export real PyTorch traces to shared/precomputed_traces.json.")
    parser.add_argument("--artifacts-dir", type=str, default="artifacts")
    parser.add_argument("--output", type=str, default="shared/precomputed_traces.json")
    parser.add_argument("--device", type=str, default="auto")
    args = parser.parse_args()

    export_precomputed_traces(
        artifacts_dir=Path(args.artifacts_dir),
        output_path=Path(args.output),
        device_str=args.device,
    )


if __name__ == "__main__":
    main()
