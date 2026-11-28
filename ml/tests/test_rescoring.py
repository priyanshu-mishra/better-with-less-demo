import math

import torch
import torch.nn.functional as F

from ml.models.prop_decoder import DecoderConfig, PropDecoderOnly
from ml.tokenizers.train_tokenizers import BOS_ID, EOS_ID, SEP_ID


class _Enc:
    def __init__(self, ids):
        self.ids = ids


class _Tok:
    """Deterministic char-level tokenizer stub (ids 5..)."""

    def encode(self, text):
        return _Enc([5 + (ord(c) % 40) for c in text])


def _model():
    torch.manual_seed(0)
    m = PropDecoderOnly(DecoderConfig(vocab_size=64, d_model=32, n_layers=2, nhead=4, d_ff=64, max_len=64, dropout=0.0))
    return m.eval()


def test_score_candidates_sorted_normalised_and_matches_unbatched():
    m, tok, dev = _model(), _Tok(), torch.device("cpu")
    names = ["Google Workspace", "Bloomberg Terminal", "Go", "Walmart Supercenter Store"]
    out = m.score_candidates("GOOGLE * BLMGRB 71X", tok, dev, names)
    assert {o["name"] for o in out} == set(names)
    lps = [o["avg_logprob"] for o in out]
    assert lps == sorted(lps, reverse=True)
    assert abs(sum(o["prob"] for o in out) - 1.0) < 1e-2

    src = tok.encode("GOOGLE * BLMGRB 71X").ids[:41]
    for o in out:
        tgt = tok.encode(o["name"]).ids + [EOS_ID]
        seq = [BOS_ID] + src + [SEP_ID] + tgt
        lg, _ = m(torch.tensor([seq]))
        lp = F.log_softmax(lg[0], -1)
        s = len(src) + 1
        ref = sum(float(lp[s + i, t]) for i, t in enumerate(tgt)) / len(tgt)
        assert math.isclose(o["avg_logprob"], ref, abs_tol=1e-4)


def test_empty_names():
    assert _model().score_candidates("x", _Tok(), torch.device("cpu"), []) == []
