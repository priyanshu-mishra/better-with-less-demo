"""Proprietary Encoder-Only Bi-Encoder (~11.03M parameters).

Faithful replication of Ding et al. (2025) Section 3.3 & Table 3:
  - Tokenizer: WordPiece (V=1000)
  - Embedding dim: D=512
  - Layers: L=8 Transformer Encoder layers (nhead=8, d_ff=256)
  - Pooling: Masked mean pooling + L2 normalization
  - Objective: Equation 1 Contrastive Loss with Jaccard Hard Negatives:
      L = (1 - pos_sim) + max(0, neg_sim - 0.5)
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional, Sequence, Tuple

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from tokenizers import Tokenizer

from ml.tokenizers.train_tokenizers import BOS_ID, EOS_ID, PAD_ID


@dataclass
class EncoderConfig:
    vocab_size: int = 1000
    d_model: int = 512
    n_layers: int = 8
    nhead: int = 8
    d_ff: int = 256
    max_len: int = 64
    dropout: float = 0.1
    margin: float = 0.5


def equation1_contrastive_loss(
    anchor_emb: torch.Tensor,
    pos_emb: torch.Tensor,
    neg_emb: torch.Tensor,
    margin: float = 0.5,
) -> torch.Tensor:
    """Equation 1 from Ding et al. (2025):
    L = (1 - cos(anchor, pos)) + max(0, cos(anchor, neg) - margin).
    Assumes inputs are L2-normalized.
    """
    pos_sim = (anchor_emb * pos_emb).sum(dim=-1)
    neg_sim = (anchor_emb * neg_emb).sum(dim=-1)
    loss = (1.0 - pos_sim) + F.relu(neg_sim - margin)
    return loss.mean()


class PropEncoderOnly(nn.Module):
    """~11.03M parameter Transformer Bi-Encoder."""

    def __init__(self, config: Optional[EncoderConfig] = None) -> None:
        super().__init__()
        self.config = config or EncoderConfig()
        c = self.config

        self.tok_emb = nn.Embedding(c.vocab_size, c.d_model, padding_idx=PAD_ID)
        self.pos_emb = nn.Embedding(c.max_len, c.d_model)
        self.drop = nn.Dropout(c.dropout)

        enc_layer = nn.TransformerEncoderLayer(
            d_model=c.d_model,
            nhead=c.nhead,
            dim_feedforward=c.d_ff,
            dropout=c.dropout,
            activation="gelu",
            batch_first=True,
            norm_first=True,
        )
        self.encoder = nn.TransformerEncoder(enc_layer, num_layers=c.n_layers, enable_nested_tensor=False)
        self.ln_f = nn.LayerNorm(c.d_model)

        self._init_weights()

    def _init_weights(self) -> None:
        for m in self.modules():
            if isinstance(m, nn.Linear):
                nn.init.normal_(m.weight, mean=0.0, std=0.02)
                if m.bias is not None:
                    nn.init.zeros_(m.bias)
            elif isinstance(m, nn.Embedding):
                nn.init.normal_(m.weight, mean=0.0, std=0.02)
                if m.padding_idx is not None:
                    with torch.no_grad():
                        m.weight[m.padding_idx].zero_()

    def count_parameters(self) -> int:
        return sum(p.numel() for p in self.parameters())

    def forward(self, input_ids: torch.Tensor) -> torch.Tensor:
        bsz, seq_len = input_ids.shape
        if seq_len > self.config.max_len:
            input_ids = input_ids[:, : self.config.max_len]
            seq_len = self.config.max_len

        pos = torch.arange(seq_len, device=input_ids.device).unsqueeze(0).expand(bsz, seq_len)
        x = self.drop(self.tok_emb(input_ids) + self.pos_emb(pos))
        pad_mask = input_ids.eq(PAD_ID)
        h = self.ln_f(self.encoder(x, src_key_padding_mask=pad_mask))

        # Masked mean pooling
        valid = (~pad_mask).unsqueeze(-1).float()
        denom = valid.sum(dim=1).clamp(min=1.0)
        pooled = (h * valid).sum(dim=1) / denom
        return F.normalize(pooled, p=2, dim=-1)

    @torch.no_grad()
    def encode_texts(
        self,
        texts: Sequence[str],
        tokenizer: Tokenizer,
        device: torch.device,
        batch_size: int = 256,
    ) -> np.ndarray:
        self.eval()
        all_embs: List[np.ndarray] = []
        max_len = self.config.max_len

        for i in range(0, len(texts), batch_size):
            chunk = texts[i : i + batch_size]
            ids_list = [[BOS_ID] + tokenizer.encode(t).ids[: max_len - 2] + [EOS_ID] for t in chunk]
            m_len = max(len(x) for x in ids_list)
            tensor = torch.full((len(chunk), m_len), PAD_ID, dtype=torch.long, device=device)
            for j, ids in enumerate(ids_list):
                tensor[j, : len(ids)] = torch.tensor(ids, dtype=torch.long, device=device)
            emb = self.forward(tensor)
            all_embs.append(emb.cpu().numpy().astype(np.float32))

        if not all_embs:
            return np.zeros((0, self.config.d_model), dtype=np.float32)
        return np.vstack(all_embs)


def collate_encoder_triplets(
    batch: List[Tuple[List[int], List[int], List[int]]],
    max_len: int = 64,
) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
    def _pad(seqs: List[List[int]]) -> torch.Tensor:
        wrapped = [[BOS_ID] + s[: max_len - 2] + [EOS_ID] for s in seqs]
        ml = min(max_len, max(len(x) for x in wrapped))
        out = torch.full((len(wrapped), ml), PAD_ID, dtype=torch.long)
        for i, w in enumerate(wrapped):
            out[i, : len(w)] = torch.tensor(w[:ml], dtype=torch.long)
        return out

    anchors = _pad([b[0] for b in batch])
    positives = _pad([b[1] for b in batch])
    negatives = _pad([b[2] for b in batch])
    return anchors, positives, negatives
