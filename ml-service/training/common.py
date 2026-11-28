"""Shared helpers for training scripts. Run from the ml-service directory."""
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", str(name).strip().lower()).strip("_")


def resolve_columns(df: pd.DataFrame, aliases: Dict[str, List[str]], overrides: Optional[Dict[str, str]] = None) -> Dict[str, str]:
    """Map canonical names -> actual dataframe columns using aliases (case/punctuation-insensitive)."""
    lookup = {norm(c): c for c in df.columns}
    found: Dict[str, str] = {}
    for canon, options in aliases.items():
        if overrides and canon in overrides:
            if overrides[canon] not in df.columns:
                raise SystemExit(f"--col {canon}={overrides[canon]}: column not found. Columns: {list(df.columns)}")
            found[canon] = overrides[canon]
            continue
        for opt in [canon] + options:
            if norm(opt) in lookup:
                found[canon] = lookup[norm(opt)]
                break
    return found


def parse_overrides(pairs: List[str]) -> Dict[str, str]:
    out = {}
    for p in pairs or []:
        k, _, v = p.partition("=")
        out[k.strip()] = v.strip()
    return out


def build_preprocessor(df: pd.DataFrame, features: List[str]) -> ColumnTransformer:
    """Fitted only inside the Pipeline on training data -> no leakage."""
    num = [c for c in features if pd.api.types.is_numeric_dtype(df[c]) and not pd.api.types.is_bool_dtype(df[c])]
    cat = [c for c in features if c not in num]
    return ColumnTransformer(
        [
            ("num", Pipeline([("impute", SimpleImputer(strategy="median")), ("scale", StandardScaler())]), num),
            ("cat", Pipeline([("impute", SimpleImputer(strategy="most_frequent")),
                              ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False))]), cat),
        ],
        verbose_feature_names_out=True,
    )


def optional_boosters(kind: str, seed: int) -> Dict[str, object]:
    """Return boosters that are installed; silently skip those that are not."""
    out: Dict[str, object] = {}
    try:
        from xgboost import XGBClassifier, XGBRegressor
        out["xgboost"] = (XGBClassifier(n_estimators=200, max_depth=5, learning_rate=0.1, random_state=seed, n_jobs=-1,
                                        eval_metric="mlogloss") if kind == "clf"
                          else XGBRegressor(n_estimators=300, max_depth=5, learning_rate=0.08, random_state=seed, n_jobs=-1))
    except Exception:
        pass
    try:
        from lightgbm import LGBMClassifier, LGBMRegressor
        out["lightgbm"] = (LGBMClassifier(n_estimators=200, learning_rate=0.1, random_state=seed, verbose=-1) if kind == "clf"
                           else LGBMRegressor(n_estimators=300, learning_rate=0.08, random_state=seed, verbose=-1))
    except Exception:
        pass
    try:
        from catboost import CatBoostClassifier, CatBoostRegressor
        out["catboost"] = (CatBoostClassifier(iterations=200, random_seed=seed, verbose=0, allow_writing_files=False) if kind == "clf"
                           else CatBoostRegressor(iterations=300, random_seed=seed, verbose=0, allow_writing_files=False))
    except Exception:
        pass
    return out


def save_artifacts(out_dir: Path, model_file: str, pipeline, metadata: dict, extra: Optional[Dict[str, object]] = None) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, out_dir / model_file)
    metadata["trained_at"] = datetime.now(timezone.utc).isoformat()
    (out_dir / "metadata.json").write_text(json.dumps(metadata, indent=2, default=str))
    for name, obj in (extra or {}).items():
        (out_dir / name).write_text(json.dumps(obj, indent=2, default=str))
    print(f"Saved artifacts to {out_dir}")


def maybe_log_mlflow(enabled: bool, experiment: str, params: dict, metrics: dict, out_dir: Path) -> None:
    if not enabled:
        return
    try:
        import mlflow
    except ImportError:
        print("mlflow not installed; skipping tracking")
        return
    mlflow.set_experiment(experiment)
    with mlflow.start_run():
        mlflow.log_params({k: str(v) for k, v in params.items()})
        mlflow.log_metrics({k: float(v) for k, v in metrics.items() if isinstance(v, (int, float))})
        mlflow.log_artifacts(str(out_dir))
