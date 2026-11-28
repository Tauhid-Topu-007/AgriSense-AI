"""Train the crop recommendation classifier.

Usage (from ml-service/):
  python -m training.crop.train --data data/external/crop_recommendation/Crop_recommendation.csv \
      --dataset-note "Kaggle Crop Recommendation (non-Bangladesh benchmark)"

Column names are auto-detected; override with --col N=Nitrogen --col label=crop_name.
"""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import ExtraTreesClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, log_loss, precision_score,
                             recall_score, top_k_accuracy_score)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeClassifier

from app.explainability.shap_explainer import global_importance, is_tree_model
from app.preprocessing.wrappers import LabelEncodedClassifier
from training.common import (build_preprocessor, maybe_log_mlflow, optional_boosters, parse_overrides,
                             resolve_columns, save_artifacts)

ALIASES = {
    "N": ["nitrogen"], "P": ["phosphorus", "phosphorous"], "K": ["potassium"],
    "ph": ["soil_ph"], "temperature": ["temp", "temperature_c"], "humidity": ["relative_humidity"],
    "rainfall": ["rain", "precipitation"], "moisture": ["soil_moisture"],
    "district": [], "season": [],
}
TARGETS = ["label", "crop", "crop_name", "target"]


def metrics(pipe, X, y):
    proba = pipe.predict_proba(X)
    pred = pipe.predict(X)
    classes = list(pipe.classes_)
    m = {
        "accuracy": accuracy_score(y, pred),
        "precision_macro": precision_score(y, pred, average="macro", zero_division=0),
        "recall_macro": recall_score(y, pred, average="macro", zero_division=0),
        "f1_macro": f1_score(y, pred, average="macro", zero_division=0),
        "f1_weighted": f1_score(y, pred, average="weighted", zero_division=0),
        "log_loss": log_loss(y, proba, labels=classes),
    }
    if len(classes) >= 3:
        m["top3_accuracy"] = top_k_accuracy_score(y, proba, k=3, labels=classes)
    return {k: round(float(v), 4) for k, v in m.items()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--out", default="artifacts/crop")
    ap.add_argument("--col", action="append", default=[], help="canonical=column override, e.g. label=crop_name")
    ap.add_argument("--models", default="all", help="comma list: logreg,tree,rf,extra,xgboost,lightgbm,catboost")
    ap.add_argument("--version", default="crop-v1.0")
    ap.add_argument("--dataset-note", default="")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--mlflow", action="store_true")
    a = ap.parse_args()

    df = pd.read_csv(a.data)
    print("Loaded", df.shape)
    ov = parse_overrides(a.col)
    cols = resolve_columns(df, {**ALIASES, "label": TARGETS}, ov)
    if "label" not in cols:
        raise SystemExit(f"Target column not found. Use --col label=<column>. Columns: {list(df.columns)}")
    features = [c for c in ALIASES if c in cols]
    if len(features) < 3:
        raise SystemExit(f"Too few recognised feature columns ({features}). Use --col overrides.")
    data = df[[cols[c] for c in features] + [cols["label"]]].copy()
    data.columns = features + ["label"]
    n0 = len(data)
    data = data.drop_duplicates().dropna(subset=["label"])
    print(f"Dropped {n0 - len(data)} duplicate/unlabelled rows. Features: {features}")

    counts = data["label"].value_counts()
    small = counts[counts < 5].index
    if len(small):
        print(f"WARNING: dropping classes with <5 samples (cannot stratify): {list(small)}")
        data = data[~data["label"].isin(small)]
    print("Class distribution (min/median/max):", counts.min(), int(counts.median()), counts.max())

    X, y = data[features], data["label"].astype(str)
    X_tr, X_tmp, y_tr, y_tmp = train_test_split(X, y, test_size=0.30, stratify=y, random_state=a.seed)
    X_va, X_te, y_va, y_te = train_test_split(X_tmp, y_tmp, test_size=0.50, stratify=y_tmp, random_state=a.seed)
    print(f"Split train/val/test = {len(X_tr)}/{len(X_va)}/{len(X_te)}")

    cands = {
        "logreg": LogisticRegression(max_iter=2000),
        "tree": DecisionTreeClassifier(random_state=a.seed),
        "rf": RandomForestClassifier(n_estimators=300, random_state=a.seed, n_jobs=-1),
        "extra": ExtraTreesClassifier(n_estimators=300, random_state=a.seed, n_jobs=-1),
        **optional_boosters("clf", a.seed),
    }
    if a.models != "all":
        wanted = [m.strip() for m in a.models.split(",")]
        cands = {k: v for k, v in cands.items() if k in wanted}

    def make(est):
        return Pipeline([("preprocess", build_preprocessor(X_tr, features)), ("model", LabelEncodedClassifier(est))])

    val_scores = {}
    for name, est in cands.items():
        p = make(est).fit(X_tr, y_tr)
        val_scores[name] = metrics(p, X_va, y_va)
        print(f"{name:10s} val macro-F1={val_scores[name]['f1_macro']}")
    best = max(val_scores, key=lambda k: val_scores[k]["f1_macro"])
    print("Selected:", best)

    final = make(cands[best]).fit(pd.concat([X_tr, X_va]), pd.concat([y_tr, y_va]))
    test_m = metrics(final, X_te, y_te)
    print("Test metrics:", test_m)
    cm = confusion_matrix(y_te, final.predict(X_te), labels=list(final.classes_))

    explainable = is_tree_model(final.named_steps["model"])
    gi = global_importance(final, X_te) if explainable else []
    meta = {
        "task": "crop", "model_version": a.version, "algorithm": best, "features": features,
        "classes": list(final.classes_), "validation_metrics": val_scores, "test_metrics": test_m,
        "explainable": explainable, "global_importance": gi, "dataset_note": a.dataset_note,
        "dataset_path": a.data, "n_rows": int(len(data)), "seed": a.seed,
        "split": "stratified 70/15/15; model selected on validation, refit on train+val, scored once on test",
        "calibration": "not applied",
    }
    out = Path(a.out)
    save_artifacts(out, "crop_model.joblib", final, meta,
                   {"confusion_matrix.json": {"labels": list(final.classes_), "matrix": cm.tolist()}})
    maybe_log_mlflow(a.mlflow, "agrisense-crop", {"algorithm": best, "dataset": a.data}, test_m, out)


if __name__ == "__main__":
    main()
