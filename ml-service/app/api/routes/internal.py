from fastapi import APIRouter, Depends, HTTPException

from app.api.schemas.schemas import CropRequest, FertilizerRequest, YieldRequest
from app.core.security import require_service_token
from app.explainability.shap_explainer import explain_instance
from app.inference.crop import build_frame, predict_crop
from app.inference.yield_ import predict_yield
from app.models.fertilizer.rules import recommend
from app.services.registry import registry

router = APIRouter(dependencies=[Depends(require_service_token)])


def _model(task: str):
    m = registry.get(task)
    if m is None:
        raise HTTPException(503, f"No trained '{task}' model found. Run `python -m training.{task}.train` first.")
    return m


@router.post("/predict/crop")
def predict_crop_route(req: CropRequest):
    return predict_crop(req.model_dump(), _model("crop"))


@router.post("/predict/yield")
def predict_yield_route(req: YieldRequest):
    return predict_yield(req.model_dump(), _model("yield"))


@router.post("/predict/fertilizer")
def predict_fertilizer_route(req: FertilizerRequest):
    return recommend(req.model_dump())


@router.post("/explain/crop")
def explain_crop(req: CropRequest):
    m = _model("crop")
    return explain_instance(m.pipeline, build_frame(req.model_dump(), m), "crop")


@router.post("/explain/yield")
def explain_yield(req: YieldRequest):
    import pandas as pd

    m = _model("yield")
    payload = req.model_dump()
    X = pd.DataFrame([{c: payload.get(c) for c in m.metadata["features"]}], columns=m.metadata["features"])
    return explain_instance(m.pipeline, X, "yield")


@router.get("/models")
def models():
    out = registry.describe()
    for task in ("crop", "yield"):
        m = registry.get(task)
        if m:
            out[task]["globalImportance"] = m.metadata.get("global_importance", [])[:15]
    return out


@router.post("/models/reload")
def reload_models():
    registry.reload()
    return {"status": "reloaded"}
