"""Loader for editable water-quality threshold configuration."""

import json
from pathlib import Path
from app.models.domain import ThresholdConfig


def load_threshold_config(config_path: Path) -> ThresholdConfig:
    """Read and validate threshold rules from JSON configuration.

    Reading directly from disk allows threshold updates without modifying Python code.
    """
    raw_text = config_path.read_text(encoding="utf-8")
    data = json.loads(raw_text)
    return ThresholdConfig.model_validate(data)
