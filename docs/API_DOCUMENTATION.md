# API (base `/api/v1`)

Auth: POST /auth/register, /auth/login, /auth/refresh (rotates), /auth/logout, GET /auth/me
Farms: POST/GET /farms, GET/PUT/DELETE /farms/:id
Soil: POST /soil, GET /soil/:farmId, GET/PUT /soil/record/:id
Predictions: POST /predictions/{crop,yield,fertilizer} body `{ farmId?, features, explain? }`;
POST /predictions/batch?type=crop|yield|fertilizer[&format=csv] (multipart `file`, max 500 rows, 1 MB);
GET /predictions/history?type=&page=&limit=; GET/DELETE /predictions/:id; POST /predictions/:id/explain
Analytics: GET /analytics/{overview,crops,yield,soil,models}

Errors: `{ "error": "...", "details": [...] }` with 401/403/404/422/502/503.
Access tokens last 15 min; refresh tokens 7 days and are single-use.

Internal ML (`/internal/v1`, header `X-Service-Token`): POST /predict/{crop,yield,fertilizer}, POST /explain/{crop,yield}, GET /models, POST /models/reload. Public: GET /health, /ready.
