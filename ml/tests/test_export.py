"""Stress-test generator + export schema tests."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from ml.export_traces import PRESET_EXAMPLES, STRESS_PRESET_IDS
from ml.inference_bundle import STRESS_LEVELS, make_stress_text

NAMES = ["Southwest Air", "Southwest Vacations", "Walmart", "Bloomberg Terminal", "Netflix", "Google Ads"]


def test_stress_levels_deterministic():
    for n in NAMES:
        a = [make_stress_text(n, lv) for lv in range(6)]
        b = [make_stress_text(n, lv) for lv in range(6)]
        assert a == b


def test_level0_is_clean_canonical_uppercase():
    for n in NAMES:
        assert make_stress_text(n, 0) == n.upper()


def test_stress_levels_cumulative():
    for n in NAMES:
        t = [make_stress_text(n, lv) for lv in range(6)]
        assert t[1].upper() != t[0] or t[1] != t[0]  # casing / spacing / punct applied
        assert t[2].endswith(t[1])  # L2 = prefix + L1 body
        assert len(t[2]) > len(t[1])
        assert t[3] != t[2]  # vowel drop / abbreviation changes the body
        assert t[3][:2] == t[2][:2]  # same aggregator prefix kept
        assert t[4].startswith(t[3]) and len(t[4]) > len(t[3])  # hash + store id appended
        assert len(t[5]) <= 22 and t[4].startswith(t[5][:10])  # truncated view of L4


def test_stress_preset_merchants_in_registry_and_presets():
    ids = {e["id"] for e in PRESET_EXAMPLES}
    assert set(STRESS_PRESET_IDS) <= ids
    assert len(STRESS_LEVELS) == 6 and [l["level"] for l in STRESS_LEVELS] == list(range(6))


def test_exported_traces_schema_v2_or_later():
    path = Path("shared/precomputed_traces.json")
    if not path.exists():
        pytest.skip("precomputed traces not exported yet")
    d = json.loads(path.read_text())
    if d.get("meta", {}).get("schema_version", 0) < 2:
        pytest.skip("traces not v2")
    assert {"stress_test", "embedding_space"} <= set(d)
    assert "difficulty" in d["meta"]
    p0 = d["presets"][0]
    assert {"models", "models_trie", "attention"} <= set(p0)
    assert len(d["stress_test"]["levels"]) == 6
    for m in d["stress_test"]["merchants"]:
        assert len(m["levels"]) == 6
    kinds = {p["kind"] for p in d["embedding_space"]["points"]}
    assert kinds == {"canonical", "txn"}


def test_exported_llm_fields_if_present():
    path = Path("shared/precomputed_traces.json")
    if not path.exists():
        pytest.skip("precomputed traces not exported yet")
    d = json.loads(path.read_text())
    if "llm_meta" not in d:
        pytest.skip("no LLM baseline in export")
    assert d["meta"]["schema_version"] >= 3
    ids = {v["id"] for v in d["llm_meta"]["variants"]}
    assert {"base_model", "params_m", "prompt_example", "note"} <= set(d["llm_meta"])
    for p in d["presets"]:
        assert ids <= {m["id"] for m in p["models"]}
    for m in d["stress_test"]["merchants"]:
        for lv in m["levels"]:
            assert ids <= set(lv["results"])
