"""Unit tests for Registry, Zero-Leakage Splits, Jaccard Mining, BM25 & Figure 5 Cascade."""

from __future__ import annotations

import torch

from ml.data.build_registry import PAPER_MERCHANTS, build_merchant_registry
from ml.data.make_splits import (
    compute_weighted_accuracy,
    make_zero_leakage_splits,
    mine_jaccard_hard_negatives,
)
from ml.models.baselines import ESDEngine, RulebasedEngine
from ml.models.prop_decoder import DecoderConfig, PropDecoderOnly
from ml.retrieval.bm25_index import ZipBM25Index
from ml.retrieval.production_pipeline import ProductionPipeline
from ml.tokenizers.train_tokenizers import train_bpe


def test_registry_contains_exact_paper_merchants() -> None:
    df = build_merchant_registry(num_merchants=800, num_zips=200, seed=42)
    assert len(df) == 800
    for pm in PAPER_MERCHANTS:
        sub = df[df["merchant_id"] == pm["merchant_id"]]
        assert len(sub) == 1
        assert sub.iloc[0]["canonical_name"] == pm["canonical_name"]
        assert sub.iloc[0]["zip_code"] == pm["zip_code"]


def test_zero_leakage_splits_and_weighted_accuracy() -> None:
    df = build_merchant_registry(num_merchants=1200, num_zips=300, seed=7)
    splits = make_zero_leakage_splits(df, mode="lecture", seed=7)

    train_ids = set(splits["train"]["merchant_id"])
    train_names = set(splits["train"]["canonical_name"])

    for unseen_key in ("test_esd_zs", "test_rawcleansed"):
        u_ids = set(splits[unseen_key]["merchant_id"])
        u_names = set(splits[unseen_key]["canonical_name"])
        assert len(train_ids & u_ids) == 0, f"ID leakage in {unseen_key}"
        assert len(train_names & u_names) == 0, f"Name leakage in {unseen_key}"

    wt = compute_weighted_accuracy(0.66, 0.95, 0.91, 0.72)
    expected = 0.63 * 0.66 + 0.085 * 0.95 + 0.085 * 0.91 + 0.20 * 0.72
    assert abs(wt - expected) < 1e-9


def test_jaccard_hard_negative_mining() -> None:
    names = [
        "Southwest Air",
        "Southwest Cargo",
        "Panera Bread",
        "Panera Catering",
        "Family Express",
        "Family Dollar",
    ]
    hn = mine_jaccard_hard_negatives(names, min_jaccard=0.5, seed=42)
    for n in names:
        neg, score = hn[n]
        assert neg != n
        assert 0.0 <= score < 1.0
    assert hn["Panera Bread"][0] == "Panera Catering"


def test_bm25_zip_filter_and_production_cascade() -> None:
    df = build_merchant_registry(num_merchants=400, num_zips=100, seed=42)
    bm25 = ZipBM25Index(df)
    res = bm25.search("Southwest Air", zip_code="13579", top_k=5, use_zip_filter=True)
    assert len(res) > 0
    assert res[0]["canonical_name"] == "Southwest Air"
    assert res[0]["merchant_id"] == "JPMC003"

    # Test Figure 5 cascade routing
    rule = RulebasedEngine()
    esd = ESDEngine(reject_threshold=0.75)
    tok = train_bpe(df["canonical_name"].tolist() * 5, vocab_size=150)
    dec = PropDecoderOnly(DecoderConfig(vocab_size=tok.get_vocab_size()))

    pipe = ProductionPipeline(
        rule_engine=rule,
        esd_engine=esd,
        decoder=dec,
        bpe_tokenizer=tok,
        bm25_index=bm25,
        device=torch.device("cpu"),
    )
    out_rule = pipe.simulate("SQ PANERA BREAD RYGUSIZY6R4", zip_code="19971")
    assert out_rule["handled_by"] == "rulebased"
    assert out_rule["final_decision"] == "ENRICHED"
    assert out_rule["matched_merchant"]["canonical_name"] == "Panera Bread"

    out_hard = pipe.simulate("SWA * EARLYBRD XQQJWQ9V4F4", zip_code="13579", use_trie_mask=True)
    assert out_hard["rulebased"]["status"] == "miss"
    assert out_hard["decoder"]["status"] == "generated"
    assert out_hard["decoder"]["trie_constrained"] is True
