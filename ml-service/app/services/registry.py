"""Loads trained artifacts from MODEL_DIR/<task>/ once and caches them.

SECURITY: joblib/pickle executes code on load. Only load artifacts you trained
yourself or fetched from trusted, access-controlled storage.
"""
import json
import threading
from dataclasses import dataclass
from typing import Any, Dict, Optional

import joblib

from app.core.config import settings

TASKS = {"crop": "crop_model.joblib", "yield": "yield_model.joblib"}


@dataclass
class LoadedModel:
    pipeline: Any
    metadata: Dict[str, Any]


class ModelRegistry:
    def __init__(self) -> None:
        self._models: Dict[str, LoadedModel] = {}
        self._lock = threading.Lock()

    def get(self, task: str) -> Optional[LoadedModel]:
        with self._lock:
            if task in self._models:
                return self._models[task]
            folder = settings.model_dir / task
            model_path = folder / TASKS[task]
            meta_path = folder / "metadata.json"
            if not model_path.exists() or not meta_path.exists():
                return None
            loaded = LoadedModel(joblib.load(model_path), json.loads(meta_path.read_text()))
            self._models[task] = loaded
            return loaded

    def reload(self) -> None:
        with self._lock:
            self._models.clear()

    def describe(self) -> Dict[str, Any]:
        out: Dict[str, Any] = {}
        for task in TASKS:
            meta_path = settings.model_dir / task / "metadata.json"
            if meta_path.exists():
                meta = json.loads(meta_path.read_text())
                out[task] = {
                    "available": True,
                    "modelVersion": meta.get("model_version"),
                    "algorithm": meta.get("algorithm"),
                    "trainedAt": meta.get("trained_at"),
                    "metrics": meta.get("test_metrics"),
                    "datasetNote": meta.get("dataset_note"),
                }
            else:
                out[task] = {"available": False}
        out["fertilizer"] = {"available": settings.rules_path.exists(), "engine": "agronomic-rules"}
        return out


registry = ModelRegistry()
