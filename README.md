# AgriSense AI 🌱

![AgriSense AI](images/img1.png)

**AgriSense AI** is an agriculture decision-support platform designed to help farmers and agricultural researchers explore crop suitability, estimate crop yield, and review fertilizer guidance with explainable machine-learning outputs.

It combines a React dashboard, an Express API, and a Python/FastAPI machine-learning service.

<p align="center">
  <a href="https://agri-sense-ai-neon.vercel.app/">Live Demo</a> ·
  <a href="https://github.com/Tauhid-Topu-007/AgriSense-AI">Repository</a>
</p>

> **Important:** This repository contains the application and model-training pipelines, but trained crop/yield model artifacts are not bundled. Crop and yield prediction endpoints remain unavailable until you train and place compatible model artifacts. Fertilizer guidance currently uses unverified placeholder rules and must not be treated as an agronomic prescription.

---

## Table of contents

- [Project overview](#project-overview)
- [Features](#features)
- [System architecture](#system-architecture)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Training the machine-learning models](#training-the-machine-learning-models)
- [Datasets and data preparation](#datasets-and-data-preparation)
- [ML methodology](#ml-methodology)
- [API and service notes](#api-and-service-notes)
- [Testing](#testing)
- [Docker](#docker)
- [Security and responsible use](#security-and-responsible-use)
- [Current limitations](#current-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Project overview

Agricultural decisions depend on soil properties, weather, crop history, and local conditions. AgriSense AI provides a single application through which users can manage farm information and request data-driven insights.

The platform is organized into three independently runnable services:

1. **Frontend:** dashboard and user-facing workflows.
2. **Backend:** authentication, farm and soil records, prediction orchestration, batch CSV handling, and analytics.
3. **ML service:** model inference, explainability, and rule-based fertilizer guidance.

The project is intended as a technical decision-support prototype. Its predictions should be validated with local field data and domain experts before any real-world deployment.

## Features

| Feature | Description | Current status |
|---|---|---|
| User authentication | Registration, login, refresh-token rotation, and role-aware access | Implemented |
| Farm management | Store and manage farm records | Implemented |
| Soil information | Store soil-related input data | Implemented |
| Crop recommendation | Predict suitable crop classes from input features | Pipeline implemented; requires trained model |
| Yield prediction | Estimate yield from supported crop, location, and historical features | Pipeline implemented; requires trained model |
| Explainable AI | SHAP-based feature contribution explanations | Implemented in ML service; depends on compatible model |
| Fertilizer guidance | Rule-based guidance using configured thresholds | Implemented with unverified placeholder rules |
| Batch prediction | CSV-oriented prediction workflow | Implemented in backend |
| Analytics dashboard | Visual summaries and prediction-related analytics | Implemented |
| Model training | Reproducible crop and yield training scripts | Implemented; validate on real data |
| Model monitoring | MLflow logging option | Available in training workflow |

## System architecture

```mermaid
flowchart LR
    U[Farmer / Researcher] --> FE[React + Vite Frontend]
    FE -->|HTTP / JSON| API[Node.js + Express API]
    API --> DB[(MongoDB)]
    API -->|Internal authenticated requests| ML[Python FastAPI ML Service]
    ML --> CROP[Crop Recommendation Model]
    ML --> YIELD[Yield Prediction Model]
    ML --> SHAP[SHAP Explanations]
    ML --> FERT[Fertilizer Rule Engine]
    CROP --> ART[(Model Artifacts)]
    YIELD --> ART
```

### Request flow

1. A user enters farm, soil, or prediction inputs in the frontend.
2. The frontend sends authenticated requests to the Express backend.
3. The backend validates requests and reads/writes application data in MongoDB.
4. For ML operations, the backend calls the private FastAPI service using a service token.
5. The ML service loads trained artifacts, performs inference, and returns prediction results and supported explanations.
6. The backend returns the result to the frontend for display.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router, Zustand, Axios |
| Styling | Tailwind CSS |
| Visualization | Recharts |
| Backend | Node.js 22+, Express 4 |
| Database | MongoDB 7, Mongoose |
| Authentication and validation | JSON Web Tokens, bcryptjs, Zod |
| ML API | Python, FastAPI, Uvicorn, Pydantic |
| Data science | NumPy, Pandas, SciPy, scikit-learn |
| ML libraries | XGBoost, LightGBM, CatBoost |
| Explainability | SHAP |
| Experiment tracking | MLflow (optional) |
| Testing | Jest, Supertest, Pytest, Vitest |
| Deployment support | Docker Compose |

## Repository structure

```text
AgriSense-AI/
├── backend/
│   ├── src/
│   ├── tests/
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
├── ml-service/
│   ├── app/
│   ├── data/
│   │   ├── raw/
│   │   ├── interim/
│   │   └── rules/
│   ├── training/
│   ├── artifacts/
│   └── requirements.txt
├── docs/
│   └── ML_METHODOLOGY.md
├── scripts/
├── docker-compose.yml
└── README.md
```

*Some generated data, trained model artifacts, and local environment files are intentionally excluded from version control.*

## Requirements

Install the following before running the project:

- Node.js **22 or later** and npm.
- Python **3.11 or later**.
- MongoDB 7 locally, or a MongoDB connection URI.
- Git.
- A virtual environment for the Python service.

Check your installations:

```bash
node --version
npm --version
python --version
git --version
```

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/Tauhid-Topu-007/AgriSense-AI.git
cd AgriSense-AI
```

### 2. Configure environment variables

Create the root environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Generate strong, unique secrets and set the values in `.env`:

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Signs access tokens |
| `JWT_REFRESH_SECRET` | Signs refresh tokens |
| `ML_SERVICE_TOKEN` | Shared secret for backend-to-ML-service requests |

Example secret generation with OpenSSL:

```bash
openssl rand -hex 32
```

Do not commit real secrets or production environment files.

### 3. Start the MongoDB database

Start your local MongoDB service, or configure a reachable MongoDB URI in the backend environment.

### 4. Run the ML service

Open a terminal:

```bash
cd ml-service
python -m venv .venv
```

Activate the environment.

**Windows PowerShell**
```powershell
.venv\Scripts\Activate.ps1
```

**Linux / macOS**
```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

Configure the ML service environment using its provided example file, if present. Set `SERVICE_API_KEY` to the same value as the root `ML_SERVICE_TOKEN`. Then start the service from the `ml-service` directory:

```bash
uvicorn app.main:app --reload --port 8000
```

The ML service listens on port `8000`. Keep it private; do not expose it directly to the public internet.

### 5. Run the backend

Open another terminal:

```bash
cd backend
npm install
```

Create the backend environment file from `backend/.env.example` and configure the values required by the backend, including:

- `PORT=5000`
- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `ML_SERVICE_URL=http://localhost:8000`
- `ML_SERVICE_TOKEN` (must match the ML service key)
- `CLIENT_URL=http://localhost:5173`

Start the development server:

```bash
npm run dev
```

### 6. Run the frontend

Open a third terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env` from `frontend/.env.example` and configure the frontend API base URL according to the variable name used by the Vite application. Then run:

```bash
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

> **Configuration note:** Environment variable names can differ between local development and Docker. Check each service's `.env.example` and configuration module before deploying. Never put backend secrets in Vite variables, because frontend environment values are exposed to the browser.

## Training the machine-learning models

The repository does not ship trained crop or yield models. Train them using appropriate, licensed datasets before using those prediction features.

### Crop recommendation

From the `ml-service` directory, run the crop training module:

```bash
python -m training.crop.train --data data/external/crop_recommendation/Crop_recommendation.csv --dataset-note "Crop recommendation benchmark"
```

The example dataset is a benchmark and is **not representative of every region in Bangladesh**. Confirm the exact input columns, units, label definitions, and supported crop classes before training.

### Yield prediction

Place the selected yield dataset in the expected raw-data directory and run:

```bash
python -m training.yield.train --data data/raw/bangladesh_crop_yield/<your-file>.csv --yield-unit "tons/hectare" --dataset-note "Bangladesh crop yield dataset"
```

Replace the placeholder path and unit with the actual file and unit used by your dataset. Do not assume that different datasets use the same yield units.

### Column mapping

The training scripts attempt to detect common column names. If automatic detection does not match your dataset, use the relevant `--col` mappings supported by the training script. Check each command's help before running:

```bash
python -m training.crop.train --help
python -m training.yield.train --help
```

After successful training, inspect the generated artifacts and metadata. Ensure the artifact names and paths match the ML service configuration, then restart the service or use the model-reload endpoint if enabled.

### Synthetic data

A synthetic-data utility is available for testing the training pipeline:

```bash
python scripts/make_synthetic_data.py ml-service/data/interim/synthetic
```

Synthetic data is only for software and pipeline checks. **Never publish synthetic-data metrics as evidence of real-world model performance or use synthetic-trained models for agricultural decisions.**

## Datasets and data preparation

Potential starting points include:

- **Crop Recommendation dataset (Kaggle):** a commonly used benchmark for experimenting with crop classification. It should not be presented as Bangladesh-specific field evidence.
- **Bangladesh crop-yield and climate datasets:** potentially useful for regional yield experiments. Verify provenance, coverage, crop definitions, time period, missingness, and units before use.
- **Bangladesh soil and crop datasets:** use only after confirming collection methodology, geographic coverage, licensing, and feature definitions.

Before training:

1. Read the dataset licence and usage conditions.
2. Preserve the original downloaded files and record their source and version.
3. Inspect missing values, duplicates, outliers, label distributions, and unit conventions.
4. Normalize feature names and units without changing the meaning of the measurements.
5. Keep a dataset card or notes describing geography, collection period, and limitations.
6. Split data before fitting preprocessing transformations.
7. Avoid combining datasets until feature semantics and units have been harmonized.

Do not blindly merge SPAS-Dataset-BD, CropRec-BD, and generic Kaggle crop datasets. Their features, measurement protocols, and target labels may not be equivalent. Train and evaluate them separately before considering a harmonized dataset.

## ML methodology

The detailed methodology is documented in [docs/ML_METHODOLOGY.md](docs/ML_METHODOLOGY.md). The current approach is summarized below.

### Crop recommendation

- Stratified train/validation/test split: 70% / 15% / 15%.
- Preprocessing is fitted inside the model pipeline to avoid leakage.
- Candidate models are compared using validation macro-F1.
- The selected model is refitted on train plus validation data.
- The test set is evaluated once after model selection.
- Reported evaluation fields include accuracy, macro-F1, weighted-F1, top-3 accuracy, log loss, and confusion matrix.
- Probability calibration is not currently implemented.

### Yield prediction

- Uses a temporal split by year to better reflect future prediction.
- The `production` field is excluded from model features to avoid target leakage.
- `prev_year_yield` is shifted within crop and district groups.
- Prediction intervals use the 5th and 95th percentiles of validation residuals.
- District-grouped cross-validation is used as a generalization check.

### Fertilizer guidance

Fertilizer guidance currently comes from a rule engine. The configured thresholds are unverified placeholders; they are not a validated fertilizer recommendation model. Do not interpret the output as a dosage prescription.

### Reporting results

Report metrics only from evaluation on real, appropriately separated data. Include dataset provenance, split strategy, feature definitions, class balance, per-class performance, and limitations. Do not claim a model is accurate or production-ready without reproducible evidence.

## API and service notes

The platform exposes a frontend-facing Express API and an internal FastAPI ML service.

- The backend is responsible for user-facing authentication and application workflows.
- The ML service is intended for internal backend-to-service communication.
- Internal ML requests use the `X-Service-Token` authentication header.
- The ML service is configured on port `8000`; the backend defaults to port `5000`.
- Crop and yield inference require compatible trained artifacts. Until they are available, relevant prediction endpoints may return HTTP `503`.
- Refer to the route definitions and API schemas in the source code for the exact endpoint paths, request payloads, and response fields.

## Testing

Run tests for each service independently.

### Backend

```bash
cd backend
npm install
npm test
```

### ML service

```bash
cd ml-service
# Activate the virtual environment first
pytest -q
```

### Frontend

```bash
cd frontend
npm install
npm test
npm run build
```

A passing test suite verifies the tested software behavior; it does not establish that trained models are accurate or suitable for field use.

## Docker

The repository includes a Docker Compose configuration for MongoDB, the ML service, and the backend.

1. Configure the root `.env` file with strong values for `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `ML_SERVICE_TOKEN`.
2. Ensure model artifacts are available in the configured artifact directory if inference is required.
3. Build and start the services:

```bash
docker compose up --build
```

4. Stop the services:

```bash
docker compose down
```

5. To remove the MongoDB volume as well (this permanently deletes its stored data):

```bash
docker compose down -v
```

The current Compose file starts MongoDB, the internal ML service, and the backend. The frontend is run separately with Vite unless you add a dedicated frontend deployment service. The ML service is exposed internally to the Compose network and is not published as a host port by default.

## Security and responsible use

- Keep `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `ML_SERVICE_TOKEN` private and use different high-entropy secrets in production.
- Do not expose the internal ML service port publicly.
- Use HTTPS in deployed environments and configure CORS for trusted origins only.
- Validate and limit uploaded CSV file size, row count, and accepted columns.
- Treat uploaded datasets and model artifacts as untrusted inputs.
- Only load model artifacts from trusted sources; joblib/pickle-based artifacts can execute code when loaded.
- Apply authentication, authorization, rate limits, logging, and backups appropriate to the deployment.
- Treat model outputs as decision support, not a replacement for local agricultural expertise, soil testing, or official agronomic recommendations.

## Current limitations

- Pretrained crop and yield model artifacts are not included.
- Training pipelines have been checked with synthetic data; this does not establish real-world model quality.
- Fertilizer rules are placeholders and have not been agronomically validated.
- Crop recommendation benchmark data may not generalize to Bangladesh or a particular district.
- Yield estimates depend on the quality, temporal coverage, and consistency of the supplied dataset.
- Probability calibration and broader external validation remain future work.
- Weather integration, map features, end-to-end tests, and additional monitoring capabilities may require further implementation.

## Roadmap

- [ ] Validate crop recommendation using representative Bangladesh field datasets.
- [ ] Validate yield prediction with temporal and geographic holdout experiments.
- [ ] Add model cards and dataset documentation for every trained model.
- [ ] Add probability calibration and uncertainty evaluation where appropriate.
- [ ] Replace placeholder fertilizer rules with expert-reviewed, location-aware guidance.
- [ ] Add end-to-end tests across frontend, backend, database, and ML service.
- [ ] Add production monitoring for data drift, model performance, and service health.
- [ ] Improve deployment automation and operational documentation.

## Contributing

Contributions, bug reports, and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`.
3. Make focused changes and add or update tests.
4. Run the relevant test suites and frontend production build.
5. Commit your changes: `git commit -m "feat: describe your change"`.
6. Push your branch and open a pull request.

For ML contributions, include dataset provenance, preprocessing details, split strategy, evaluation metrics, and limitations. Never include private datasets, credentials, or large generated artifacts unless the repository explicitly intends to host them.

## License

No explicit license terms are documented in this README. Check the repository for a `LICENSE` file before redistributing or reusing the code. If you maintain this project, consider adding an appropriate open-source license.

---

<p align="center">
  Built with 🌱 for smarter, data-informed agriculture.
</p>
