import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()
BACKEND_DIR = Path(__file__).resolve().parent.parent


@dataclass(frozen=True)
class Settings:
    app_env: str = os.getenv("APP_ENV", "development")
    # SQLite needs no setup. Set DATABASE_URL for MySQL or Postgres.
    database_url: str = os.getenv("DATABASE_URL") or f"sqlite:///{BACKEND_DIR / 'health_predict.db'}"
    allowed_origins: str = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
    model_base_dir: Path = Path(os.getenv("MODEL_BASE_DIR") or BACKEND_DIR / "models")
    model_manifest_path: Path = Path(os.getenv("MODEL_MANIFEST_PATH") or BACKEND_DIR / "models" / "manifest.json")
    # Any service with an OpenAI-style chat API works. The default is Gemini's.
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    gemini_model_name: str = os.getenv("GEMINI_MODEL_NAME") or "gemini-helium"
    ai_base_url: str = os.getenv("AI_BASE_URL") or "https://generativelanguage.googleapis.com/v1beta/openai"


settings = Settings()
