import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings:
    app_env: str = os.getenv("APP_ENV", "development")
    model_dir: Path = (BASE_DIR / os.getenv("MODEL_DIR", "./artifacts")).resolve()
    rules_path: Path = (BASE_DIR / os.getenv("RULES_PATH", "./data/rules/fertilizer_rules.json")).resolve()
    service_api_key: str = os.getenv("SERVICE_API_KEY", "")


settings = Settings()
