"""Tiny Cross-Encoder re-ranker (EXTENSION, not in Ding et al. 2025).

Stage 2 of the "ZIP-BM25 Top-5 -> TinyCrossEncoder rerank" baseline.
Input:  [CLS] raw_text [SEP] candidate_name [SEP]   (WordPiece-1000 tokenizer)
        with segment embeddings (0 = raw, 1 = candidate), bidirectional encoder,
        CLS -> Linear -> 1 relevance logit.

The shared tokenizers have no dedicated [CLS] token; id 1 ([BOS]) plays the [CLS] role.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from pathlib import Path
from typing import List, Optional, Sequence, Tuple

import torch
import torch.nn as nn

PAD_ID = 0
CLS_ID = 1  # [BOS] reused as [CLS]
SEP_ID = 3


@dataclass
class CrossEncoderConfig:
    vocab_size: int = 1000
    d_model: int = 128
    n_layers: int = 4
    nhead: int = 4
    d_ff: int = 1024  # contract lists 512 (=0.93M params); 1024 hits the ~1.5M target
    max_len: int = 96
    dropout: float = 0.1


class TinyCrossEncoder(nn.Module):
    def __init__(self, config: Optional[CrossEncoderConfig] = None) -> None:
        super().__init__()
        self.config = config or CrossEncoderConfig()
        c = self.config
        self.tok_emb = nn.Embedding(c.vocab_size, c.d_model, padding_idx=PAD_ID)
        self.pos_emb = nn.Embedding(c.max_len, c.d_model)
        self.seg_emb = nn.Embedding(2, c.d_model)
        self.emb_norm = nn.LayerNorm(c.d_model)
        self.drop = nn.Dropout(c.dropout)
        layer = nn.TransformerEncoderLayer(
            d_model=c.d_model,
            nhead=c.nhead,
            dim_feedforward=c.d_ff,
            dropout=c.dropout,
            activation="gelu",
            batch_first=True,
            norm_first=True,
        )
        self.encoder = nn.TransformerEncoder(layer, num_layers=c.n_layers, enable_nested_tensor=False)
        self.final_norm = nn.LayerNorm(c.d_model)
        self.head = nn.Linear(c.d_model, 1)

    def count_parameters(self) -> int:
        return sum(p.numel() for p in self.parameters())

    def forward(self, input_ids: torch.Tensor, segment_ids: torch.Tensor) -> torch.Tensor:
        """Returns relevance logits of shape (B,)."""
        b, t = input_ids.shape
        pos = torch.arange(t, device=input_ids.device).unsqueeze(0)
        x = self.tok_emb(input_ids) + self.pos_emb(pos) + self.seg_emb(segment_ids)
        x = self.drop(self.emb_norm(x))
        x = self.encoder(x, src_key_padding_mask=(input_ids == PAD_ID))
        x = self.final_norm(x[:, 0])
        return self.head(x).squeeze(-1)


def encode_pair(tokenizer, raw_text: str, candidate: str, max_len: int = 96) -> Tuple[List[int], List[int]]:
    """[CLS] raw [SEP] cand [SEP] -> (ids, segment_ids), truncated to max_len."""
    budget = max_len - 3
    raw_ids = tokenizer.encode(str(raw_text)).ids
    cand_ids = tokenizer.encode(str(candidate)).ids
    # Truncate the longer side first so both segments stay represented.
    while len(raw_ids) + len(cand_ids) > budget:
        if len(raw_ids) >= len(cand_ids):
            raw_ids = raw_ids[:-1]
        else:
            cand_ids = cand_ids[:-1]
    ids = [CLS_ID] + raw_ids + [SEP_ID] + cand_ids + [SEP_ID]
    seg = [0] * (len(raw_ids) + 2) + [1] * (len(cand_ids) + 1)
    return ids, seg


def collate_pairs(
    pairs: Sequence[Tuple[List[int], List[int]]],
    device: Optional[torch.device] = None,
) -> Tuple[torch.Tensor, torch.Tensor]:
    t = max(len(p[0]) for p in pairs)
    ids = torch.zeros(len(pairs), t, dtype=torch.long)
    seg = torch.zeros(len(pairs), t, dtype=torch.long)
    for i, (a, s) in enumerate(pairs):
        ids[i, : len(a)] = torch.tensor(a)
        seg[i, : len(s)] = torch.tensor(s)
    if device is not None:
        ids, seg = ids.to(device), seg.to(device)
    return ids, seg


@torch.no_grad()
def rerank(
    model: TinyCrossEncoder,
    tokenizer,
    raw_text: str,
    candidates: List[str],
    device: torch.device,
) -> List[Tuple[int, float]]:
    """Score every candidate; returns [(candidate_index, sigmoid_score)] sorted descending."""
    if not candidates:
        return []
    model.eval()
    pairs = [encode_pair(tokenizer, raw_text, c, model.config.max_len) for c in candidates]
    ids, seg = collate_pairs(pairs, device)
    scores = torch.sigmoid(model(ids, seg)).float().cpu().tolist()
    return sorted(((i, float(s)) for i, s in enumerate(scores)), key=lambda x: x[1], reverse=True)


def save_cross_encoder(model: TinyCrossEncoder, path: Path) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"config": asdict(model.config), "state_dict": model.state_dict()}, path)


def load_cross_encoder(path: Path, device: Optional[torch.device] = None) -> TinyCrossEncoder:
    ckpt = torch.load(Path(path), map_location=device or "cpu")
    model = TinyCrossEncoder(CrossEncoderConfig(**ckpt["config"]))
    model.load_state_dict(ckpt["state_dict"])
    model.to(device or "cpu")
    model.eval()
    return model
