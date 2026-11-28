from fastapi import APIRouter

from app.services.registry import registry

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/ready")
def ready():
    models = registry.describe()
    return {"status": "ready", "models": {k: v.get("available", False) for k, v in models.items()}}
