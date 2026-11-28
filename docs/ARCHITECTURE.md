# Architecture

Browser -> React (5173) -> Express API (5000, `/api/v1`) -> MongoDB, and -> FastAPI ML service (8000, `/internal/v1`).
The frontend never talks to the ML service. Express attaches `X-Service-Token`; FastAPI rejects calls without it.

Request flow for a prediction: validate (zod) -> verify farm ownership -> call ML -> store `Prediction` -> return.
Explanations are computed on demand (`POST /predictions/:id/explain`) or with `explain: true` and stored on the prediction.
