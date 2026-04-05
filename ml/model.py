from __future__ import annotations

import csv
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

import joblib
import numpy as np
from scipy.sparse import csr_matrix, hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics.pairwise import cosine_similarity


ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "data" / "training_reviews.csv"
ARTIFACT_DIR = ROOT / "artifacts"
ARTIFACT_PATH = ARTIFACT_DIR / "review_model.joblib"
MODEL_VERSION = "tfidf-logreg-ridge-v1"


@dataclass
class ModelBundle:
    text_vectorizer: TfidfVectorizer
    authenticity_model: LogisticRegression
    spam_model: LogisticRegression
    usefulness_model: Ridge
    version: str


def load_training_rows() -> list[dict[str, str]]:
    with DATA_PATH.open("r", encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def _feature_matrix(rows: Iterable[dict[str, str]], vectorizer: TfidfVectorizer | None = None):
    rows = list(rows)
    text = [f"{row['title']} {row['body']}" for row in rows]
    numeric = np.array(
        [extract_numeric_features(row["title"], row["body"], float(row["rating"])) for row in rows],
        dtype=float,
    )
    sparse_numeric = csr_matrix(numeric)

    if vectorizer is None:
        vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            min_df=1,
            max_features=900,
            stop_words="english",
        )
        text_features = vectorizer.fit_transform(text)
    else:
        text_features = vectorizer.transform(text)

    return hstack([text_features, sparse_numeric]), vectorizer


def extract_numeric_features(title: str, body: str, rating: float) -> list[float]:
    combined = f"{title} {body}"
    lower = combined.lower()
    tokens = [token for token in "".join(char if char.isalnum() or char.isspace() else " " for char in lower).split() if token]
    spam_terms = ["buy", "perfect", "amazing", "life", "best", "forever"]
    useful_terms = ["battery", "setup", "shipping", "quality", "desk", "lid", "fit", "sound", "comfort", "pairing"]
    uppercase_ratio = sum(1 for char in combined if char.isupper()) / max(len(combined), 1)
    exclamation_ratio = combined.count("!") / max(len(combined), 1)
    first_person = 1.0 if any(token in {"i", "my", "me", "we"} for token in tokens) else 0.0
    balance = 1.0 if any(token in {"but", "however", "though"} for token in tokens) else 0.0

    return [
        len(tokens),
        len(set(tokens)),
        uppercase_ratio,
        exclamation_ratio,
        sum(lower.count(term) for term in spam_terms),
        sum(lower.count(term) for term in useful_terms),
        first_person,
        balance,
        float(rating),
    ]


def train_bundle() -> ModelBundle:
    rows = load_training_rows()
    features, vectorizer = _feature_matrix(rows)
    authenticity_targets = np.array([int(row["authenticity_label"]) for row in rows], dtype=int)
    usefulness_targets = np.array([float(row["usefulness_label"]) for row in rows], dtype=float)
    spam_targets = np.array([int(row["spam_label"]) for row in rows], dtype=int)

    authenticity_model = LogisticRegression(max_iter=1500)
    spam_model = LogisticRegression(max_iter=1500)
    usefulness_model = Ridge(alpha=1.5)

    authenticity_model.fit(features, authenticity_targets)
    spam_model.fit(features, spam_targets)
    usefulness_model.fit(features, usefulness_targets)

    bundle = ModelBundle(
        text_vectorizer=vectorizer,
        authenticity_model=authenticity_model,
        spam_model=spam_model,
        usefulness_model=usefulness_model,
        version=MODEL_VERSION,
    )
    save_bundle(bundle)
    return bundle


def save_bundle(bundle: ModelBundle) -> None:
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, ARTIFACT_PATH)


def load_bundle() -> ModelBundle:
    if ARTIFACT_PATH.exists():
        return joblib.load(ARTIFACT_PATH)
    return train_bundle()


def score_review(
    title: str,
    body: str,
    rating: float,
    existing_reviews: list[dict[str, str | float]] | None = None,
) -> dict[str, object]:
    bundle = load_bundle()
    row = [{"title": title, "body": body, "rating": str(rating)}]
    features, _ = _feature_matrix(row, bundle.text_vectorizer)

    authenticity = float(bundle.authenticity_model.predict_proba(features)[0, 1])
    spam = float(bundle.spam_model.predict_proba(features)[0, 1])
    usefulness = float(np.clip(bundle.usefulness_model.predict(features)[0], 0, 1))

    duplicate_cluster_id, duplicate_similarity = detect_duplicate_cluster(
        bundle,
        title=title,
        body=body,
        existing_reviews=existing_reviews or [],
    )

    explanation = build_explanation(
        title=title,
        body=body,
        authenticity=authenticity,
        usefulness=usefulness,
        spam=spam,
        duplicate_cluster_id=duplicate_cluster_id,
        duplicate_similarity=duplicate_similarity,
    )

    return {
        "authenticity_score": round(authenticity, 2),
        "usefulness_score": round(usefulness, 2),
        "spam_score": round(spam, 2),
        "duplicate_cluster_id": duplicate_cluster_id,
        "model_version": bundle.version,
        "explanation": explanation,
    }


def detect_duplicate_cluster(
    bundle: ModelBundle,
    title: str,
    body: str,
    existing_reviews: list[dict[str, str | float]],
) -> tuple[str | None, float]:
    if not existing_reviews:
        return None, 0.0

    candidate_text = [f"{title} {body}"]
    existing_text = [f"{review.get('title', '')} {review.get('body', '')}" for review in existing_reviews]
    candidate_vector = bundle.text_vectorizer.transform(candidate_text)
    existing_vectors = bundle.text_vectorizer.transform(existing_text)
    similarities = cosine_similarity(candidate_vector, existing_vectors)[0]

    best_index = int(np.argmax(similarities))
    best_similarity = float(similarities[best_index])
    if best_similarity < 0.84:
        return None, best_similarity

    existing = existing_reviews[best_index]
    duplicate_cluster = existing.get("duplicate_cluster_id")
    if isinstance(duplicate_cluster, str) and duplicate_cluster:
        return duplicate_cluster, best_similarity
    product_id = existing.get("product_id", "review")
    return f"cluster-{product_id}-ml", best_similarity


def build_explanation(
    title: str,
    body: str,
    authenticity: float,
    usefulness: float,
    spam: float,
    duplicate_cluster_id: str | None,
    duplicate_similarity: float,
) -> list[str]:
    combined = f"{title} {body}".lower()
    details = []

    if any(term in combined for term in ["battery", "setup", "fit", "quality", "lid", "comfort", "sound"]):
        details.append("Includes specific product attributes that improve usefulness.")
    else:
        details.append("Adds limited product-specific detail, which lowers usefulness.")

    if authenticity >= 0.7:
        details.append("Model found language patterns consistent with firsthand usage.")
    else:
        details.append("Language looks less like a firsthand experience report.")

    if spam >= 0.65:
        details.append("Promotional or repetitive wording increased spam probability.")
    else:
        details.append("Review does not strongly match spam language patterns.")

    if duplicate_cluster_id:
        details.append(
            f"Near-duplicate similarity was detected (cosine {duplicate_similarity:.2f}) and grouped into {duplicate_cluster_id}."
        )
    else:
        details.append("No strong near-duplicate cluster match was detected.")

    if usefulness >= 0.75 and len(details) > 3:
        return details[:4]
    return details
