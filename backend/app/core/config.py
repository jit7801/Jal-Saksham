"""Application configuration and settings for JalSaksham backend."""

from pathlib import Path
from pydantic_settings import BaseSettings

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    """Central configuration for paths, CORS, and metadata disclaimers."""

    app_name: str = "JalSaksham API"
    app_version: str = "1.0.0"
    thresholds_path: Path = BACKEND_DIR / "config" / "bis_thresholds.json"
    stations_data_path: Path = BACKEND_DIR / "data" / "demo_stations.json"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:3000",
    ]
    demo_disclaimer_en: str = "Illustrative demo data, not a household water test"
    demo_disclaimer_hi: str = "उदाहरणात्मक डेमो डेटा, यह घरेलू जल परीक्षण नहीं है"


settings = Settings()
