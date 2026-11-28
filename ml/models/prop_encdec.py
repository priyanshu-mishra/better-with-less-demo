"""Proprietary Encoder-Decoder Transformer (~1.52M parameters).

Faithful replication of Ding et al. (2025) Table 3:
  - Tokenizer: BPE (V=500)
  - Embedding dim: D=128
  - Layers: 4 Encoder + 4 Decoder layers (nhead=8, d_ff=256)
  - Objective: Sequence-to-sequence Cross-Entropy mapping noisy POS string -> canonical name
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

import torch
import torch.nn as nn
import torch.nn.functional as F
from tokenizers import Tokenizer

from ml.models.prop_decoder import PrefixTrie
from ml.tokenizers.train_tokenizers import BOS_ID, EOS_ID, PAD_ID, clean_display_token


@dataclass
class EncDecConfig:
    vocab_size: int = 500
    d_model: int = 128
    n_enc_layers: int = 4
    n_dec_layers: int = 4
    nhead: int = 8
    d_ff: int = 256
    max_len: int = 64
    dropout: float = 0.1


class PropEncDec(nn.Module):
    """~1.52M parameter Encoder-Decoder Transformer."""

    def __init__(self, config: Optional[EncDecConfig] = None) -> None:
        super().__init__()
        self.config = config or EncDecConfig()
        c = self.config

        self.src_tok_emb = nn.Embedding(c.vocab_size, c.d_model, padding_idx=PAD_ID)
        self.tgt_tok_emb = nn.Embedding(c.vocab_size, c.d_model, padding_idx=PAD_ID)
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
        dec_layer = nn.TransformerDecoderLayer(
            d_model=c.d_model,
            nhead=c.nhead,
            dim_feedforward=c.d_ff,
            dropout=c.dropout,
            activation="gelu",
            batch_first=True,
            norm_first=True,
        )
        self.encoder = nn.TransformerEncoder(enc_layer, num_layers=c.n_enc_layers, enable_nested_tensor=False)
        self.decoder = nn.TransformerDecoder(dec_layer, num_layers=c.n_dec_layers)
        self.enc_ln = nn.LayerNorm(c.d_model)
        self.dec_ln = nn.LayerNorm(c.d_model)
        self.lm_head = nn.Linear(c.d_model, c.vocab_size, bias=False)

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

    def encode(self, src_ids: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        bsz, slen = src_ids.shape
        pos = torch.arange(slen, device=src_ids.device).unsqueeze(0).expand(bsz, slen)
        x = self.drop(self.src_tok_emb(src_ids) + self.pos_emb(pos))
        src_pad_mask = src_ids.eq(PAD_ID)
        memory = self.enc_ln(self.encoder(x, src_key_padding_mask=src_pad_mask))
        return memory, src_pad_mask

    def decode(
        self,
        tgt_ids: torch.Tensor,
        memory: torch.Tensor,
        src_pad_mask: torch.Tensor,
    ) -> torch.Tensor:
        bsz, tlen = tgt_ids.shape
        device = tgt_ids.device
        pos = torch.arange(tlen, device=device).unsqueeze(0).expand(bsz, tlen)
        y = self.drop(self.tgt_tok_emb(tgt_ids) + self.pos_emb(pos))
        tgt_mask = torch.triu(torch.full((tlen, tlen), float("-inf"), device=device), diagonal=1)
        tgt_pad_mask = tgt_ids.eq(PAD_ID)
        out = self.decoder(
            tgt=y,
            memory=memory,
            tgt_mask=tgt_mask,
            tgt_key_padding_mask=tgt_pad_mask,
            memory_key_padding_mask=src_pad_mask,
        )
        return self.lm_head(self.dec_ln(out))

    def forward(
        self,
        src_ids: torch.Tensor,
        tgt_in_ids: torch.Tensor,
        tgt_out_ids: Optional[torch.Tensor] = None,
    ) -> Tuple[torch.Tensor, Optional[torch.Tensor]]:
        memory, src_pad_mask = self.encode(src_ids)
        logits = self.decode(tgt_in_ids, memory, src_pad_mask)
        loss: Optional[torch.Tensor] = None
        if tgt_out_ids is not None:
            loss = F.cross_entropy(
                logits.reshape(-1, logits.size(-1)),
                tgt_out_ids.reshape(-1),
                ignore_index=PAD_ID,
            )
        return logits, loss

    @torch.no_grad()
    def generate(
        self,
        raw_text: str,
        tokenizer: Tokenizer,
        device: torch.device,
        max_new_tokens: int = 20,
        allowed_names: Optional[List[str]] = None,
    ) -> Tuple[str, float, List[Dict[str, Any]]]:
        """Greedy decode canonical merchant name from encoder memory."""
        self.eval()
        src_toks = tokenizer.encode(raw_text).ids[: self.config.max_len - 2]
        src_ids = torch.tensor([[BOS_ID] + src_toks + [EOS_ID]], dtype=torch.long, device=device)
        memory, src_pad_mask = self.encode(src_ids)

        trie: Optional[PrefixTrie] = None
        if allowed_names:
            seqs = [tokenizer.encode(name).ids + [EOS_ID] for name in allowed_names if name.strip()]
            if seqs:
                trie = PrefixTrie(seqs)

        tgt_seq = [BOS_ID]
        gen_ids: List[int] = []
        token_steps: List[Dict[str, Any]] = []
        step_probs: List[float] = []

        for step in range(max_new_tokens):
            if len(tgt_seq) >= self.config.max_len:
                break
            tgt_tensor = torch.tensor([tgt_seq], dtype=torch.long, device=device)
            logits = self.decode(tgt_tensor, memory, src_pad_mask)
            next_logits = logits[0, -1, :].clone()

            if trie is not None:
                allowed = trie.allowed_next(gen_ids)
                if allowed:
                    mask = torch.full_like(next_logits, float("-inf"))
                    mask[allowed] = 0.0
                    next_logits = next_logits + mask

            probs = F.softmax(next_logits, dim=-1)
            top_vals, top_idxs = torch.topk(probs, k=min(5, probs.numel()))
            next_id = int(top_idxs[0].item())
            next_prob = float(top_vals[0].item())

            if next_id == EOS_ID or next_id == PAD_ID:
                break

            gen_ids.append(next_id)
            tgt_seq.append(next_id)
            step_probs.append(max(next_prob, 1e-9))

            tok_str = clean_display_token(tokenizer.id_to_token(next_id) or "")
            surprisal = float(-math.log(max(next_prob, 1e-9)))
            top5 = [
                {
                    "token": clean_display_token(tokenizer.id_to_token(int(i.item())) or ""),
                    "prob": round(float(v.item()), 4),
                }
                for v, i in zip(top_vals, top_idxs)
                if float(v.item()) > 0.0
            ]
            token_steps.append(
                {
                    "step": step,
                    "token": tok_str,
                    "token_id": next_id,
                    "prob": round(next_prob, 4),
                    "surprisal": round(surprisal, 4),
                    "top5": top5,
                }
            )

        predicted_text = tokenizer.decode(gen_ids, skip_special_tokens=True).strip()
        if step_probs:
            confidence = float(math.exp(sum(math.log(p) for p in step_probs) / len(step_probs)))
        else:
            confidence = 0.0
        return predicted_text, round(confidence, 4), token_steps


def collate_encdec_batch(
    batch: List[Tuple[List[int], List[int]]],
    max_len: int = 64,
) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
    srcs = [[BOS_ID] + s[: max_len - 2] + [EOS_ID] for s, _ in batch]
    tgt_ins = [[BOS_ID] + t[: max_len - 2] for _, t in batch]
    tgt_outs = [t[: max_len - 2] + [EOS_ID] for _, t in batch]

    max_s = min(max_len, max(len(x) for x in srcs))
    max_t = min(max_len, max(len(x) for x in tgt_ins))

    src_t = torch.full((len(batch), max_s), PAD_ID, dtype=torch.long)
    tin_t = torch.full((len(batch), max_t), PAD_ID, dtype=torch.long)
    tout_t = torch.full((len(batch), max_t), PAD_ID, dtype=torch.long)

    for i, (s, ti, to) in enumerate(zip(srcs, tgt_ins, tgt_outs)):
        src_t[i, : len(s)] = torch.tensor(s[:max_s], dtype=torch.long)
        tin_t[i, : len(ti)] = torch.tensor(ti[:max_t], dtype=torch.long)
        tout_t[i, : len(to)] = torch.tensor(to[:max_t], dtype=torch.long)

    return src_t, tin_t, tout_t
