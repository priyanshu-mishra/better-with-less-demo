"""Proprietary Decoder-Only Transformer (~1.72M parameters).

Faithful replication of Ding et al. (2025) Table 3:
  - Tokenizer: BPE (V=500)
  - Embedding dim: D=128
  - Layers: L=8 causal Transformer blocks (nhead=8, d_ff=512)
  - Training objective: Target-masked autoregressive Cross-Entropy on
    [BOS] raw_text [SEP] canonical_name [EOS]
  - Inference features:
      * Per-token probability, surprisal (-log p), and top-5 alternatives
      * Optional Zip-Scoped Prefix-Trie Constrained Decoding that masks
        invalid token logits to -inf (0% hallucination outside ZIP catalog).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Sequence, Tuple

import torch
import torch.nn as nn
import torch.nn.functional as F
from tokenizers import Tokenizer

from ml.tokenizers.train_tokenizers import BOS_ID, EOS_ID, PAD_ID, SEP_ID, clean_display_token


@dataclass
class DecoderConfig:
    vocab_size: int = 500
    d_model: int = 128
    n_layers: int = 8
    nhead: int = 8
    d_ff: int = 512
    max_len: int = 64
    dropout: float = 0.1


class PrefixTrie:
    """Token-ID prefix trie for constrained decoding over a ZIP-scoped catalog."""

    def __init__(self, sequences: Sequence[Sequence[int]]) -> None:
        self.root: Dict[int, Any] = {}
        for seq in sequences:
            node = self.root
            for tok_id in seq:
                if tok_id not in node:
                    node[tok_id] = {}
                node = node[tok_id]

    def allowed_next(self, prefix: Sequence[int]) -> List[int]:
        node = self.root
        for tok_id in prefix:
            if tok_id not in node:
                return []
            node = node[tok_id]
        return list(node.keys())


class CausalBlock(nn.Module):
    def __init__(self, d_model: int, nhead: int, d_ff: int, dropout: float) -> None:
        super().__init__()
        self.ln1 = nn.LayerNorm(d_model)
        self.attn = nn.MultiheadAttention(d_model, nhead, dropout=dropout, batch_first=True)
        self.ln2 = nn.LayerNorm(d_model)
        self.ffn = nn.Sequential(
            nn.Linear(d_model, d_ff),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(d_ff, d_model),
            nn.Dropout(dropout),
        )

    def forward(
        self,
        x: torch.Tensor,
        causal_mask: torch.Tensor,
        key_padding_mask: Optional[torch.Tensor] = None,
        return_attn: bool = False,
    ):
        h = self.ln1(x)
        attn_out, attn_w = self.attn(
            h,
            h,
            h,
            attn_mask=causal_mask,
            key_padding_mask=key_padding_mask,
            need_weights=return_attn,
            average_attn_weights=False,
        )
        x = x + attn_out
        x = x + self.ffn(self.ln2(x))
        if return_attn:
            return x, attn_w  # attn_w: [B, nhead, T, T]
        return x


class PropDecoderOnly(nn.Module):
    """~1.72M parameter causal Decoder-Only Transformer."""

    def __init__(self, config: Optional[DecoderConfig] = None) -> None:
        super().__init__()
        self.config = config or DecoderConfig()
        c = self.config
        self.tok_emb = nn.Embedding(c.vocab_size, c.d_model, padding_idx=PAD_ID)
        self.pos_emb = nn.Embedding(c.max_len, c.d_model)
        self.drop = nn.Dropout(c.dropout)
        self.blocks = nn.ModuleList(
            [CausalBlock(c.d_model, c.nhead, c.d_ff, c.dropout) for _ in range(c.n_layers)]
        )
        self.ln_f = nn.LayerNorm(c.d_model)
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

    @staticmethod
    def build_causal_mask(seq_len: int, device: torch.device) -> torch.Tensor:
        return torch.triu(torch.full((seq_len, seq_len), float("-inf"), device=device), diagonal=1)

    def forward(
        self,
        input_ids: torch.Tensor,
        labels: Optional[torch.Tensor] = None,
        return_attn: bool = False,
    ):
        """Default returns (logits, loss). With return_attn=True returns
        (logits, loss, [per-layer attention [B, nhead, T, T]])."""
        bsz, seq_len = input_ids.shape
        if seq_len > self.config.max_len:
            input_ids = input_ids[:, : self.config.max_len]
            seq_len = self.config.max_len
            if labels is not None:
                labels = labels[:, :seq_len]

        device = input_ids.device
        pos = torch.arange(seq_len, device=device).unsqueeze(0).expand(bsz, seq_len)
        x = self.drop(self.tok_emb(input_ids) + self.pos_emb(pos))
        causal_mask = self.build_causal_mask(seq_len, device)
        key_padding_mask = input_ids.eq(PAD_ID)

        attn_per_layer: List[torch.Tensor] = []
        for blk in self.blocks:
            if return_attn:
                x, w = blk(x, causal_mask=causal_mask, key_padding_mask=key_padding_mask, return_attn=True)
                attn_per_layer.append(w)
            else:
                x = blk(x, causal_mask=causal_mask, key_padding_mask=key_padding_mask)

        logits = self.lm_head(self.ln_f(x))

        loss: Optional[torch.Tensor] = None
        if labels is not None:
            shift_logits = logits[:, :-1, :].contiguous()
            shift_labels = labels[:, 1:].contiguous()
            loss = F.cross_entropy(
                shift_logits.view(-1, shift_logits.size(-1)),
                shift_labels.view(-1),
                ignore_index=-100,
            )
        if return_attn:
            return logits, loss, attn_per_layer
        return logits, loss

    @torch.no_grad()
    def score_candidates(
        self,
        raw_text: str,
        tokenizer: Tokenizer,
        device: torch.device,
        names: Sequence[str],
        max_src_tokens: int = 41,
    ) -> List[Dict[str, Any]]:
        """[EXTENSION] Whole-name rescoring of a ZIP catalog.

        Scores each candidate by the length-normalised sequence log-prob
        mean_i log p(tgt_i | BOS src SEP tgt_<i) over target tokens incl. EOS, in ONE
        padded batch. Returns [{name, avg_logprob, prob}] sorted desc; prob is a
        softmax over the avg_logprobs across candidates.
        """
        self.eval()
        names = [n for n in names if str(n).strip()]
        if not names:
            return []
        max_len = self.config.max_len
        src = tokenizer.encode(raw_text).ids[:max_src_tokens]
        s = len(src) + 1  # SEP index; logits at j predict token j+1
        rows: List[List[int]] = []
        tgts: List[List[int]] = []
        for name in names:
            tgt = (tokenizer.encode(name).ids + [EOS_ID])[: max(1, max_len - s - 1)]
            tgts.append(tgt)
            rows.append(([BOS_ID] + src + [SEP_ID] + tgt)[:max_len])
        width = max(len(r) for r in rows)
        inp = torch.full((len(rows), width), PAD_ID, dtype=torch.long, device=device)
        for i, r in enumerate(rows):
            inp[i, : len(r)] = torch.tensor(r, dtype=torch.long, device=device)
        logits, _ = self.forward(inp)
        lp = F.log_softmax(logits.float(), dim=-1)
        scores: List[float] = []
        for i, tgt in enumerate(tgts):
            idx = torch.arange(len(tgt), device=device)
            tok = torch.tensor(tgt, dtype=torch.long, device=device)
            scores.append(float(lp[i, s + idx, tok].mean().item()))
        probs = torch.softmax(torch.tensor(scores, dtype=torch.float64), dim=0).tolist()
        out = [
            {"name": n, "avg_logprob": round(sc, 4), "prob": round(p, 4)}
            for n, sc, p in zip(names, scores, probs)
        ]
        out.sort(key=lambda d: d["avg_logprob"], reverse=True)
        return out

    @torch.no_grad()
    def generate(
        self,
        raw_text: str,
        tokenizer: Tokenizer,
        device: torch.device,
        max_new_tokens: int = 20,
        allowed_names: Optional[List[str]] = None,
        return_attention: bool = False,
    ):
        """Greedy decode canonical name with token-level probabilities and optional Trie mask.

        Returns (text, confidence, token_steps); with return_attention=True a 4th
        value (contract section 3 attention object) is appended.
        """
        self.eval()
        src_ids = tokenizer.encode(raw_text).ids[: self.config.max_len - max_new_tokens - 3]
        prompt_ids = [BOS_ID] + src_ids + [SEP_ID]

        trie: Optional[PrefixTrie] = None
        if allowed_names:
            seqs = [tokenizer.encode(name).ids + [EOS_ID] for name in allowed_names if name.strip()]
            if seqs:
                trie = PrefixTrie(seqs)

        seq = list(prompt_ids)
        gen_ids: List[int] = []
        token_steps: List[Dict[str, Any]] = []
        step_probs: List[float] = []
        n_src = len(src_ids)
        attn_rows: List[List[torch.Tensor]] = []  # [n_gen][L] -> [nhead, n_src]

        for step in range(max_new_tokens):
            if len(seq) >= self.config.max_len:
                break
            inp = torch.tensor([seq], dtype=torch.long, device=device)
            if return_attention:
                logits, _, attn_layers = self.forward(inp, return_attn=True)
            else:
                logits, _ = self.forward(inp)
                attn_layers = []
            next_logits = logits[0, -1, :].clone()
            unconstrained_top5: Optional[List[Dict[str, Any]]] = None
            allowed_count: Optional[int] = None

            if trie is not None:
                allowed = trie.allowed_next(gen_ids)
                allowed_count = len(allowed)
                un_probs = F.softmax(next_logits, dim=-1)
                un_vals, un_idxs = torch.topk(un_probs, k=min(5, un_probs.numel()))
                allowed_set = set(allowed)
                unconstrained_top5 = [
                    {
                        "token": clean_display_token(tokenizer.id_to_token(int(i.item())) or ""),
                        "prob": round(float(v.item()), 4),
                        **({"masked": True} if allowed and int(i.item()) not in allowed_set else {}),
                    }
                    for v, i in zip(un_vals, un_idxs)
                ]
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

            if return_attention:
                # Query at the last input position (the one that produced this token)
                # -> attention onto source positions 1..n_src (skip BOS at 0 and SEP).
                attn_rows.append(
                    [w[0, :, -1, 1 : 1 + n_src].detach().float().cpu() for w in attn_layers]
                )

            gen_ids.append(next_id)
            seq.append(next_id)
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
            if allowed_count is not None:
                token_steps[-1]["allowed_count"] = allowed_count
                token_steps[-1]["unconstrained_top5"] = unconstrained_top5

        predicted_text = tokenizer.decode(gen_ids, skip_special_tokens=True).strip()
        if step_probs:
            # Geometric mean of token probabilities as sequence confidence in [0, 1]
            confidence = float(math.exp(sum(math.log(p) for p in step_probs) / len(step_probs)))
        else:
            confidence = 0.0
        if not return_attention:
            return predicted_text, round(confidence, 4), token_steps

        attention = self._pack_attention(
            [self._attn_display(tokenizer, i) for i in src_ids],
            [self._attn_display(tokenizer, i) for i in gen_ids],
            attn_rows,
        )
        return predicted_text, round(confidence, 4), token_steps, attention

    @staticmethod
    def _attn_display(tokenizer: Tokenizer, tok_id: int) -> str:
        t = clean_display_token(tokenizer.id_to_token(tok_id) or "")
        return "\u2423" if t in ("\u0120", "\u2581") else t  # bare space-marker token -> visible space symbol

    def _pack_attention(
        self,
        src_tokens: List[str],
        gen_tokens: List[str],
        attn_rows: List[List[torch.Tensor]],
        ndigits: int = 4,
    ) -> Dict[str, Any]:
        n_src = len(src_tokens)
        n_gen = len(attn_rows)
        n_layers = self.config.n_layers
        if n_gen == 0 or n_src == 0:
            return {
                "src_tokens": src_tokens,
                "gen_tokens": gen_tokens,
                "layers": [[] for _ in range(n_layers)],
                "layer_avg": [],
                "heads_last": [[] for _ in range(self.config.nhead)],
            }

        def renorm(t: torch.Tensor) -> torch.Tensor:  # [..., n_src] -> rows sum to 1
            return t / t.sum(dim=-1, keepdim=True).clamp(min=1e-9)

        # stacked: [n_gen, L, nhead, n_src]
        stacked = torch.stack([torch.stack(r, dim=0) for r in attn_rows], dim=0)
        layers = renorm(stacked.mean(dim=2))  # [n_gen, L, n_src]
        layers_t = layers.permute(1, 0, 2)  # [L, n_gen, n_src]
        layer_avg = renorm(layers_t[-2:].mean(dim=0))  # [n_gen, n_src]
        heads_last = renorm(stacked[:, -1, :, :]).permute(1, 0, 2)  # [nhead, n_gen, n_src]
        return {
            "src_tokens": src_tokens,
            "gen_tokens": gen_tokens,
            "layers": layers_t.double().round(decimals=ndigits).tolist(),
            "layer_avg": layer_avg.double().round(decimals=ndigits).tolist(),
            "heads_last": heads_last.double().round(decimals=ndigits).tolist(),
        }


def collate_decoder_batch(
    batch: List[Tuple[List[int], List[int]]],
    max_len: int = 64,
) -> Tuple[torch.Tensor, torch.Tensor]:
    """Collate (src_ids, tgt_ids) into target-masked causal LM tensors."""
    seqs: List[List[int]] = []
    labs: List[List[int]] = []
    for src_ids, tgt_ids in batch:
        max_src = max(8, max_len - len(tgt_ids) - 3)
        s = src_ids[:max_src]
        t = tgt_ids[: max_len - len(s) - 3]
        inp = [BOS_ID] + s + [SEP_ID] + t + [EOS_ID]
        # Mask prompt tokens with -100 so loss only supervises canonical name generation
        lab = [-100] * (len(s) + 2) + t + [EOS_ID]
        seqs.append(inp)
        labs.append(lab)

    batch_max = min(max_len, max(len(x) for x in seqs))
    input_tensor = torch.full((len(seqs), batch_max), PAD_ID, dtype=torch.long)
    label_tensor = torch.full((len(seqs), batch_max), -100, dtype=torch.long)
    for i, (inp, lab) in enumerate(zip(seqs, labs)):
        n = min(len(inp), batch_max)
        input_tensor[i, :n] = torch.tensor(inp[:n], dtype=torch.long)
        label_tensor[i, :n] = torch.tensor(lab[:n], dtype=torch.long)
    return input_tensor, label_tensor
