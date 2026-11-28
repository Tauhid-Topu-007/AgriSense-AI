from fastapi import FastAPI

from app.api.routes import health, internal

app = FastAPI(title="AgriSense AI ML Service", version="1.0.0")
app.include_router(health.router)
app.include_router(internal.router, prefix="/internal/v1")
