"""Tests for the easy / realistic difficulty switch."""

from __future__ import annotations

import numpy as np
from rapidfuzz import fuzz

from ml.data.build_registry import build_merchant_registry
from ml.data.make_splits import make_zero_leakage_splits
from ml.data.pos_noise_engine import corrupt_merchant_name

NAMES = ["Fulton House Provisions", "Maple Cycling", "Madison Law Group", "Southwest Credit Services",
         "Harbor Ridge Car Wash", "Blue Bottle Coffee", "Hilltop Landscaping", "Crown View Deli"]


def _mean_sim(difficulty: str, tier: str, n: int = 400) -> float:
    rng = np.random.default_rng(3)
    sims = []
    for i in range(n):
        name = NAMES[i % len(NAMES)]
        raw = corrupt_merchant_name(name, rng, tier=tier, city="Dallas", state="TX", difficulty=difficulty)
        sims.append(fuzz.token_set_ratio(raw.lower(), name.lower()) * 0.5 + fuzz.ratio(raw.lower(), name.lower()) * 0.5)
    return float(np.mean(sims))


def test_realistic_noise_is_harsher() -> None:
    assert _mean_sim("realistic", "rawcleansed") < _mean_sim("easy", "rawcleansed") - 3.0
    assert _mean_sim("realistic", "esd_zs") < _mean_sim("easy", "esd_zs")


def test_rulebased_and_esd_rd_unchanged_by_difficulty() -> None:
    for tier in ("rulebased", "esd_rd"):
        a = [corrupt_merchant_name(n, np.random.default_rng(1), tier=tier, difficulty="easy") for n in NAMES]
        b = [corrupt_merchant_name(n, np.random.default_rng(1), tier=tier, difficulty="realistic") for n in NAMES]
        assert a == b


def test_easy_is_deterministic_and_default() -> None:
    a = [corrupt_merchant_name(n, np.random.default_rng(5), tier="rawcleansed") for n in NAMES]
    b = [corrupt_merchant_name(n, np.random.default_rng(5), tier="rawcleansed", difficulty="easy") for n in NAMES]
    assert a == b
    r1 = build_merchant_registry(600, 150, seed=2)
    r2 = build_merchant_registry(600, 150, seed=2, difficulty="easy")
    assert r1.equals(r2)
    s1 = make_zero_leakage_splits(r1, "lecture", seed=2)
    s2 = make_zero_leakage_splits(r1, "lecture", seed=2, difficulty="easy")
    assert s1["test_rawcleansed"].equals(s2["test_rawcleansed"])


def test_realistic_registry_has_more_same_zip_lookalikes_and_no_leakage() -> None:
    easy = build_merchant_registry(1500, 300, seed=9)
    real = build_merchant_registry(1500, 300, seed=9, difficulty="realistic")
    assert len(real) == 1500

    def lookalikes(df) -> int:
        n = 0
        for _, g in df.groupby("zip_code"):
            stems = g["canonical_name"].str.split().str[0]
            n += int((stems.value_counts() > 1).sum())
        return n

    assert lookalikes(real) > lookalikes(easy)

    splits = make_zero_leakage_splits(real, "lecture", seed=9, difficulty="realistic")
    train_ids, train_names = set(splits["train"]["merchant_id"]), set(splits["train"]["canonical_name"])
    for k in ("test_esd_zs", "test_rawcleansed"):
        assert not (train_ids & set(splits[k]["merchant_id"]))
        assert not (train_names & set(splits[k]["canonical_name"]))
