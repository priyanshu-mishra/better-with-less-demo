"""Pydantic v2 Schemas for the Better with Less FastAPI Inference Server."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    device: str
    models_loaded: List[str]
    catalog_size: int


class TokenizeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=256)


class TokenizeResponse(BaseModel):
    bpe_500: List[str]
    wordpiece_1000: List[str]
    unigram_500: List[str]


class TopTokenOption(BaseModel):
    token: str
    prob: float


class UnconstrainedOption(BaseModel):
    token: str
    prob: float
    masked: Optional[bool] = None


class TokenStep(BaseModel):
    step: int
    token: str
    token_id: int
    prob: float
    surprisal: float
    top5: List[TopTokenOption]
    # Zip-Trie inspector (present only when the trie mask is active)
    allowed_count: Optional[int] = None
    unconstrained_top5: Optional[List[UnconstrainedOption]] = None


class CandidateMatch(BaseModel):
    merchant_id: str
    canonical_name: str
    zip_code: str
    score: float


class ModelArenaResult(BaseModel):
    id: str
    name: str
    predicted_name: str
    matched_merchant_id: Optional[str] = None
    matched_merchant_name: Optional[str] = None
    latency_ms: float
    confidence: float
    similarity: float
    passed_gate: bool
    token_steps: List[TokenStep] = Field(default_factory=list)
    top5_candidates: List[CandidateMatch] = Field(default_factory=list)
    candidate_scores: Optional[List[Dict[str, Any]]] = None


class ArenaRunRequest(BaseModel):
    raw_text: str = Field(..., min_length=1, max_length=256)
    zip_code: str = Field(default="13579", max_length=16)
    use_zip_filter: bool = True
    use_trie_mask: bool = False
    tau_conf: float = Field(default=0.65, ge=0.0, le=1.0)
    tau_sim: float = Field(default=0.60, ge=0.0, le=1.0)
    trie_mode: Literal["greedy", "rescore"] = "greedy"


class ArenaRunResponse(BaseModel):
    tokenization: TokenizeResponse
    models: List[ModelArenaResult]
    pipeline_stage: str


class PipelineSimulateRequest(BaseModel):
    raw_text: str = Field(..., min_length=1, max_length=256)
    zip_code: str = Field(default="13579", max_length=16)
    tau_conf: float = Field(default=0.65, ge=0.0, le=1.0)
    tau_sim: float = Field(default=0.60, ge=0.0, le=1.0)
    use_zip_filter: bool = True
    use_trie_mask: bool = False


class PipelineSimulateResponse(BaseModel):
    preprocess: Dict[str, Any]
    rulebased: Dict[str, Any]
    esd: Dict[str, Any]
    decoder: Dict[str, Any]
    bm25: Dict[str, Any]
    gate: Dict[str, Any]
    handled_by: str
    final_decision: str
    matched_merchant: Optional[Dict[str, Any]] = None


class AttentionRequest(BaseModel):
    raw_text: str = Field(..., min_length=1, max_length=256)
    zip_code: str = Field(default="", max_length=16)


class AttentionResponse(BaseModel):
    src_tokens: List[str]
    gen_tokens: List[str]
    layers: List[List[List[float]]]
    layer_avg: List[List[float]]
    heads_last: List[List[List[float]]]
    predicted_name: Optional[str] = None


class StressRequest(BaseModel):
    merchant_name: str = Field(..., min_length=1, max_length=128)
    zip_code: str = Field(default="13579", max_length=16)
    level: int = Field(default=0, ge=0, le=5)


class StressModelResult(BaseModel):
    prediction: str
    correct: bool
    confidence: float
    latency_ms: float


class StressResponse(BaseModel):
    raw_text: str
    results: Dict[str, StressModelResult]


class EmbeddingSpaceResponse(BaseModel):
    method: str
    explained_variance: List[float]
    points: List[Dict[str, Any]]
    groups: List[Dict[str, Any]]
    n_anchors: Optional[int] = None
    n_txns: Optional[int] = None
    nearest_accuracy: Optional[float] = None
    nearest_accuracy_global: Optional[float] = None
