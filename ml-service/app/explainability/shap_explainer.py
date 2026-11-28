"""SHAP helpers. SHAP explains model behaviour, not causal agronomy.

Multiclass SHAP output shape differs across shap versions and model types
(list of arrays, (n, f, c) or (n, c, f)); `shap_values_full` normalises to (n, f, c).
"""
from typing import Any, Dict, List

import numpy as np
import pandas as pd
import shap

from app.preprocessing.wrappers import LabelEncodedClassifier

_TREE_NAMES = (
    "DecisionTree", "RandomForest", "ExtraTrees", "XGB", "LGBM", "CatBoost", "GradientBoosting",
)
_cache: Dict[int, Any] = {}


def unwrap(estimator):
    # Only our label-encoding wrapper is unwrapped (sklearn ensembles also expose `estimator_`).
    return estimator.estimator_ if isinstance(estimator, LabelEncodedClassifier) else estimator


def is_tree_model(estimator) -> bool:
    name = type(unwrap(estimator)).__name__
    return any(t in name for t in _TREE_NAMES)


def transform(pipeline, X: pd.DataFrame):
    Xt = pipeline.named_steps["preprocess"].transform(X)
    if hasattr(Xt, "toarray"):
        Xt = Xt.toarray()
    names = [n.split("__", 1)[-1] for n in pipeline.named_steps["preprocess"].get_feature_names_out()]
    return np.asarray(Xt, dtype=float), names


def shap_values_full(est, Xt: np.ndarray, n_classes: int = 1):
    """Return (values[n, f, c], base_values[c])."""
    key = id(est)
    if key not in _cache:
        _cache[key] = shap.TreeExplainer(unwrap(est))
    explainer = _cache[key]
    sv = explainer.shap_values(Xt)
    n, f = Xt.shape
    if isinstance(sv, list):
        arr = np.stack(sv, axis=-1)
    else:
        arr = np.asarray(sv)
        if arr.ndim == 2:
            arr = arr[..., None]
        elif arr.ndim == 3 and arr.shape[1] != f and arr.shape[2] == f:
            arr = np.transpose(arr, (0, 2, 1))
    base = np.atleast_1d(np.asarray(explainer.expected_value, dtype=float)).ravel()
    return arr, base


def global_importance(pipeline, X: pd.DataFrame, max_rows: int = 500) -> List[Dict[str, float]]:
    est = pipeline.named_steps["model"]
    if not is_tree_model(est):
        return []
    X = X.sample(min(len(X), max_rows), random_state=0)
    Xt, names = transform(pipeline, X)
    arr, _ = shap_values_full(est, Xt)
    imp = np.abs(arr).mean(axis=(0, 2))
    order = np.argsort(imp)[::-1]
    return [{"feature": names[i], "meanAbsShap": float(imp[i])} for i in order]


def explain_instance(pipeline, X: pd.DataFrame, task: str, top_n: int = 8) -> Dict[str, Any]:
    est = pipeline.named_steps["model"]
    if not is_tree_model(est):
        return {"available": False, "reason": "Selected model is not tree-based; SHAP TreeExplainer unsupported."}
    Xt, names = transform(pipeline, X)
    arr, base = shap_values_full(est, Xt)
    if task == "crop":
        proba = pipeline.predict_proba(X)[0]
        idx = int(np.argmax(proba))
        target = str(pipeline.classes_[idx])
    else:
        idx, target = 0, None
    vals = arr[0, :, min(idx, arr.shape[2] - 1)]
    base_value = float(base[min(idx, len(base) - 1)])
    raw = X.iloc[0].to_dict()
    feats = []
    for name, v, xv in zip(names, vals, Xt[0]):
        feats.append({
            "feature": name,
            "inputValue": raw.get(name, float(xv)),
            "shap": float(v),
            "direction": "increases" if v > 0 else "decreases",
        })
    feats.sort(key=lambda d: abs(d["shap"]), reverse=True)
    return {
        "available": True,
        "method": "SHAP TreeExplainer",
        "explainedClass": target,
        "baseValue": base_value,
        "topFeatures": feats[:top_n],
        "shapValues": feats,
        "caveat": "SHAP describes how the model used its inputs; it does not establish agronomic causation.",
    }
