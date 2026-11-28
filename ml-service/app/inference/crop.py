import pandas as pd

from app.services.registry import LoadedModel


def build_frame(payload: dict, model: LoadedModel) -> pd.DataFrame:
    """Order columns exactly as at training time; unknown extras are ignored."""
    cols = model.metadata["features"]
    return pd.DataFrame([{c: payload.get(c) for c in cols}], columns=cols)


def predict_crop(payload: dict, model: LoadedModel, top_k: int = 3) -> dict:
    X = build_frame(payload, model)
    proba = model.pipeline.predict_proba(X)[0]
    classes = list(model.pipeline.classes_)
    ranked = sorted(zip(classes, proba), key=lambda t: t[1], reverse=True)[:top_k]
    return {
        "recommendedCrop": str(ranked[0][0]),
        "alternatives": [{"crop": str(c), "score": round(float(p), 4)} for c, p in ranked[1:]],
        "topScore": round(float(ranked[0][1]), 4),
        "modelVersion": model.metadata["model_version"],
        "explanationAvailable": model.metadata.get("explainable", False),
        "note": "Scores are model probabilities, not guarantees of agronomic suitability.",
    }
