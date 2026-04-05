from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel, Field

from model import ARTIFACT_PATH, score_review, train_bundle

app = FastAPI(title="Authentiq AI — ML scoring service")


class ExistingReview(BaseModel):
    title: str = ""
    body: str
    product_id: str | None = None
    duplicate_cluster_id: str | None = None


class ScoreRequest(BaseModel):
    title: str
    body: str
    rating: float = Field(ge=1, le=5)
    existing_reviews: list[ExistingReview] = Field(default_factory=list)


@app.get("/health")
def health():
    return {"ok": True, "artifact_exists": ARTIFACT_PATH.exists()}


@app.post("/train")
def train():
    bundle = train_bundle()
    return {"ok": True, "model_version": bundle.version, "artifact_path": str(ARTIFACT_PATH)}


@app.post("/score")
def score(request: ScoreRequest):
    return score_review(
        title=request.title,
        body=request.body,
        rating=request.rating,
        existing_reviews=[item.model_dump() for item in request.existing_reviews],
    )
