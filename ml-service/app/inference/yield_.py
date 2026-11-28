import pandas as pd

from app.services.registry import LoadedModel


def predict_yield(payload: dict, model: LoadedModel) -> dict:
    cols = model.metadata["features"]
    X = pd.DataFrame([{c: payload.get(c) for c in cols}], columns=cols)
    pred = max(float(model.pipeline.predict(X)[0]), 0.0)
    q = model.metadata.get("residual_quantiles", {})
    interval = None
    if q:
        interval = {
            "lower": round(max(pred + q["q05"], 0.0), 4),
            "upper": round(pred + q["q95"], 4),
            "level": 0.90,
            "method": "empirical validation-residual quantiles",
        }
    out = {
        "crop": payload["crop"],
        "estimatedYield": round(pred, 4),
        "unit": model.metadata.get("yield_unit", "unit of training target"),
        "uncertaintyInterval": interval,
        "modelVersion": model.metadata["model_version"],
        "explanationAvailable": model.metadata.get("explainable", False),
    }
    if payload.get("area"):
        out["estimatedProduction"] = round(pred * float(payload["area"]), 4)
        out["productionNote"] = "yield x area; valid only if area and yield units are consistent."
    return out
