"""Tests for the Tiny Cross-Encoder (EXTENSION)."""

from __future__ import annotations

import torch

from ml.models.cross_encoder import (
    CrossEncoderConfig,
    TinyCrossEncoder,
    collate_pairs,
    encode_pair,
    load_cross_encoder,
    rerank,
    save_cross_encoder,
)
from ml.tokenizers.train_tokenizers import train_wordpiece

CORPUS = ["southwest air", "southwest vacations", "google pay", "google workspace", "sq *blue bottle coffee",
          "netflix", "nfl shop", "bloomberg terminal"] * 5


def _tiny() -> TinyCrossEncoder:
    return TinyCrossEncoder(CrossEncoderConfig(vocab_size=200, d_model=32, n_layers=1, nhead=2, d_ff=64, max_len=48))


def test_default_param_count_in_range() -> None:
    n = TinyCrossEncoder().count_parameters()
    assert 1_200_000 <= n <= 1_800_000, n


def test_forward_shape_and_pair_encoding() -> None:
    tok = train_wordpiece(CORPUS, vocab_size=200)
    ids, seg = encode_pair(tok, "SQ *BLUE BOTTLE", "Blue Bottle Coffee", 48)
    assert len(ids) == len(seg) <= 48
    assert ids[0] == 1 and ids[-1] == 3 and set(seg) == {0, 1}
    long_ids, _ = encode_pair(tok, "x " * 200, "y " * 200, 48)
    assert len(long_ids) <= 48
    model = _tiny()
    x, s = collate_pairs([encode_pair(tok, "a b", "c", 48), encode_pair(tok, "google pay", "google workspace", 48)])
    out = model(x, s)
    assert out.shape == (2,) and torch.isfinite(out).all()


def test_rerank_returns_all_sorted() -> None:
    tok = train_wordpiece(CORPUS, vocab_size=200)
    model = _tiny()
    cands = ["Southwest Air", "Southwest Vacations", "Google Pay", "Netflix", "NFL Shop"]
    out = rerank(model, tok, "SWA * EARLYBRD", cands, torch.device("cpu"))
    assert sorted(i for i, _ in out) == list(range(5))
    scores = [s for _, s in out]
    assert scores == sorted(scores, reverse=True) and all(0.0 <= s <= 1.0 for s in scores)
    assert rerank(model, tok, "x", [], torch.device("cpu")) == []


def test_save_load_roundtrip(tmp_path) -> None:
    tok = train_wordpiece(CORPUS, vocab_size=200)
    model = _tiny().eval()
    p = tmp_path / "ce.pt"
    save_cross_encoder(model, p)
    loaded = load_cross_encoder(p, torch.device("cpu"))
    assert loaded.config == model.config
    a = rerank(model, tok, "google pay", ["Google Pay", "Netflix"], torch.device("cpu"))
    b = rerank(loaded, tok, "google pay", ["Google Pay", "Netflix"], torch.device("cpu"))
    assert [i for i, _ in a] == [i for i, _ in b]
    assert all(abs(x[1] - y[1]) < 1e-6 for x, y in zip(a, b))
