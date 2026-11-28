import os

os.environ["SERVICE_API_KEY"] = "test-token"

from fastapi.testclient import TestClient  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.main import app  # noqa: E402

settings.service_api_key = "test-token"
client = TestClient(app)
H = {"X-Service-Token": "test-token"}
CROP = {"N": 80, "P": 45, "K": 40, "ph": 6.2, "temperature": 25, "humidity": 82, "rainfall": 220}


def test_health():
    assert client.get("/health").json()["status"] == "ok"


def test_internal_requires_token():
    assert client.post("/internal/v1/predict/crop", json=CROP).status_code == 401


def test_invalid_ph_rejected():
    assert client.post("/internal/v1/predict/crop", json={**CROP, "ph": 20}, headers=H).status_code == 422


def test_fertilizer_has_no_invented_dose():
    r = client.post("/internal/v1/predict/fertilizer", headers=H, json={"crop": "rice", "N": 5, "P": 30, "K": 100, "ph": 6})
    body = r.json()
    assert r.status_code == 200
    assert all("dose" not in f for f in body["findings"])
    assert body["rulesVerified"] is False and body["warnings"]


def test_crop_and_explain_when_model_present():
    r = client.post("/internal/v1/predict/crop", json=CROP, headers=H)
    if r.status_code == 503:
        return  # no trained artifact yet
    assert r.json()["recommendedCrop"]
    e = client.post("/internal/v1/explain/crop", json=CROP, headers=H).json()
    assert "available" in e
