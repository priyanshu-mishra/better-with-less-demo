"""Unit tests for the 3 Proprietary PyTorch Models, Causal Mask, Eq. 1 Loss & Prefix-Trie."""

from __future__ import annotations

import torch

from ml.models.prop_decoder import DecoderConfig, PropDecoderOnly, collate_decoder_batch
from ml.models.prop_encdec import EncDecConfig, PropEncDec, collate_encdec_batch
from ml.models.prop_encoder import EncoderConfig, PropEncoderOnly, equation1_contrastive_loss
from ml.tokenizers.train_tokenizers import train_bpe


def test_parameter_counts_match_paper() -> None:
    dec = PropDecoderOnly(DecoderConfig(vocab_size=500))
    ed = PropEncDec(EncDecConfig(vocab_size=500))
    enc = PropEncoderOnly(EncoderConfig(vocab_size=1000))

    dec_m = dec.count_parameters() / 1e6
    ed_m = ed.count_parameters() / 1e6
    enc_m = enc.count_parameters() / 1e6

    assert 1.68 <= dec_m <= 1.76, f"Expected ~1.72M, got {dec_m:.3f}M"
    assert 1.48 <= ed_m <= 1.56, f"Expected ~1.52M, got {ed_m:.3f}M"
    assert 10.95 <= enc_m <= 11.15, f"Expected ~11.03M, got {enc_m:.3f}M"


def test_decoder_causal_mask_no_future_leakage() -> None:
    torch.manual_seed(0)
    model = PropDecoderOnly(DecoderConfig(vocab_size=500, dropout=0.0))
    model.eval()

    x1 = torch.tensor([[1, 12, 25, 33, 3, 44, 55, 2]], dtype=torch.long)
    x2 = x1.clone()
    x2[0, 6] = 99  # Mutate future token at index 6

    with torch.no_grad():
        logits1, _ = model(x1)
        logits2, _ = model(x2)

    # All positions < 6 must be strictly identical
    assert torch.allclose(logits1[:, :6, :], logits2[:, :6, :], atol=1e-5)


def test_decoder_and_encdec_loss_forward() -> None:
    dec = PropDecoderOnly(DecoderConfig(vocab_size=500))
    inp, lab = collate_decoder_batch([([10, 11, 12], [20, 21]), ([15, 16], [22, 23, 24])])
    logits, loss = dec(inp, labels=lab)
    assert logits.shape[0] == 2
    assert loss is not None and torch.isfinite(loss)

    ed = PropEncDec(EncDecConfig(vocab_size=500))
    src, tin, tout = collate_encdec_batch([([10, 11, 12], [20, 21]), ([15, 16], [22, 23, 24])])
    ed_logits, ed_loss = ed(src, tin, tgt_out_ids=tout)
    assert ed_logits.shape[0] == 2
    assert ed_loss is not None and torch.isfinite(ed_loss)


def test_equation1_contrastive_loss_exact() -> None:
    # Unit-norm orthogonal & aligned vectors
    a = torch.tensor([[1.0, 0.0]], dtype=torch.float32)
    p = torch.tensor([[1.0, 0.0]], dtype=torch.float32)  # cos = 1.0 -> (1 - 1) = 0
    n_easy = torch.tensor([[0.0, 1.0]], dtype=torch.float32)  # cos = 0.0 -> max(0, 0 - 0.5) = 0
    n_hard = torch.tensor([[0.8, 0.6]], dtype=torch.float32)  # cos = 0.8 -> max(0, 0.8 - 0.5) = 0.3

    loss_easy = equation1_contrastive_loss(a, p, n_easy, margin=0.5)
    loss_hard = equation1_contrastive_loss(a, p, n_hard, margin=0.5)

    assert abs(float(loss_easy.item()) - 0.0) < 1e-6
    assert abs(float(loss_hard.item()) - 0.3) < 1e-6


def test_zip_trie_constrained_decoding_zero_hallucination() -> None:
    corpus = [
        "Southwest Air",
        "Southwest Cargo",
        "Southern Air Charter",
        "Panera Bread",
        "SWA * EARLYBRD XQQJWQ9V4F4",
    ] * 20
    tok = train_bpe(corpus, vocab_size=120)
    dec = PropDecoderOnly(DecoderConfig(vocab_size=tok.get_vocab_size()))
    allowed = ["Southwest Air", "Southwest Cargo", "Southern Air Charter"]

    pred, conf, steps = dec.generate(
        "SWA * EARLYBRD XQQJWQ9V4F4",
        tokenizer=tok,
        device=torch.device("cpu"),
        allowed_names=allowed,
    )
    allowed_lower = {a.lower() for a in allowed}
    assert pred.lower() in allowed_lower, f"Trie hallucinated '{pred}' not in {allowed}"
    assert 0.0 <= conf <= 1.0
    assert len(steps) > 0
