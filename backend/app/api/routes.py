"""FastAPI REST endpoints for JalSaksham."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.dependencies import (
    get_ivr_service,
    get_screening_engine,
    get_sms_service,
    get_station_service,
)
from app.core.config import settings
from app.models.domain import (
    DistrictBundleResponse,
    DistrictSummary,
    HealthResponse,
    IVRRequest,
    IVRResponse,
    ScreeningOutcome,
    SMSRequest,
    SMSResponse,
    StationReadingsResponse,
    StationScreeningHistoryResponse,
    StationScreeningResponse,
    StationSummary,
)
from app.screening.engine import ScreeningEngine
from app.services.ivr_service import IVRService
from app.services.sms_service import SMSService
from app.services.station_service import (
    DistrictNotFoundError,
    StationNotFoundError,
    StationService,
)

router = APIRouter(prefix="/api", tags=["JalSaksham"])


@router.get("/health", response_model=HealthResponse, summary="Service health check")
def health_check(
    station_service: StationService = Depends(get_station_service),
    engine: ScreeningEngine = Depends(get_screening_engine),
) -> HealthResponse:
    stations = station_service.list_stations()
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        version=settings.app_version,
        stations_loaded=len(stations),
        thresholds_loaded=len(engine.config.parameters),
        thresholds_last_updated=engine.config.last_updated,
        is_demo_dataset=True,
    )


@router.get("/districts", response_model=list[DistrictSummary], summary="List districts with summaries")
def list_districts(
    station_service: StationService = Depends(get_station_service),
) -> list[DistrictSummary]:
    return station_service.list_districts()


@router.get(
    "/districts/{district_name}/bundle",
    response_model=DistrictBundleResponse,
    summary="Download offline-sync bundle for a district",
)
def get_district_bundle(
    district_name: str,
    station_service: StationService = Depends(get_station_service),
) -> DistrictBundleResponse:
    try:
        return station_service.get_district_bundle(district_name)
    except DistrictNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail={
                "error": "district_not_found",
                "message": str(exc),
                "message_hi": f"जिला '{district_name}' नहीं मिला।",
            },
        ) from exc


@router.get("/stations", response_model=list[StationSummary], summary="List stations with latest screening")
def list_stations(
    district: Optional[str] = Query(default=None, description="Filter by district name"),
    search: Optional[str] = Query(default=None, description="Search by station code or name"),
    outcome: Optional[ScreeningOutcome] = Query(default=None, description="Filter by overall screening outcome"),
    station_service: StationService = Depends(get_station_service),
) -> list[StationSummary]:
    return station_service.list_stations(district=district, search=search, outcome=outcome)


@router.get("/stations/{station_code}", response_model=StationSummary, summary="Get station details")
def get_station(
    station_code: str,
    station_service: StationService = Depends(get_station_service),
) -> StationSummary:
    try:
        return station_service.get_station_summary(station_code)
    except StationNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail={
                "error": "station_not_found",
                "message": str(exc),
                "message_hi": f"स्टेशन '{station_code}' नहीं मिला।",
            },
        ) from exc


@router.get("/readings/{station_code}", response_model=StationReadingsResponse, summary="Get historical seasonal readings")
def get_readings(
    station_code: str,
    season: Optional[str] = Query(default=None, pattern="^(pre_monsoon|post_monsoon)$"),
    station_service: StationService = Depends(get_station_service),
) -> StationReadingsResponse:
    try:
        return station_service.get_station_readings(station_code, season=season)
    except StationNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail={
                "error": "station_not_found",
                "message": str(exc),
                "message_hi": f"स्टेशन '{station_code}' नहीं मिला।",
            },
        ) from exc


@router.get("/screening/{station_code}", response_model=StationScreeningResponse, summary="Get latest screening result for station")
def get_screening(
    station_code: str,
    station_service: StationService = Depends(get_station_service),
) -> StationScreeningResponse:
    try:
        return station_service.get_station_screening(station_code)
    except StationNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail={
                "error": "station_not_found",
                "message": str(exc),
                "message_hi": f"स्टेशन '{station_code}' नहीं मिला।",
            },
        ) from exc


@router.get(
    "/screening/{station_code}/history",
    response_model=StationScreeningHistoryResponse,
    summary="Get screened historical campaigns for station",
)
def get_screening_history(
    station_code: str,
    station_service: StationService = Depends(get_station_service),
) -> StationScreeningHistoryResponse:
    try:
        return station_service.get_station_screening_history(station_code)
    except StationNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail={
                "error": "station_not_found",
                "message": str(exc),
                "message_hi": f"स्टेशन '{station_code}' नहीं मिला।",
            },
        ) from exc


@router.post("/sms/reply", response_model=SMSResponse, summary="Generate simulated bilingual SMS reply")
def generate_sms_reply(
    payload: SMSRequest,
    sms_service: SMSService = Depends(get_sms_service),
) -> SMSResponse:
    return sms_service.generate_reply(payload.message, payload.language)


@router.post("/ivr/script", response_model=IVRResponse, summary="Generate bilingual IVR voice script")
def generate_ivr_script(
    payload: IVRRequest,
    ivr_service: IVRService = Depends(get_ivr_service),
) -> IVRResponse:
    try:
        return ivr_service.generate_script(payload.station_code, payload.language)
    except StationNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail={
                "error": "station_not_found",
                "message": str(exc),
                "message_hi": f"स्टेशन '{payload.station_code}' नहीं मिला।",
            },
        ) from exc
