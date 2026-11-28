"""End-to-End Training & Evaluation Pipeline for Better with Less Studio.

Builds the canonical merchant registry, zero-leakage 4-split dataset with
Jaccard hard negatives, 3 subword tokenizers (BPE-500, WordPiece-1000,
Unigram-500), trains all 3 proprietary PyTorch Transformers + Rulebased & ESD
baselines, evaluates all 4 splits + Weighted Accuracy + p50/p95 latency +
indexing wall-clock time, computes the dual-gate sweep curve, and writes the
portable `artifacts/` bundle.
"""

from __future__ import annotations

import argparse
import json
import random
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
import torch
from torch.utils.data import DataLoader, Dataset
from tokenizers import Tokenizer

from ml.data.build_registry import build_merchant_registry, save_registry
from ml.data.make_splits import compute_weighted_accuracy, make_zero_leakage_splits, save_splits
from ml.models.baselines import ESDEngine, RulebasedEngine
from ml.models.cross_encoder import (
    CrossEncoderConfig,
    TinyCrossEncoder,
    collate_pairs,
    encode_pair,
    rerank,
    save_cross_encoder,
)
from ml.models.prop_decoder import DecoderConfig, PropDecoderOnly, collate_decoder_batch
from ml.models.prop_encdec import EncDecConfig, PropEncDec, collate_encdec_batch
from ml.models.prop_encoder import (
    EncoderConfig,
    PropEncoderOnly,
    collate_encoder_triplets,
    equation1_contrastive_loss,
)
from ml.retrieval.bm25_index import ZipBM25Index
from ml.retrieval.vector_index import ZipVectorIndex
from ml.tokenizers.train_tokenizers import train_all_tokenizers


def resolve_device(requested: str = "auto") -> torch.device:
    if requested == "auto":
        if torch.cuda.is_available():
            return torch.device("cuda")
        if torch.backends.mps.is_available():
            return torch.device("mps")
        return torch.device("cpu")
    return torch.device(requested)


def seed_everything(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


class PairTokenDataset(Dataset):
    def __init__(self, df: pd.DataFrame, tokenizer: Tokenizer) -> None:
        self.pairs: List[Tuple[List[int], List[int]]] = [
            (
                tokenizer.encode(str(r)).ids,
                tokenizer.encode(str(c)).ids,
            )
            for r, c in zip(df["raw_text"], df["canonical_name"])
        ]

    def __len__(self) -> int:
        return len(self.pairs)

    def __getitem__(self, idx: int) -> Tuple[List[int], List[int]]:
        return self.pairs[idx]


class TripletTokenDataset(Dataset):
    def __init__(self, df: pd.DataFrame, tokenizer: Tokenizer) -> None:
        self.triplets: List[Tuple[List[int], List[int], List[int]]] = [
            (
                tokenizer.encode(str(r)).ids,
                tokenizer.encode(str(p)).ids,
                tokenizer.encode(str(n) if str(n) else "unknown store").ids,
            )
            for r, p, n in zip(df["raw_text"], df["canonical_name"], df["hard_negative_name"])
        ]

    def __len__(self) -> int:
        return len(self.triplets)

    def __getitem__(self, idx: int) -> Tuple[List[int], List[int], List[int]]:
        return self.triplets[idx]


def train_decoder(
    train_df: pd.DataFrame,
    tokenizer: Tokenizer,
    device: torch.device,
    epochs: int = 12,
    batch_size: int = 128,
    lr: float = 1.5e-3,
) -> Tuple[PropDecoderOnly, List[float], float]:
    cfg = DecoderConfig(vocab_size=tokenizer.get_vocab_size())
    model = PropDecoderOnly(cfg).to(device)
    ds = PairTokenDataset(train_df, tokenizer)
    loader = DataLoader(ds, batch_size=batch_size, shuffle=True, collate_fn=collate_decoder_batch)

    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=max(1, epochs))

    losses: List[float] = []
    t0 = time.perf_counter()
    for ep in range(epochs):
        model.train()
        total_loss = 0.0
        steps = 0
        for inp, lab in loader:
            inp, lab = inp.to(device), lab.to(device)
            optimizer.zero_grad(set_to_none=True)
            _, loss = model(inp, labels=lab)
            assert loss is not None
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            total_loss += float(loss.item())
            steps += 1
        scheduler.step()
        avg_loss = total_loss / max(1, steps)
        losses.append(round(avg_loss, 4))
        if (ep + 1) % max(1, epochs // 4) == 0 or ep == epochs - 1:
            print(f"  [Decoder-Only] epoch {ep + 1:02d}/{epochs} | loss={avg_loss:.4f}")
    return model, losses, time.perf_counter() - t0


def train_encdec(
    train_df: pd.DataFrame,
    tokenizer: Tokenizer,
    device: torch.device,
    epochs: int = 12,
    batch_size: int = 128,
    lr: float = 1.5e-3,
) -> Tuple[PropEncDec, List[float], float]:
    cfg = EncDecConfig(vocab_size=tokenizer.get_vocab_size())
    model = PropEncDec(cfg).to(device)
    ds = PairTokenDataset(train_df, tokenizer)
    loader = DataLoader(ds, batch_size=batch_size, shuffle=True, collate_fn=collate_encdec_batch)

    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=max(1, epochs))

    losses: List[float] = []
    t0 = time.perf_counter()
    for ep in range(epochs):
        model.train()
        total_loss = 0.0
        steps = 0
        for src, tin, tout in loader:
            src, tin, tout = src.to(device), tin.to(device), tout.to(device)
            optimizer.zero_grad(set_to_none=True)
            _, loss = model(src, tin, tgt_out_ids=tout)
            assert loss is not None
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            total_loss += float(loss.item())
            steps += 1
        scheduler.step()
        avg_loss = total_loss / max(1, steps)
        losses.append(round(avg_loss, 4))
        if (ep + 1) % max(1, epochs // 4) == 0 or ep == epochs - 1:
            print(f"  [Encoder-Dec ] epoch {ep + 1:02d}/{epochs} | loss={avg_loss:.4f}")
    return model, losses, time.perf_counter() - t0


def train_encoder(
    train_df: pd.DataFrame,
    tokenizer: Tokenizer,
    device: torch.device,
    epochs: int = 8,
    batch_size: int = 128,
    lr: float = 5e-4,
) -> Tuple[PropEncoderOnly, List[float], float]:
    cfg = EncoderConfig(vocab_size=tokenizer.get_vocab_size())
    model = PropEncoderOnly(cfg).to(device)
    ds = TripletTokenDataset(train_df, tokenizer)
    loader = DataLoader(ds, batch_size=batch_size, shuffle=True, collate_fn=collate_encoder_triplets)

    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=max(1, epochs))

    losses: List[float] = []
    t0 = time.perf_counter()
    for ep in range(epochs):
        model.train()
        total_loss = 0.0
        steps = 0
        for anc, pos, neg in loader:
            anc, pos, neg = anc.to(device), pos.to(device), neg.to(device)
            optimizer.zero_grad(set_to_none=True)
            e_a = model(anc)
            e_p = model(pos)
            e_n = model(neg)
            loss = equation1_contrastive_loss(e_a, e_p, e_n, margin=cfg.margin)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            total_loss += float(loss.item())
            steps += 1
        scheduler.step()
        avg_loss = total_loss / max(1, steps)
        losses.append(round(avg_loss, 4))
        if (ep + 1) % max(1, epochs // 4) == 0 or ep == epochs - 1:
            print(f"  [Encoder-Only] epoch {ep + 1:02d}/{epochs} | loss={avg_loss:.4f}")
    return model, losses, time.perf_counter() - t0


def _evaluate_generative(
    model: Any,
    tokenizer: Tokenizer,
    bm25: ZipBM25Index,
    test_splits: Dict[str, pd.DataFrame],
    device: torch.device,
    eval_limit: int = 120,
    collect_gate_records: bool = False,
) -> Tuple[Dict[str, float], List[float], List[Dict[str, Any]]]:
    accs: Dict[str, float] = {}
    latencies: List[float] = []
    gate_records: List[Dict[str, Any]] = []

    for split_key, df in test_splits.items():
        sub = df.head(eval_limit)
        correct = 0
        for _, row in sub.iterrows():
            raw = str(row["raw_text"])
            z = str(row["zip_code"])
            gt_name = str(row["canonical_name"]).lower().strip()

            t0 = time.perf_counter()
            pred_name, conf, _ = model.generate(raw, tokenizer=tokenizer, device=device)
            cands = bm25.search(pred_name, zip_code=z, top_k=5, use_zip_filter=True)
            latencies.append((time.perf_counter() - t0) * 1000.0)

            top_name = cands[0]["canonical_name"].lower().strip() if cands else ""
            top_sim = float(cands[0]["score"]) if cands else 0.0
            is_correct = top_name == gt_name or pred_name.lower().strip() == gt_name
            if is_correct:
                correct += 1
            if collect_gate_records:
                gate_records.append(
                    {
                        "conf": float(conf),
                        "sim": top_sim,
                        "correct": bool(is_correct),
                    }
                )
        accs[split_key] = correct / max(1, len(sub))
    return accs, latencies, gate_records


def _evaluate_encoder(
    encoder: PropEncoderOnly,
    tokenizer: Tokenizer,
    vec_index: ZipVectorIndex,
    test_splits: Dict[str, pd.DataFrame],
    device: torch.device,
    eval_limit: int = 120,
) -> Tuple[Dict[str, float], List[float]]:
    accs: Dict[str, float] = {}
    latencies: List[float] = []

    for split_key, df in test_splits.items():
        sub = df.head(eval_limit)
        correct = 0
        for _, row in sub.iterrows():
            raw = str(row["raw_text"])
            z = str(row["zip_code"])
            gt_name = str(row["canonical_name"]).lower().strip()

            t0 = time.perf_counter()
            q_emb = encoder.encode_texts([raw], tokenizer=tokenizer, device=device, batch_size=1)[0]
            cands = vec_index.search_embedding(q_emb, zip_code=z, top_k=5, use_zip_filter=True)
            latencies.append((time.perf_counter() - t0) * 1000.0)

            top_name = cands[0]["canonical_name"].lower().strip() if cands else ""
            if top_name == gt_name:
                correct += 1
        accs[split_key] = correct / max(1, len(sub))
    return accs, latencies


def _evaluate_rulebased(
    rule_engine: RulebasedEngine,
    bm25: ZipBM25Index,
    test_splits: Dict[str, pd.DataFrame],
    eval_limit: int = 120,
) -> Tuple[Dict[str, float], List[float]]:
    accs: Dict[str, float] = {}
    latencies: List[float] = []
    for split_key, df in test_splits.items():
        sub = df.head(eval_limit)
        correct = 0
        for _, row in sub.iterrows():
            t0 = time.perf_counter()
            hit = rule_engine.predict(
                str(row["raw_text"]),
                zip_code=str(row["zip_code"]),
                registry_by_name=bm25.by_name_records,
            )
            latencies.append((time.perf_counter() - t0) * 1000.0)
            if hit and hit["predicted_name"].lower().strip() == str(row["canonical_name"]).lower().strip():
                correct += 1
        accs[split_key] = correct / max(1, len(sub))
    return accs, latencies


def _evaluate_esd(
    esd_engine: ESDEngine,
    bm25: ZipBM25Index,
    test_splits: Dict[str, pd.DataFrame],
    eval_limit: int = 120,
) -> Tuple[Dict[str, float], List[float]]:
    accs: Dict[str, float] = {}
    latencies: List[float] = []
    for split_key, df in test_splits.items():
        sub = df.head(eval_limit)
        correct = 0
        for _, row in sub.iterrows():
            t0 = time.perf_counter()
            cands = bm25.get_zip_merchants(str(row["zip_code"]))
            hit, _ = esd_engine.predict(str(row["raw_text"]), cands)
            latencies.append((time.perf_counter() - t0) * 1000.0)
            if hit and hit["canonical_name"].lower().strip() == str(row["canonical_name"]).lower().strip():
                correct += 1
        accs[split_key] = correct / max(1, len(sub))
    return accs, latencies


def train_cross_encoder(
    train_df: pd.DataFrame,
    tokenizer: Tokenizer,
    bm25: ZipBM25Index,
    device: torch.device,
    epochs: int = 8,
    group_size: int = 5,
    batch_groups: int = 48,
    lr: float = 1e-3,
    max_rows: int = 13000,
    seed: int = 42,
) -> Tuple[TinyCrossEncoder, List[float], float]:
    """Train the Tiny Cross-Encoder with listwise softmax-CE + pointwise BCE.

    Each group = gold merchant + ZIP-filtered BM25 top-k negatives (restricted to merchant
    names seen in training: no unseen-name leakage) + the Jaccard hard negative.
    """
    rng = np.random.default_rng(seed)
    cfg = CrossEncoderConfig(vocab_size=tokenizer.get_vocab_size())
    model = TinyCrossEncoder(cfg).to(device)
    seen_names = sorted(set(train_df["canonical_name"].astype(str)))
    seen_set = set(seen_names)

    sub = train_df.sample(n=min(max_rows, len(train_df)), random_state=seed).reset_index(drop=True)
    t_mine = time.perf_counter()
    groups: List[Tuple[str, str, List[str], str]] = []  # raw, gold, bm25 negs, jaccard neg
    for raw, gold, z, hn in zip(sub["raw_text"], sub["canonical_name"], sub["zip_code"], sub["hard_negative_name"]):
        raw, gold, z, hn = str(raw), str(gold), str(z), str(hn)
        negs = [
            c["canonical_name"]
            for c in bm25.search(raw, zip_code=z, top_k=8, use_zip_filter=True)
            if c["canonical_name"] != gold and c["canonical_name"] in seen_set
        ]
        groups.append((raw, gold, negs, hn if hn and hn != gold else ""))
    print(f"  [Cross-Enc ] mined negatives for {len(groups):,} txns in {time.perf_counter() - t_mine:.1f}s")

    def _group_pairs(g: Tuple[str, str, List[str], str]) -> List[Tuple[List[int], List[int]]]:
        raw, gold, negs, hn = g
        chosen: List[str] = []
        pool = list(negs)
        rng.shuffle(pool)
        n_bm = group_size - 1 - (1 if hn else 0)
        chosen.extend(pool[:n_bm])
        if hn:
            chosen.append(hn)
        while len(chosen) < group_size - 1:  # pad (sparse ZIPs) with random seen names
            r = seen_names[int(rng.integers(0, len(seen_names)))]
            if r != gold and r not in chosen:
                chosen.append(r)
        return [encode_pair(tokenizer, raw, c, cfg.max_len) for c in [gold] + chosen]

    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    steps_per_epoch = max(1, (len(groups) + batch_groups - 1) // batch_groups)
    scheduler = torch.optim.lr_scheduler.OneCycleLR(
        optimizer, max_lr=lr, total_steps=epochs * steps_per_epoch, pct_start=0.15
    )
    bce = torch.nn.BCEWithLogitsLoss()
    losses: List[float] = []
    t0 = time.perf_counter()
    for ep in range(epochs):
        model.train()
        order = rng.permutation(len(groups))
        total, steps = 0.0, 0
        for s in range(0, len(order), batch_groups):
            batch = [groups[int(i)] for i in order[s : s + batch_groups]]
            pairs: List[Tuple[List[int], List[int]]] = []
            for g in batch:
                pairs.extend(_group_pairs(g))
            ids, seg = collate_pairs(pairs, device)
            logits = model(ids, seg).view(len(batch), group_size)
            target = torch.zeros(len(batch), dtype=torch.long, device=device)
            labels = torch.zeros_like(logits)
            labels[:, 0] = 1.0
            loss = torch.nn.functional.cross_entropy(logits, target) + 0.5 * bce(logits, labels)
            optimizer.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()
            total += float(loss.item())
            steps += 1
        losses.append(round(total / max(1, steps), 4))
        if (ep + 1) % max(1, epochs // 4) == 0 or ep == epochs - 1:
            print(f"  [Cross-Enc ] epoch {ep + 1:02d}/{epochs} | loss={losses[-1]:.4f}")
    return model, losses, time.perf_counter() - t0


def _evaluate_cross_encoder(
    model: TinyCrossEncoder,
    tokenizer: Tokenizer,
    bm25: ZipBM25Index,
    test_splits: Dict[str, pd.DataFrame],
    device: torch.device,
    eval_limit: int = 120,
    top_k: int = 5,
) -> Tuple[Dict[str, float], List[float], Dict[str, float]]:
    """2-stage pipeline: ZIP-BM25 Top-5 -> TinyCrossEncoder rerank (latency includes retrieval)."""
    accs: Dict[str, float] = {}
    recalls: Dict[str, float] = {}
    latencies: List[float] = []
    model.eval()
    for split_key, df in test_splits.items():
        sub = df.head(eval_limit)
        correct = 0
        hit5 = 0
        for _, row in sub.iterrows():
            raw = str(row["raw_text"])
            z = str(row["zip_code"])
            gt_name = str(row["canonical_name"]).lower().strip()

            t0 = time.perf_counter()
            cands = bm25.search(raw, zip_code=z, top_k=top_k, use_zip_filter=True)
            names = [c["canonical_name"] for c in cands]
            ranked = rerank(model, tokenizer, raw, names, device)
            latencies.append((time.perf_counter() - t0) * 1000.0)

            if any(n.lower().strip() == gt_name for n in names):
                hit5 += 1
            if ranked and names[ranked[0][0]].lower().strip() == gt_name:
                correct += 1
        accs[split_key] = correct / max(1, len(sub))
        recalls[split_key] = hit5 / max(1, len(sub))
    return accs, latencies, recalls


def compute_gate_sweep(records: List[Dict[str, Any]]) -> List[Dict[str, float]]:
    """Sweep the full 2-D dual-gate grid (tau_conf x tau_sim) for selective precision vs coverage.

    The grid includes the diagonal (tau_conf == tau_sim), so consumers that only
    need a 1-D curve can filter rows where both thresholds are equal.
    """
    thresholds = [0.20, 0.35, 0.50, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95]
    n_total = max(1, len(records))
    curve: List[Dict[str, float]] = []
    for tau_c, tau_s in ((c, s) for c in thresholds for s in thresholds):
        passed = [r for r in records if r["conf"] >= tau_c and r["sim"] >= tau_s]
        cov = len(passed) / n_total
        if passed:
            correct_passed = sum(1 for r in passed if r["correct"])
            sel_prec = correct_passed / len(passed)
            fer = (len(passed) - correct_passed) / n_total
        else:
            sel_prec = 1.0
            fer = 0.0
        curve.append(
            {
                "tau_conf": round(tau_c, 2),
                "tau_sim": round(tau_s, 2),
                "coverage": round(cov, 4),
                "selective_precision": round(sel_prec, 4),
                "false_enrichment_rate": round(fer, 4),
            }
        )
    return curve


def run_training_pipeline(
    mode: str = "lecture",
    device_str: str = "auto",
    epochs: Optional[int] = None,
    seed: int = 42,
    out_dir: Path = Path("artifacts"),
    external_csv: Optional[str] = None,
    difficulty: str = "realistic",
) -> Dict[str, Any]:
    seed_everything(seed)
    device = resolve_device(device_str)
    print(f"=== Better with Less Studio Training Pipeline ===")
    print(f"Mode={mode} | Device={device} | Seed={seed} | Difficulty={difficulty} | Out={out_dir}")

    data_dir = out_dir / "data"
    tok_dir = out_dir / "tokenizers"
    model_dir = out_dir / "models"
    results_dir = out_dir / "results"
    for d in (data_dir, tok_dir, model_dir, results_dir):
        d.mkdir(parents=True, exist_ok=True)

    # 1. Registry
    n_merch = 5000 if mode == "lecture" else 100000
    n_zips = 1200 if mode == "lecture" else 10000
    if difficulty == "realistic":
        n_zips = int(n_zips * 2 / 3)  # denser ZIPs -> more same-ZIP lookalike confusers
    registry_df = build_merchant_registry(
        num_merchants=n_merch,
        num_zips=n_zips,
        seed=seed,
        external_csv=external_csv,
        difficulty=difficulty,
    )
    save_registry(registry_df, data_dir / "merchant_registry.parquet")
    print(f"[1/6] Registry built: {len(registry_df):,} merchants across {registry_df['zip_code'].nunique():,} ZIPs")

    # 2. Zero-leakage 4-split dataset
    splits = make_zero_leakage_splits(registry_df, mode=mode, seed=seed, difficulty=difficulty)
    save_splits(splits, data_dir)
    train_df = splits["train"]
    test_splits = {
        "rulebased": splits["test_rulebased"],
        "esd_rd": splits["test_esd_rd"],
        "esd_zs": splits["test_esd_zs"],
        "rawcleansed": splits["test_rawcleansed"],
    }
    print(
        f"[2/6] Splits built: train={len(train_df):,} | "
        + " | ".join(f"{k}={len(v):,}" for k, v in test_splits.items())
    )

    # 3. Tokenizers
    corpus = (
        train_df["raw_text"].astype(str).tolist()
        + train_df["canonical_name"].astype(str).tolist()
        + registry_df["canonical_name"].astype(str).tolist()
    )
    toks = train_all_tokenizers(corpus, tok_dir)
    print(
        "[3/6] Tokenizers trained: "
        + ", ".join(f"{k}(V={v.get_vocab_size()})" for k, v in toks.items())
    )

    # 4. Train models
    dec_epochs = epochs or (12 if mode == "lecture" else 20)
    encdec_epochs = epochs or (12 if mode == "lecture" else 20)
    enc_epochs = max(4, (epochs or 8) if mode == "lecture" else 12)

    print("[4/6] Training 3 proprietary PyTorch models + Rulebased & ESD baselines...")
    decoder, dec_losses, dec_train_s = train_decoder(
        train_df, toks["bpe_500"], device=device, epochs=dec_epochs
    )
    encdec, encdec_losses, encdec_train_s = train_encdec(
        train_df, toks["bpe_500"], device=device, epochs=encdec_epochs
    )
    encoder, enc_losses, enc_train_s = train_encoder(
        train_df, toks["wordpiece_1000"], device=device, epochs=enc_epochs
    )

    chain_names = registry_df[registry_df["is_chain"].astype(str).str.lower() == "true"]["canonical_name"].tolist()
    rule_engine = RulebasedEngine(extra_chain_names=chain_names)
    esd_engine = ESDEngine(max_depth=5, reject_threshold=0.65)
    esd_engine.fit(train_df, max_samples=6000)

    # Save checkpoints
    torch.save({"config": decoder.config.__dict__, "state_dict": decoder.state_dict()}, model_dir / "prop_decoder.pt")
    torch.save({"config": encdec.config.__dict__, "state_dict": encdec.state_dict()}, model_dir / "prop_encdec.pt")
    torch.save({"config": encoder.config.__dict__, "state_dict": encoder.state_dict()}, model_dir / "prop_encoder.pt")
    esd_engine.save(model_dir / "esd_tree.joblib")

    # 5. Build retrieval indices & measure indexing time
    print("[5/6] Building ZIP-BM25 and Dense Vector indices...")
    bm25_index = ZipBM25Index(registry_df)
    vec_index = ZipVectorIndex.build(registry_df, encoder, toks["wordpiece_1000"], device=device)
    vec_index.save_embeddings(model_dir / "encoder_catalog_embs.npy")
    print(f"      BM25 index_time={bm25_index.index_time_s:.3f}s | Vector index_time={vec_index.index_time_s:.3f}s")

    # 5b. Cross-encoder re-ranker (EXTENSION) trained on ZIP-BM25 + Jaccard hard negatives
    print("[5b/6] Training Tiny Cross-Encoder re-ranker (ZIP-BM25 Top-5 -> rerank)...")
    ce_epochs = epochs or 20
    cross_enc, ce_losses, ce_train_s = train_cross_encoder(
        train_df, toks["wordpiece_1000"], bm25_index, device=device, epochs=ce_epochs, seed=seed
    )
    save_cross_encoder(cross_enc, model_dir / "cross_encoder.pt")

    # 6. Evaluate all 6 models on all 4 splits
    print("[6/6] Evaluating all models on 4 zero-leakage splits...")
    eval_limit = 300 if mode == "lecture" else 400
    dec_acc, dec_lat, gate_records = _evaluate_generative(
        decoder, toks["bpe_500"], bm25_index, test_splits, device, eval_limit=eval_limit, collect_gate_records=True
    )
    encdec_acc, encdec_lat, _ = _evaluate_generative(
        encdec, toks["bpe_500"], bm25_index, test_splits, device, eval_limit=eval_limit
    )
    enc_acc, enc_lat = _evaluate_encoder(
        encoder, toks["wordpiece_1000"], vec_index, test_splits, device, eval_limit=eval_limit
    )
    esd_acc, esd_lat = _evaluate_esd(esd_engine, bm25_index, test_splits, eval_limit=eval_limit)
    rule_acc, rule_lat = _evaluate_rulebased(rule_engine, bm25_index, test_splits, eval_limit=eval_limit)

    ce_acc, ce_lat, ce_recall = _evaluate_cross_encoder(
        cross_enc, toks["wordpiece_1000"], bm25_index, test_splits, device, eval_limit=eval_limit
    )

    def _row(
        mid: str,
        name: str,
        params_m: float,
        accs: Dict[str, float],
        lats: List[float],
        idx_s: float,
    ) -> Dict[str, Any]:
        wt = compute_weighted_accuracy(
            accs["rulebased"], accs["esd_rd"], accs["esd_zs"], accs["rawcleansed"]
        )
        p50 = float(np.percentile(lats, 50)) if lats else 0.0
        p95 = float(np.percentile(lats, 95)) if lats else 0.0
        return {
            "id": mid,
            "name": name,
            "params_m": round(params_m, 2),
            "acc_rule": round(accs["rulebased"], 4),
            "acc_erd": round(accs["esd_rd"], 4),
            "acc_ezs": round(accs["esd_zs"], 4),
            "acc_raw": round(accs["rawcleansed"], 4),
            "weighted_acc": round(wt, 4),
            "infer_ms_p50": round(p50, 2),
            "infer_ms_p95": round(p95, 2),
            "index_time_s": round(idx_s, 3),
        }

    models_summary = [
        _row("prop_decoder", "Proprietary Decoder-Only", decoder.count_parameters() / 1e6, dec_acc, dec_lat, bm25_index.index_time_s),
        _row("prop_encdec", "Proprietary Encoder-Decoder", encdec.count_parameters() / 1e6, encdec_acc, encdec_lat, bm25_index.index_time_s),
        _row("prop_encoder", "Proprietary Encoder-Only", encoder.count_parameters() / 1e6, enc_acc, enc_lat, vec_index.index_time_s),
        _row(
            "bm25_cross_encoder",
            "ZIP-BM25 → Tiny Cross-Encoder (EXTENSION)",
            cross_enc.count_parameters() / 1e6,
            ce_acc,
            ce_lat,
            bm25_index.index_time_s,
        ),
        _row("esd", "ESD (String Distance + Tree)", 0.01, esd_acc, esd_lat, 0.0),
        _row("rulebased", "Rulebased (Regex Engine)", 0.0, rule_acc, rule_lat, 0.0),
    ]
    models_summary[3]["bm25_recall_at5"] = round(float(np.mean(list(ce_recall.values()))), 4)
    models_summary[3]["bm25_recall_at5_by_split"] = {k: round(v, 4) for k, v in ce_recall.items()}
    gate_sweep = compute_gate_sweep(gate_records)

    eval_metrics = {
        "difficulty": difficulty,
        "models": models_summary,
        "gate_sweep": gate_sweep,
        "training_curves": {
            "prop_decoder_loss": dec_losses,
            "prop_encdec_loss": encdec_losses,
            "prop_encoder_loss": enc_losses,
            "cross_encoder_loss": ce_losses,
        },
    }
    (results_dir / "eval_metrics.json").write_text(json.dumps(eval_metrics, indent=2))
    (results_dir / "gate_curve.json").write_text(json.dumps(gate_sweep, indent=2))

    manifest = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "mode": mode,
        "difficulty": difficulty,
        "device": str(device),
        "seed": seed,
        "catalog_size": len(registry_df),
        "unique_zips": int(registry_df["zip_code"].nunique()),
        "train_rows": len(train_df),
        "param_counts": {
            "prop_decoder": decoder.count_parameters(),
            "prop_encdec": encdec.count_parameters(),
            "prop_encoder": encoder.count_parameters(),
            "cross_encoder": cross_enc.count_parameters(),
        },
        "train_seconds": {
            "prop_decoder": round(dec_train_s, 2),
            "prop_encdec": round(encdec_train_s, 2),
            "prop_encoder": round(enc_train_s, 2),
            "cross_encoder": round(ce_train_s, 2),
        },
        "index_seconds": {
            "bm25": round(bm25_index.index_time_s, 3),
            "vector": round(vec_index.index_time_s, 3),
        },
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2))

    print("\n=== Evaluation Summary ===")
    for m in models_summary:
        print(
            f"  {m['name']:30s} | params={m['params_m']:5.2f}M | "
            f"Rule={m['acc_rule']:.3f} ERD={m['acc_erd']:.3f} EZS={m['acc_ezs']:.3f} "
            f"Raw={m['acc_raw']:.3f} | Wt={m['weighted_acc']:.3f} | p50={m['infer_ms_p50']:.1f}ms"
        )
    return {"manifest": manifest, "eval_metrics": eval_metrics}


def main() -> None:
    parser = argparse.ArgumentParser(description="Train all models and evaluate.")
    parser.add_argument("--mode", choices=["lecture", "full"], default="lecture")
    parser.add_argument("--device", choices=["auto", "mps", "cuda", "cpu"], default="auto")
    parser.add_argument("--epochs", type=int, default=None)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out-dir", type=str, default="artifacts")
    parser.add_argument("--external-csv", type=str, default=None)
    parser.add_argument("--difficulty", choices=["easy", "realistic"], default="realistic")
    args = parser.parse_args()

    run_training_pipeline(
        mode=args.mode,
        device_str=args.device,
        epochs=args.epochs,
        seed=args.seed,
        out_dir=Path(args.out_dir),
        external_csv=args.external_csv,
        difficulty=args.difficulty,
    )


if __name__ == "__main__":
    main()
