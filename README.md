# AgriSense AI

![Alt text describing the image](images/img1.png)

Agriculture decision-support platform: crop recommendation, yield prediction and fertilizer guidance, with SHAP explanations.
Stack: React + Vite + Tailwind, Node.js/Express + MongoDB, Python FastAPI ML service.

## What works in this ZIP

| Part | Status |
|---|---|
| Backend (auth with refresh rotation, farms, soil, predictions, batch CSV, analytics) | Implemented, 4 smoke tests pass |
| ML service (crop and yield inference, SHAP, fertilizer rule engine, service-token auth) | Implemented, 5 tests pass |
| Training scripts (crop: stratified split; yield: temporal split, no target leakage) | Implemented, verified on synthetic data only |
| Frontend (all dashboard pages) | Implemented, production build passes |
| **Trained models** | **Not included.** You must download a dataset and train (see below) |
| Fertilizer ML model | Not implemented by design. Rules in `ml-service/data/rules/fertilizer_rules.json` are UNVERIFIED placeholders |
| Leaflet maps, shadcn/ui, weather integration, MLflow dashboards, Pandera, E2E tests | Not included yet (MLflow logging is available via `--mlflow`) |

No real metrics are reported anywhere in this repo. Train on your data and read `artifacts/*/metadata.json`.

## Run it (three terminals)

Prerequisites: Node 22+, Python 3.11+, MongoDB (local or Atlas).

```bash
# 1. ML service
cd ml-service
python -m venv venv && source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # set SERVICE_API_KEY
uvicorn app.main:app --reload --port 8000

# 2. Backend
cd backend
npm install
cp .env.example .env     # set JWT secrets, MONGODB_URI, ML_SERVICE_TOKEN (= SERVICE_API_KEY above)
npm run dev

# 3. Frontend
cd frontend
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

Or with Docker: `cp .env.example .env`, fill the three secrets, then `docker compose up --build`
(the frontend still runs with `npm run dev`).

## Train the models

Until you train, crop/yield endpoints return 503 "No trained model"; fertilizer guidance works immediately.

```bash
cd ml-service
# Crop (example: Kaggle benchmark, NOT Bangladesh-specific)
python -m training.crop.train --data data/external/crop_recommendation/Crop_recommendation.csv \
    --dataset-note "Kaggle Crop Recommendation (benchmark)"

# Yield (Bangladesh Crop Yield & Climate)
python -m training.yield.train --data data/raw/bangladesh_crop_yield/<file>.csv \
    --yield-unit "tons/hectare" --dataset-note "Bangladesh Crop Yield & Climate"
```

Column names are auto-detected; if not, pass `--col label=<column>` / `--col yield=<column>` etc.
After training, restart the ML service (or `POST /internal/v1/models/reload`).

Just want to see the pipeline run? Generate **synthetic** data (never use for real advice):

```bash
python scripts/make_synthetic_data.py ml-service/data/interim/synthetic
```

Dataset sources and rules: see the dataset section of your original README and `docs/ML_METHODOLOGY.md`.
Download them manually into `ml-service/data/raw/...` and `data/external/...`; check each licence first.

## Tests

```bash
cd ml-service && pytest -q
cd backend && npm test
```

## Make an admin

Registration only creates `farmer` or `researcher` accounts. Promote one in MongoDB:
`db.users.updateOne({email: "you@example.com"}, {$set: {role: "admin"}})`

## Safety notes

- Internal ML endpoints require the `X-Service-Token` header; do not expose port 8000 publicly.
- joblib files execute code when loaded: only load artifacts you trained or trust.
- Predictions are decision support. Confirm fertilizer decisions with local agricultural advice.
