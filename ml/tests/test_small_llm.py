"""Small-LLM baseline: prompt builder + post-processing (no weights, no downloads)."""

from __future__ import annotations

import pandas as pd

from ml.models.small_llm import (
    VARIANTS,
    build_messages,
    build_user_prompt,
    clean_generation,
    select_fewshot_examples,
    snap_to_catalogue,
)


class FakeBM25:
    def __init__(self, cands):
        self.cands = cands
        self.calls = []

    def search(self, q, zip_code=None, top_k=5, use_zip_filter=True):
        self.calls.append((q, zip_code, top_k, use_zip_filter))
        return self.cands


def test_zero_shot_prompt_text():
    p = build_user_prompt("GOOGLE * BLMGRB 71X", "10022")
    assert p == (
        "Normalise this bank transaction descriptor to the merchant's canonical brand name. "
        "Descriptor: GOOGLE * BLMGRB 71X  ZIP: 10022. Answer with the name only."
    )
    msgs = build_messages("X", "1")
    assert [m["role"] for m in msgs] == ["user"]


def test_fewshot_messages_alternate_and_end_with_query():
    ex = [("A", "1", "Alpha"), ("B", "2", "Beta")]
    msgs = build_messages("Q", "9", ex)
    assert [m["role"] for m in msgs] == ["user", "assistant", "user", "assistant", "user"]
    assert msgs[1]["content"] == "Alpha" and "Descriptor: Q" in msgs[-1]["content"]


def test_select_fewshot_deterministic_distinct_from_train():
    df = pd.DataFrame(
        {"raw_text": [f"r{i}" for i in range(50)], "zip_code": ["1"] * 50,
         "canonical_name": [f"n{i % 20}" for i in range(50)]}
    )
    a, b = select_fewshot_examples(df), select_fewshot_examples(df)
    assert a == b and len(a) == 6 and len({x[2] for x in a}) == 6
    assert all(x[0] in set(df.raw_text) for x in a)


def test_clean_generation():
    assert clean_generation('"Bloomberg Terminal".') == "Bloomberg Terminal"
    assert clean_generation("Name: Netflix\nextra") == "Netflix"
    assert clean_generation("\n  \n") == ""


def test_snap_uses_zip_scoped_bm25_and_scoring_rule():
    bm = FakeBM25([{"canonical_name": "Bloomberg Terminal", "score": 0.8}])
    r = snap_to_catalogue(bm, "google boomb", "10022", "Bloomberg Terminal")
    assert bm.calls == [("google boomb", "10022", 5, True)]
    assert r["snap_correct"] and not r["raw_correct"] and r["similarity"] == 0.8
    r2 = snap_to_catalogue(FakeBM25([]), "netflix", "1", "Netflix")
    assert r2["snap_correct"] and r2["raw_correct"] and r2["top"] is None


def test_variant_ids_binding():
    assert [v["id"] for v in VARIANTS] == ["small_llm_zeroshot", "small_llm_fewshot", "small_llm_lora"]
