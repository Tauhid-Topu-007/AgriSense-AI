"""Train the crop yield regressor with a TEMPORAL split.

Usage (from ml-service/):
  python -m training.yield.train --data data/raw/bangladesh_crop_yield/<file>.csv \
      --yield-unit "tons/hectare" --dataset-note "Bangladesh Crop Yield & Climate"

Notes
- target = yield column if present, else production / area (rows with area <= 0 are dropped).
- `production` is NEVER used as a feature (it is target-derived).
- `prev_year_yield` = previous available record's yield for the same crop+district (shifted, so no leakage).
"""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import ExtraTreesRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GroupKFold, cross_val_predict
from sklearn.pipeline import Pipeline

from app.explainability.shap_explainer import global_importance, is_tree_model
from training.common import (build_preprocessor, maybe_log_mlflow, optional_boosters, parse_overrides,
                             resolve_columns, save_artifacts)

ALIASES = {
    "crop": ["crop_name", "crop_type", "crops"],
    "district": ["district_name", "zila"], "division": ["division_name"], "season": [],
    "year": ["yr"],
    "area": ["cultivated_area", "area_ha", "harvested_area", "area_hectare"],
    "production": ["production_ton", "total_production"],
    "yield": ["yield_per_hectare", "yield_per_ha", "yield_ton_per_ha", "yield_tons_per_hectare"],
    "rainfall": ["rain", "precipitation", "annual_rainfall"],
    "temperature": ["avg_temperature", "mean_temperature", "temp", "average_temperature"],
    "humidity": ["relative_humidity", "avg_humidity"],
}
FEATURES = ["crop", "district", "division", "season", "year", "area", "rainfall", "temperature", "humidity", "prev_year_yield"]


def reg_metrics(y, p):
    y, p = np.asarray(y, float), np.asarray(p, float)
    wape = np.abs(y - p).sum() / max(np.abs(y).sum(), 1e-9)
    return {
        "mae": round(float(mean_absolute_error(y, p)), 4),
        "rmse": round(float(np.sqrt(mean_squared_error(y, p))), 4),
        "r2": round(float(r2_score(y, p)), 4),
        "wape": round(float(wape), 4),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--out", default="artifacts/yield")
    ap.add_argument("--col", action="append", default=[])
    ap.add_argument("--models", default="all", help="linear,rf,extra,xgboost,lightgbm,catboost")
    ap.add_argument("--version", default="yield-v1.0")
    ap.add_argument("--yield-unit", default="as in source data (verify)")
    ap.add_argument("--dataset-note", default="")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--mlflow", action="store_true")
    a = ap.parse_args()

    df = pd.read_csv(a.data)
    print("Loaded", df.shape)
    cols = resolve_columns(df, ALIASES, parse_overrides(a.col))
    for req in ("crop", "year"):
        if req not in cols:
            raise SystemExit(f"Required column '{req}' not found. Use --col {req}=<column>. Columns: {list(df.columns)}")
    d = pd.DataFrame({k: df[v] for k, v in cols.items()})
    d["year"] = pd.to_numeric(d["year"], errors="coerce")
    for c in ("area", "production", "yield", "rainfall", "temperature", "humidity"):
        if c in d:
            d[c] = pd.to_numeric(d[c], errors="coerce")

    if "yield" not in d:
        if not {"area", "production"} <= set(d.columns):
            raise SystemExit("Need a yield column, or both area and production to derive it.")
        d = d[d["area"] > 0].copy()
        d["yield"] = d["production"] / d["area"]
        print("Derived yield = production / area (verify units!)")
    d = d.dropna(subset=["year", "yield"])
    d = d[(d["yield"] >= 0)]
    if "area" in d:
        d = d[(d["area"].isna()) | (d["area"] > 0)]
    d = d.drop_duplicates()
    d["year"] = d["year"].astype(int)

    group_cols = [c for c in ("crop", "district") if c in d]
    d = d.sort_values(group_cols + ["year"])
    d["prev_year_yield"] = d.groupby(group_cols)["yield"].shift(1)

    features = [f for f in FEATURES if f in d.columns]
    print("Features:", features, "| rows:", len(d))

    years = sorted(d["year"].unique())
    if len(years) < 5:
        raise SystemExit("Need at least 5 distinct years for a temporal split.")
    n = len(years)
    tr_y, va_y = years[: int(n * 0.70)], years[int(n * 0.70): int(n * 0.85)]
    te_y = years[int(n * 0.85):]
    tr, va, te = d[d.year.isin(tr_y)], d[d.year.isin(va_y)], d[d.year.isin(te_y)]
    print(f"Temporal split years: train {tr_y[0]}-{tr_y[-1]}, val {va_y[0]}-{va_y[-1]}, test {te_y[0]}-{te_y[-1]}")

    cands = {
        "linear": LinearRegression(),
        "rf": RandomForestRegressor(n_estimators=300, random_state=a.seed, n_jobs=-1, min_samples_leaf=2),
        "extra": ExtraTreesRegressor(n_estimators=300, random_state=a.seed, n_jobs=-1, min_samples_leaf=2),
        **optional_boosters("reg", a.seed),
    }
    if a.models != "all":
        wanted = [m.strip() for m in a.models.split(",")]
        cands = {k: v for k, v in cands.items() if k in wanted}

    def make(est):
        return Pipeline([("preprocess", build_preprocessor(tr, features)), ("model", est)])

    val_scores, val_pred = {}, {}
    for name, est in cands.items():
        p = make(est).fit(tr[features], tr["yield"])
        val_pred[name] = p.predict(va[features])
        val_scores[name] = reg_metrics(va["yield"], val_pred[name])
        print(f"{name:10s} val RMSE={val_scores[name]['rmse']}  R2={val_scores[name]['r2']}")
    best = min(val_scores, key=lambda k: val_scores[k]["rmse"])
    print("Selected:", best)

    resid = va["yield"].to_numpy() - val_pred[best]
    q = {"q05": float(np.quantile(resid, 0.05)), "q95": float(np.quantile(resid, 0.95))}
    covered = float(np.mean((resid >= q["q05"]) & (resid <= q["q95"])))

    trva = pd.concat([tr, va])
    final = make(cands[best]).fit(trva[features], trva["yield"])
    test_m = reg_metrics(te["yield"], final.predict(te[features]))
    print("Test metrics:", test_m)

    extra_report = {}
    if "district" in d and d["district"].nunique() >= 5:
        pred = cross_val_predict(make(cands[best]), d[features], d["yield"],
                                 groups=d["district"], cv=GroupKFold(n_splits=5))
        extra_report["district_group_cv"] = reg_metrics(d["yield"], pred)
        print("District-grouped CV:", extra_report["district_group_cv"])

    explainable = is_tree_model(final.named_steps["model"])
    meta = {
        "task": "yield", "model_version": a.version, "algorithm": best, "features": features,
        "yield_unit": a.yield_unit, "validation_metrics": val_scores, "test_metrics": test_m,
        "residual_quantiles": q, "interval_validation_coverage": round(covered, 3),
        "explainable": explainable,
        "global_importance": global_importance(final, te[features]) if explainable else [],
        "split": {"type": "temporal", "train_years": [tr_y[0], tr_y[-1]], "val_years": [va_y[0], va_y[-1]],
                  "test_years": [te_y[0], te_y[-1]]},
        "leakage_notes": "production excluded from features; prev_year_yield is shifted within crop+district.",
        "extra_reports": extra_report, "dataset_note": a.dataset_note, "dataset_path": a.data, "seed": a.seed,
    }
    out = Path(a.out)
    save_artifacts(out, "yield_model.joblib", final, meta)
    maybe_log_mlflow(a.mlflow, "agrisense-yield", {"algorithm": best, "dataset": a.data}, test_m, out)


if __name__ == "__main__":
    main()
