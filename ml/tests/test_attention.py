"""Attention extraction + Zip-Trie inspector tests (tiny random-init decoder)."""

from __future__ import annotations

import pytest
import torch

from ml.models.prop_decoder import DecoderConfig, PropDecoderOnly
from ml.tokenizers.train_tokenizers import train_bpe


@pytest.fixture(scope="module")
def setup():
    names = ["Southwest Air", "Southwest Vacations", "Netflix", "Walmart", "Google Ads"]
    corpus = names + [n.upper() for n in names] + ["SQ * SWA EARLYBRD ABC123", "GOOGLE * BLMGRB 71X"]
    tok = train_bpe(corpus * 20, vocab_size=120)
    torch.manual_seed(0)
    model = PropDecoderOnly(DecoderConfig(vocab_size=tok.get_vocab_size(), n_layers=3, nhead=4, d_model=32, d_ff=64, dropout=0.0))
    return model, tok, names


def test_attention_shapes_and_rows_sum_to_one(setup):
    model, tok, _ = setup
    out = model.generate("SWA * EARLYBRD", tok, torch.device("cpu"), max_new_tokens=4, return_attention=True)
    assert len(out) == 4
    _pred, _conf, steps, attn = out
    n_gen, n_src = len(attn["gen_tokens"]), len(attn["src_tokens"])
    assert n_gen == len(steps) and n_src > 0
    assert len(attn["layers"]) == 3
    assert len(attn["layers"][0]) == n_gen and len(attn["layers"][0][0]) == n_src
    assert len(attn["layer_avg"]) == n_gen
    assert len(attn["heads_last"]) == 4 and len(attn["heads_last"][0]) == n_gen
    for layer in attn["layers"]:
        for row in layer:
            assert abs(sum(row) - 1.0) < 0.01
    for row in attn["layer_avg"]:
        assert abs(sum(row) - 1.0) < 0.01
    for head in attn["heads_last"]:
        for row in head:
            assert abs(sum(row) - 1.0) < 0.01


def test_default_generate_returns_three_tuple(setup):
    model, tok, _ = setup
    out = model.generate("SWA * EARLYBRD", tok, torch.device("cpu"), max_new_tokens=3)
    assert len(out) == 3


def test_return_attn_does_not_change_forward_default(setup):
    model, _tok, _ = setup
    model.eval()
    x = torch.tensor([[1, 12, 25, 33, 3, 44]], dtype=torch.long)
    with torch.no_grad():
        a, loss = model(x)
        b, loss2, attn = model(x, return_attn=True)
    assert torch.allclose(a, b, atol=1e-5)
    assert len(attn) == 3 and attn[0].shape == (1, 4, 6, 6)
    # causal: no mass on future positions
    assert float(torch.triu(attn[0][0, 0], diagonal=1).sum()) < 1e-6


def test_trie_steps_carry_allowed_count(setup):
    model, tok, names = setup
    _pred, _conf, steps = model.generate(
        "SWA * EARLYBRD", tok, torch.device("cpu"), max_new_tokens=6, allowed_names=names
    )
    assert steps
    for st in steps:
        assert isinstance(st["allowed_count"], int) and st["allowed_count"] >= 1
        assert len(st["unconstrained_top5"]) > 0
        assert {"token", "prob"} <= set(st["unconstrained_top5"][0])
    # no trie -> no inspector fields
    _p, _c, plain = model.generate("SWA * EARLYBRD", tok, torch.device("cpu"), max_new_tokens=3)
    assert all("allowed_count" not in s for s in plain)
