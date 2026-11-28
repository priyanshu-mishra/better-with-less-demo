"""Integration tests for FastAPI Inference Server endpoints."""

from __future__ import annotations

from fastapi.testclient import TestClient

from services.inference.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert "prop_decoder" in data["models_loaded"]
    assert "prop_encdec" in data["models_loaded"]
    assert "prop_encoder" in data["models_loaded"]
    assert data["catalog_size"] >= 1000


def test_tokenize_endpoint() -> None:
    resp = client.post("/api/tokenize", json={"text": "SWA * EARLYBRD XQQJWQ9V4F4"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["bpe_500"]) > 0
    assert len(data["wordpiece_1000"]) > 0
    assert len(data["unigram_500"]) > 0


def test_arena_run_endpoint() -> None:
    resp = client.post(
        "/api/arena/run",
        json={
            "raw_text": "SWA * EARLYBRD XQQJWQ9V4F4",
            "zip_code": "13579",
            "use_zip_filter": True,
            "use_trie_mask": True,
            "tau_conf": 0.50,
            "tau_sim": 0.50,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "tokenization" in data
    assert "models" in data
    assert len(data["models"]) in (5, 6)  # 6th = bm25_cross_encoder when checkpoint exists
    ids = {m["id"] for m in data["models"]}
    assert {"prop_decoder", "prop_encdec", "prop_encoder", "esd", "rulebased"} <= ids

    dec_entry = next(m for m in data["models"] if m["id"] == "prop_decoder")
    assert len(dec_entry["token_steps"]) > 0
    assert len(dec_entry["top5_candidates"]) > 0
    assert dec_entry["matched_merchant_name"] is not None
    # Trie inspector fields (contract section 3)
    assert all("allowed_count" in st and "unconstrained_top5" in st for st in dec_entry["token_steps"])


def test_pipeline_simulate_endpoint() -> None:
    resp = client.post(
        "/api/pipeline/simulate",
        json={
            "raw_text": "SQ * HM SP NTW P2FJOC4",
            "zip_code": "12345",
            "tau_conf": 0.55,
            "tau_sim": 0.55,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    for key in ("preprocess", "rulebased", "esd", "decoder", "bm25", "gate", "final_decision"):
        assert key in data
    assert data["final_decision"] in {"ENRICHED", "ABSTAIN_RAW"}


def test_attention_endpoint() -> None:
    resp = client.post("/api/attention", json={"raw_text": "GOOGLE * BLMGRB 71X", "zip_code": "10022"})
    assert resp.status_code == 200
    data = resp.json()
    n_src, n_gen = len(data["src_tokens"]), len(data["gen_tokens"])
    assert n_src > 0 and n_gen > 0
    assert len(data["layer_avg"]) == n_gen and len(data["layer_avg"][0]) == n_src
    assert len(data["layers"][0]) == n_gen
    assert abs(sum(data["layer_avg"][0]) - 1.0) < 0.02
    assert len(data["heads_last"]) >= 1


def test_stress_endpoint() -> None:
    resp = client.post(
        "/api/stress", json={"merchant_name": "Southwest Air", "zip_code": "13579", "level": 2}
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["raw_text"]
    assert "prop_decoder" in data["results"]
    for r in data["results"].values():
        assert set(r) >= {"prediction", "correct", "confidence", "latency_ms"}


def test_embedding_space_endpoint() -> None:
    resp = client.get("/api/embedding_space")
    assert resp.status_code == 200
    data = resp.json()
    assert data["method"] == "pca"
    assert len(data["explained_variance"]) == 2
    kinds = {p["kind"] for p in data["points"]}
    assert kinds == {"canonical", "txn"}
    assert 100 <= len(data["points"]) <= 260
    assert len(data["groups"]) >= 3


def test_pna_preflight_header() -> None:
    resp = client.options(
        "/api/health",
        headers={
            "Origin": "https://example.github.io",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Private-Network": "true",
        },
    )
    assert resp.status_code == 200
    assert resp.headers.get("access-control-allow-private-network") == "true"
    assert resp.headers.get("access-control-allow-credentials") != "true"

    # Without the PNA request header, the response should not add the PNA allow header.
    resp_plain = client.options(
        "/api/health",
        headers={
            "Origin": "https://example.github.io",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert resp_plain.status_code == 200
    assert "access-control-allow-private-network" not in resp_plain.headers
