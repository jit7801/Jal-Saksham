"""Application configuration and settings for JalSaksham backend."""

import json
from pathlib import Path
from typing import Any
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    """Central configuration for paths, CORS, and metadata disclaimers."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "JalSaksham API"
    app_version: str = "1.0.0"
    environment: str = "production"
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

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> list[str]:
        """Accept either a JSON array or a comma-separated string of origins."""
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                parsed = json.loads(stripped)
                if not isinstance(parsed, list):
                    raise ValueError("CORS_ORIGINS JSON must be an array of origins")
                return [
                    str(o).strip().rstrip("/")
                    for o in parsed
                    if str(o).strip() and str(o).strip() != "*"
                ]
            return [
                o.strip().rstrip("/")
                for o in stripped.split(",")
                if o.strip() and o.strip() != "*"
            ]
        if isinstance(value, list):
            return [
                str(o).strip().rstrip("/")
                for o in value
                if str(o).strip() and str(o).strip() != "*"
            ]
        return []


settings = Settings()
