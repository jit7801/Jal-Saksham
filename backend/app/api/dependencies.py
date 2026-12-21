"""Dependency injection wiring for repositories, screening engine, and services."""

from functools import lru_cache
from app.core.config import settings
from app.repositories.json_repository import JsonStationRepository
from app.screening.config_loader import load_threshold_config
from app.screening.engine import ScreeningEngine
from app.services.ivr_service import IVRService
from app.services.sms_service import SMSService
from app.services.station_service import StationService


@lru_cache(maxsize=1)
def get_station_repository() -> JsonStationRepository:
    return JsonStationRepository(settings.stations_data_path)


@lru_cache(maxsize=1)
def get_screening_engine() -> ScreeningEngine:
    config = load_threshold_config(settings.thresholds_path)
    return ScreeningEngine(config)


@lru_cache(maxsize=1)
def get_station_service() -> StationService:
    return StationService(
        repo=get_station_repository(),
        engine=get_screening_engine(),
    )


@lru_cache(maxsize=1)
def get_sms_service() -> SMSService:
    return SMSService(station_service=get_station_service())


@lru_cache(maxsize=1)
def get_ivr_service() -> IVRService:
    return IVRService(station_service=get_station_service())
