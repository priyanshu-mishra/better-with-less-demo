"""[EXTENSION] Small general-purpose LLM baseline (Qwen2.5-0.5B-Instruct).

Mirrors the paper's "large general model" comparison at a size that fits a laptop:
the same raw-descriptor -> canonical-name task, run zero-shot, few-shot (6 fixed
in-context examples drawn from the TRAIN split) and LoRA-fine-tuned.

Heavy imports (torch / transformers / peft) are lazy so that the prompt builder and
post-processing helpers can be imported and unit-tested without any weights.
"""

from __future__ import annotations

import re
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

BASE_MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
FALLBACK_MODEL = "HuggingFaceTB/SmolLM2-360M-Instruct"
ADAPTER_DIR = Path("artifacts/models/small_llm_lora")

INSTRUCTION = (
    "Normalise this bank transaction descriptor to the merchant's canonical brand name."
)
ANSWER_SUFFIX = "Answer with the name only."

VARIANTS: List[Dict[str, str]] = [
    {
        "id": "small_llm_zeroshot",
        "label": "Qwen2.5-0.5B zero-shot",
        "description": "General 0.5B LLM, instruction only, no examples, greedy decoding.",
    },
    {
        "id": "small_llm_fewshot",
        "label": "Qwen2.5-0.5B few-shot (6)",
        "description": "Same prompt plus 6 fixed in-context examples drawn from the train split.",
    },
    {
        "id": "small_llm_lora",
        "label": "Qwen2.5-0.5B + LoRA",
        "description": "LoRA (r=16) fine-tuned on train-split raw->canonical pairs, then greedy decoding.",
    },
]
VARIANT_BY_KEY = {v["id"].replace("small_llm_", ""): v for v in VARIANTS}


# --------------------------------------------------------------------------- prompts
def build_user_prompt(raw: str, zip_code: str) -> str:
    return f"{INSTRUCTION} Descriptor: {raw}  ZIP: {zip_code}. {ANSWER_SUFFIX}"


def build_messages(
    raw: str,
    zip_code: str,
    examples: Optional[Sequence[Tuple[str, str, str]]] = None,
) -> List[Dict[str, str]]:
    """Chat messages. `examples` = [(raw, zip, canonical_name)] rendered as prior chat turns."""
    msgs: List[Dict[str, str]] = []
    for ex_raw, ex_zip, ex_name in examples or []:
        msgs.append({"role": "user", "content": build_user_prompt(ex_raw, ex_zip)})
        msgs.append({"role": "assistant", "content": ex_name})
    msgs.append({"role": "user", "content": build_user_prompt(raw, zip_code)})
    return msgs


def select_fewshot_examples(train_df: Any, k: int = 6, seed: int = 42) -> List[Tuple[str, str, str]]:
    """Deterministic k train rows with distinct canonical names (never eval rows)."""
    import numpy as np

    rng = np.random.RandomState(seed)
    order = rng.permutation(len(train_df))
    out: List[Tuple[str, str, str]] = []
    seen = set()
    for i in order:
        row = train_df.iloc[int(i)]
        name = str(row["canonical_name"])
        if name in seen:
            continue
        seen.add(name)
        out.append((str(row["raw_text"]), str(row["zip_code"]), name))
        if len(out) == k:
            break
    return out


def clean_generation(text: str) -> str:
    """First non-empty line, stripped of quotes / list markers / trailing punctuation."""
    for line in text.strip().splitlines():
        line = line.strip()
        if line:
            break
    else:
        return ""
    line = re.sub(r"^(merchant|name|answer|canonical name)\s*[:\-]\s*", "", line, flags=re.I)
    for _ in range(2):
        line = re.sub(r"[.\s]+$", "", line).strip("\"'`*").strip()
    return line


def snap_to_catalogue(bm25: Any, text: str, zip_code: str, gt_name: str = "") -> Dict[str, Any]:
    """Identical post-processing to ml.train_all._evaluate_generative (ZIP-scoped BM25 snap)."""
    cands = bm25.search(text, zip_code=zip_code, top_k=5, use_zip_filter=True)
    top = cands[0] if cands else None
    top_name = top["canonical_name"].lower().strip() if top else ""
    gt = gt_name.lower().strip()
    return {
        "candidates": cands,
        "top": top,
        "similarity": float(top["score"]) if top else 0.0,
        "raw_correct": bool(gt) and text.lower().strip() == gt,
        "snap_correct": bool(gt) and (top_name == gt or text.lower().strip() == gt),
    }


# --------------------------------------------------------------------------- model
def resolve_torch_device(requested: str = "auto") -> str:
    import torch

    if requested != "auto":
        return requested
    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


class SmallLLM:
    """Loader + greedy generator. generate(raw, zip) -> {text, latency_ms, confidence, token_steps}."""

    def __init__(
        self,
        base_model: str = BASE_MODEL,
        device: str = "auto",
        adapter_path: Optional[Path] = None,
        fewshot: Optional[Sequence[Tuple[str, str, str]]] = None,
        dtype: str = "auto",
        max_new_tokens: int = 12,
        local_files_only: bool = False,
    ) -> None:
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer

        self.device = resolve_torch_device(device)
        self.base_model = base_model
        self.fewshot = list(fewshot) if fewshot else None
        self.max_new_tokens = max_new_tokens
        if dtype == "auto":
            dtype = "float16" if self.device in ("mps", "cuda") else "float32"
        self.torch_dtype = getattr(torch, dtype)
        self.tok = AutoTokenizer.from_pretrained(base_model, local_files_only=local_files_only)
        self.model = AutoModelForCausalLM.from_pretrained(
            base_model, torch_dtype=self.torch_dtype, local_files_only=local_files_only
        )
        if adapter_path is not None:
            from peft import PeftModel

            self.model = PeftModel.from_pretrained(self.model, str(adapter_path))
            self.model = self.model.merge_and_unload()
        self.model.to(self.device).eval()
        self.params_m = sum(p.numel() for p in self.model.parameters()) / 1e6

    def prompt_text(self, raw: str, zip_code: str) -> str:
        return self.tok.apply_chat_template(
            build_messages(raw, zip_code, self.fewshot), tokenize=False, add_generation_prompt=True
        )

    def generate(self, raw: str, zip_code: str, with_steps: bool = False) -> Dict[str, Any]:
        import torch

        t0 = time.perf_counter()
        prompt = self.prompt_text(raw, zip_code)
        enc = self.tok(prompt, return_tensors="pt").to(self.device)
        with torch.no_grad():
            out = self.model.generate(
                **enc,
                max_new_tokens=self.max_new_tokens,
                do_sample=False,
                temperature=None,
                top_p=None,
                top_k=None,
                output_scores=True,
                return_dict_in_generate=True,
                pad_token_id=self.tok.pad_token_id or self.tok.eos_token_id,
            )
        gen_ids = out.sequences[0, enc["input_ids"].shape[1]:].tolist()
        eos = {self.tok.eos_token_id, self.tok.pad_token_id}
        probs: List[float] = []
        steps: List[Dict[str, Any]] = []
        kept: List[int] = []
        for i, tid in enumerate(gen_ids):
            if tid in eos or tid == self.tok.convert_tokens_to_ids("<|im_end|>"):
                break
            sc = torch.softmax(out.scores[i][0].float(), dim=-1)
            p = float(sc[tid])
            probs.append(p)
            kept.append(tid)
            if with_steps:
                top5 = torch.topk(sc, 5)
                steps.append(
                    {
                        "step": i,
                        "token": self.tok.decode([tid]),
                        "token_id": int(tid),
                        "prob": round(p, 4),
                        "surprisal": round(float(-torch.log(sc[tid].clamp_min(1e-9))), 4),
                        "top5": [
                            {"token": self.tok.decode([int(j)]), "prob": round(float(v), 4)}
                            for v, j in zip(top5.values, top5.indices)
                        ],
                    }
                )
        text = clean_generation(self.tok.decode(kept, skip_special_tokens=True))
        return {
            "text": text,
            "latency_ms": (time.perf_counter() - t0) * 1000.0,
            "confidence": float(sum(probs) / len(probs)) if probs else 0.0,
            "token_steps": steps,
        }


# --------------------------------------------------------------------------- LoRA training
def train_lora(
    train_df: Any,
    out_dir: Path = ADAPTER_DIR,
    base_model: str = BASE_MODEL,
    device: str = "auto",
    n_pairs: int = 4000,
    epochs: int = 1,
    batch_size: int = 16,
    lr: float = 2e-4,
    rank: int = 16,
    seed: int = 42,
    max_minutes: float = 18.0,
) -> Dict[str, Any]:
    """LoRA fine-tune on train-split raw->canonical pairs (loss on the answer tokens only)."""
    import numpy as np
    import torch
    from peft import LoraConfig, get_peft_model
    from transformers import AutoModelForCausalLM, AutoTokenizer

    torch.manual_seed(seed)
    dev = resolve_torch_device(device)
    tok = AutoTokenizer.from_pretrained(base_model)
    model = AutoModelForCausalLM.from_pretrained(base_model, torch_dtype=torch.float32)
    cfg = LoraConfig(
        r=rank, lora_alpha=2 * rank, lora_dropout=0.05, task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    )
    model = get_peft_model(model, cfg).to(dev)
    n_trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)

    rng = np.random.RandomState(seed)
    idx = rng.permutation(len(train_df))[:n_pairs]
    examples: List[Tuple[List[int], List[int]]] = []
    for i in idx:
        row = train_df.iloc[int(i)]
        prompt = tok.apply_chat_template(
            build_messages(str(row["raw_text"]), str(row["zip_code"])), tokenize=False, add_generation_prompt=True
        )
        p_ids = tok(prompt)["input_ids"]
        a_ids = tok(str(row["canonical_name"]) + "<|im_end|>")["input_ids"]
        examples.append((p_ids, a_ids))

    params = [p for p in model.parameters() if p.requires_grad]
    opt = torch.optim.AdamW(params, lr=lr, weight_decay=0.0)
    steps_per_epoch = (len(examples) + batch_size - 1) // batch_size
    total = steps_per_epoch * epochs
    sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1.0, (s + 1) / 20) * max(0.05, 1 - s / max(1, total)))
    pad = tok.pad_token_id or tok.eos_token_id
    model.train()
    t0 = time.perf_counter()
    step, losses = 0, []
    stopped_early = False
    for ep in range(epochs):
        order = rng.permutation(len(examples))
        for b in range(0, len(order), batch_size):
            batch = [examples[int(j)] for j in order[b : b + batch_size]]
            L = max(len(p) + len(a) for p, a in batch)
            ids = torch.full((len(batch), L), pad, dtype=torch.long)
            lab = torch.full((len(batch), L), -100, dtype=torch.long)
            att = torch.zeros((len(batch), L), dtype=torch.long)
            for r, (p, a) in enumerate(batch):
                seq = p + a
                ids[r, : len(seq)] = torch.tensor(seq)
                lab[r, len(p) : len(seq)] = torch.tensor(a)
                att[r, : len(seq)] = 1
            loss = model(input_ids=ids.to(dev), attention_mask=att.to(dev), labels=lab.to(dev)).loss
            loss.backward()
            torch.nn.utils.clip_grad_norm_(params, 1.0)
            opt.step()
            sched.step()
            opt.zero_grad(set_to_none=True)
            losses.append(float(loss))
            step += 1
            if step % 25 == 0 or step == total:
                print(f"  [LoRA] step {step}/{total} loss={np.mean(losses[-25:]):.4f} "
                      f"elapsed={time.perf_counter() - t0:.0f}s", flush=True)
            if (time.perf_counter() - t0) / 60 > max_minutes:
                stopped_early = True
                break
        if stopped_early:
            break
    train_s = time.perf_counter() - t0
    out_dir.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(str(out_dir))
    return {
        "train_s": round(train_s, 1), "steps": step, "steps_planned": total, "stopped_early": stopped_early,
        "n_pairs": len(examples), "epochs": epochs, "trainable_params_m": round(n_trainable / 1e6, 2),
        "final_loss": round(float(np.mean(losses[-25:])), 4),
    }
