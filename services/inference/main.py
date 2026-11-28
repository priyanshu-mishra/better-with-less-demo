"""FastAPI Inference Server for Better with Less Studio.

Serves real PyTorch inference for:
  - Proprietary Decoder-Only (1.72M, BPE-500) + optional Zip-Trie constrained decoding
  - Proprietary Encoder-Decoder (1.52M, BPE-500)
  - Proprietary Encoder-Only Bi-Encoder (11.03M, WordPiece-1000)
  - Legacy ESD (rapidfuzz + DecisionTree) & Rulebased (Regex) engines
  - Figure 5 Production Cascade simulator
"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from ml.inference_bundle import InferenceBundle
from services.inference.schemas import (
    ArenaRunRequest,
    AttentionRequest,
    AttentionResponse,
    EmbeddingSpaceResponse,
    StressRequest,
    StressResponse,
    ArenaRunResponse,
    HealthResponse,
    PipelineSimulateRequest,
    PipelineSimulateResponse,
    TokenizeRequest,
    TokenizeResponse,
)

_bundle: Optional[InferenceBundle] = None


def get_bundle() -> InferenceBundle:
    global _bundle
    if _bundle is None:
        artifacts_dir = Path(os.environ.get("BWL_ARTIFACTS_DIR", "artifacts"))
        device = os.environ.get("BWL_DEVICE", "auto")
        if not (artifacts_dir / "models" / "prop_decoder.pt").exists():
            raise HTTPException(
                status_code=503,
                detail=f"Trained artifacts not found in {artifacts_dir.resolve()}. Run `python -m ml.train_all --mode lecture` first.",
            )
        _bundle = InferenceBundle(artifacts_dir=artifacts_dir, device_str=device)
    return _bundle


@asynccontextmanager
async def lifespan(_app: FastAPI):
    artifacts_dir = Path(os.environ.get("BWL_ARTIFACTS_DIR", "artifacts"))
    if (artifacts_dir / "models" / "prop_decoder.pt").exists():
        get_bundle()
    yield


app = FastAPI(
    title="Better with Less — Live PyTorch Inference API",
    version="1.0.0",
    description="Live inference backend for Ding et al. (JPMorgan Chase & Co., 2025) replication studio.",
    lifespan=lifespan,
)

class PrivateNetworkAccessMiddleware:
    """Outermost ASGI middleware adding Access-Control-Allow-Private-Network for PNA preflights."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope.get("method") != "OPTIONS":
            await self.app(scope, receive, send)
            return

        wants_pna = any(
            name.lower() == b"access-control-request-private-network"
            and value.strip().lower() == b"true"
            for name, value in scope.get("headers", ())
        )
        if not wants_pna:
            await self.app(scope, receive, send)
            return

        async def send_with_pna(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", ()))
                if not any(k.lower() == b"access-control-allow-private-network" for k, _ in headers):
                    headers.append((b"access-control-allow-private-network", b"true"))
                message = {**message, "headers": headers}
            await send(message)

        await self.app(scope, receive, send_with_pna)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    allow_private_network=True,
)
# Added after CORSMiddleware so it is outermost and wraps CORS preflight responses.
app.add_middleware(PrivateNetworkAccessMiddleware)


@app.get("/api/health", response_model=HealthResponse)
def health() -> HealthResponse:
    bundle = get_bundle()
    return HealthResponse(
        status="ok",
        device=str(bundle.device),
        models_loaded=bundle.models_loaded,
        catalog_size=len(bundle.registry_df),
    )


@app.post("/api/tokenize", response_model=TokenizeResponse)
def tokenize(req: TokenizeRequest) -> TokenizeResponse:
    bundle = get_bundle()
    res = bundle.tokenize(req.text)
    return TokenizeResponse(**res)


@app.post("/api/arena/run", response_model=ArenaRunResponse)
def arena_run(req: ArenaRunRequest) -> ArenaRunResponse:
    bundle = get_bundle()
    res = bundle.run_arena(
        raw_text=req.raw_text,
        zip_code=req.zip_code,
        use_zip_filter=req.use_zip_filter,
        use_trie_mask=req.use_trie_mask,
        tau_conf=req.tau_conf,
        tau_sim=req.tau_sim,
        trie_mode=req.trie_mode,
    )
    return ArenaRunResponse(**res)


@app.post("/api/pipeline/simulate", response_model=PipelineSimulateResponse)
def pipeline_simulate(req: PipelineSimulateRequest) -> PipelineSimulateResponse:
    bundle = get_bundle()
    res = bundle.simulate_pipeline(
        raw_text=req.raw_text,
        zip_code=req.zip_code,
        tau_conf=req.tau_conf,
        tau_sim=req.tau_sim,
        use_zip_filter=req.use_zip_filter,
        use_trie_mask=req.use_trie_mask,
    )
    return PipelineSimulateResponse(**res)


@app.post("/api/attention", response_model=AttentionResponse)
def attention(req: AttentionRequest) -> AttentionResponse:
    bundle = get_bundle()
    return AttentionResponse(**bundle.attention(req.raw_text, req.zip_code))


@app.post("/api/stress", response_model=StressResponse)
def stress(req: StressRequest) -> StressResponse:
    bundle = get_bundle()
    return StressResponse(**bundle.stress(req.merchant_name, req.zip_code, req.level))


@app.get("/api/embedding_space", response_model=EmbeddingSpaceResponse)
def embedding_space() -> EmbeddingSpaceResponse:
    bundle = get_bundle()
    return EmbeddingSpaceResponse(**bundle.embedding_space())
