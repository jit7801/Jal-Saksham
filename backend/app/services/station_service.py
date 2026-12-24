"""Application services combining repository access and screening logic."""

from datetime import datetime, timezone
from typing import Optional

from app.core.config import settings
from app.models.domain import (
    CampaignScreeningResult,
    DistrictBundleResponse,
    DistrictSummary,
    ParameterScreeningResult,
    ScreeningOutcome,
    StationReadingsResponse,
    StationRecord,
    StationScreeningHistoryResponse,
    StationScreeningResponse,
    StationSummary,
)
from app.repositories.base import StationRepository
from app.screening.engine import OUTCOME_PRECEDENCE, ScreeningEngine

# Preferred parameter tie-breaker when multiple parameters share the worst outcome
PARAMETER_PRIORITY = {"fluoride": 4, "nitrate": 3, "ec": 2, "ph": 1}


class StationNotFoundError(Exception):
    """Raised when a requested station code does not exist."""


class DistrictNotFoundError(Exception):
    """Raised when a requested district does not exist."""


class StationService:
    """Orchestrates station queries, screening computations, and district summaries."""

    def __init__(self, repo: StationRepository, engine: ScreeningEngine) -> None:
        self.repo = repo
        self.engine = engine

    def _pick_worst_parameter(
        self, parameters: list[ParameterScreeningResult]
    ) -> Optional[ParameterScreeningResult]:
        if not parameters or all(p.outcome == ScreeningOutcome.NOT_ASSESSED for p in parameters):
            return None
        return max(
            parameters,
            key=lambda p: (
                OUTCOME_PRECEDENCE[p.outcome],
                PARAMETER_PRIORITY.get(p.parameter_key, 0),
            ),
        )

    def _build_station_summary(
        self,
        record: StationRecord,
        latest_screened: Optional[CampaignScreeningResult] = None,
    ) -> StationSummary:
        latest_campaign = record.readings[-1] if record.readings else None
        if latest_screened is None and latest_campaign is not None:
            latest_screened = self.engine.screen_campaign(latest_campaign)
        worst_param = (
            self._pick_worst_parameter(latest_screened.parameters)
            if latest_screened
            else None
        )
        param_outcomes = (
            {p.parameter_key: p.outcome for p in latest_screened.parameters}
            if latest_screened
            else {}
        )

        return StationSummary(
            station_code=record.station_code,
            name_en=record.name_en,
            name_hi=record.name_hi,
            district_en=record.district_en,
            district_hi=record.district_hi,
            block_en=record.block_en,
            block_hi=record.block_hi,
            location_description_en=record.location_description_en,
            location_description_hi=record.location_description_hi,
            latitude=record.latitude,
            longitude=record.longitude,
            aquifer_type=record.aquifer_type,
            well_depth_m=record.well_depth_m,
            source=record.source,
            latest_sample_date=latest_campaign.sample_date if latest_campaign else None,
            latest_season=latest_campaign.season if latest_campaign else None,
            overall_outcome=(
                latest_screened.overall_outcome
                if latest_screened
                else ScreeningOutcome.NOT_ASSESSED
            ),
            worst_parameter_key=worst_param.parameter_key if worst_param else None,
            parameter_outcomes=param_outcomes,
            is_demo_data=record.is_demo_data,
            demo_disclaimer_en=settings.demo_disclaimer_en,
            demo_disclaimer_hi=settings.demo_disclaimer_hi,
        )

    def list_stations(
        self,
        district: Optional[str] = None,
        search: Optional[str] = None,
        outcome: Optional[ScreeningOutcome] = None,
    ) -> list[StationSummary]:
        records = self.repo.list_stations(district=district)
        summaries = [self._build_station_summary(r) for r in records]

        if search and search.strip():
            q = search.strip().lower()
            summaries = [
                s
                for s in summaries
                if q in s.station_code.lower()
                or q in s.name_en.lower()
                or q in s.name_hi.lower()
                or q in s.district_en.lower()
                or q in s.district_hi.lower()
                or q in s.block_en.lower()
            ]

        if outcome is not None:
            summaries = [s for s in summaries if s.overall_outcome == outcome]

        return summaries

    def get_station_summary(self, station_code: str) -> StationSummary:
        record = self.repo.get_station(station_code)
        if record is None:
            raise StationNotFoundError(f"Station '{station_code}' not found")
        return self._build_station_summary(record)

    def get_station_readings(
        self,
        station_code: str,
        season: Optional[str] = None,
    ) -> StationReadingsResponse:
        record = self.repo.get_station(station_code)
        if record is None:
            raise StationNotFoundError(f"Station '{station_code}' not found")

        readings = list(record.readings)
        if season:
            readings = [r for r in readings if r.season == season]

        return StationReadingsResponse(
            station_code=record.station_code,
            name_en=record.name_en,
            name_hi=record.name_hi,
            district_en=record.district_en,
            district_hi=record.district_hi,
            source=record.source,
            is_demo_data=record.is_demo_data,
            demo_disclaimer_en=settings.demo_disclaimer_en,
            demo_disclaimer_hi=settings.demo_disclaimer_hi,
            readings=readings,
        )

    def get_station_screening(self, station_code: str) -> StationScreeningResponse:
        record = self.repo.get_station(station_code)
        if record is None:
            raise StationNotFoundError(f"Station '{station_code}' not found")

        summary = self._build_station_summary(record)
        latest_campaign = record.readings[-1] if record.readings else None
        latest_screened = (
            self.engine.screen_campaign(latest_campaign) if latest_campaign else None
        )

        return StationScreeningResponse(
            station=summary,
            latest_campaign=latest_screened,
            is_demo_data=record.is_demo_data,
            demo_disclaimer_en=settings.demo_disclaimer_en,
            demo_disclaimer_hi=settings.demo_disclaimer_hi,
        )

    def get_station_screening_history(
        self, station_code: str
    ) -> StationScreeningHistoryResponse:
        record = self.repo.get_station(station_code)
        if record is None:
            raise StationNotFoundError(f"Station '{station_code}' not found")

        summary = self._build_station_summary(record)
        campaigns: list[CampaignScreeningResult] = [
            self.engine.screen_campaign(c) for c in record.readings
        ]
        return StationScreeningHistoryResponse(
            station=summary,
            campaigns=campaigns,
            is_demo_data=record.is_demo_data,
            demo_disclaimer_en=settings.demo_disclaimer_en,
            demo_disclaimer_hi=settings.demo_disclaimer_hi,
        )

    def list_districts(self) -> list[DistrictSummary]:
        district_pairs = self.repo.list_districts()
        summaries: list[DistrictSummary] = []

        for dist_en, dist_hi in district_pairs:
            stations = self.list_stations(district=dist_en)
            counts = {outcome.value: 0 for outcome in ScreeningOutcome}
            for st in stations:
                counts[st.overall_outcome.value] += 1

            summaries.append(
                DistrictSummary(
                    district_en=dist_en,
                    district_hi=dist_hi,
                    station_count=len(stations),
                    outcome_counts=counts,
                    is_demo_data=True,
                )
            )
        return summaries

    def get_district_bundle(self, district_name: str) -> DistrictBundleResponse:
        """Build an offline-sync bundle for a single district (or 'All')."""
        if district_name.strip().lower() == "all":
            records = self.repo.list_stations()
            dist_en, dist_hi = "All Districts", "सभी जिले"
        else:
            records = self.repo.list_stations(district=district_name)
            if not records:
                raise DistrictNotFoundError(f"District '{district_name}' not found")
            dist_en = records[0].district_en
            dist_hi = records[0].district_hi

        # Screen each station's campaigns once and reuse for summary + latest + history.
        stations: list[StationSummary] = []
        screenings: dict[str, StationScreeningResponse] = {}
        histories: dict[str, StationScreeningHistoryResponse] = {}
        for record in records:
            campaigns = [self.engine.screen_campaign(c) for c in record.readings]
            latest = campaigns[-1] if campaigns else None
            summary = self._build_station_summary(record, latest_screened=latest)
            stations.append(summary)
            screenings[summary.station_code] = StationScreeningResponse(
                station=summary,
                latest_campaign=latest,
                is_demo_data=record.is_demo_data,
                demo_disclaimer_en=settings.demo_disclaimer_en,
                demo_disclaimer_hi=settings.demo_disclaimer_hi,
            )
            histories[summary.station_code] = StationScreeningHistoryResponse(
                station=summary,
                campaigns=campaigns,
                is_demo_data=record.is_demo_data,
                demo_disclaimer_en=settings.demo_disclaimer_en,
                demo_disclaimer_hi=settings.demo_disclaimer_hi,
            )

        return DistrictBundleResponse(
            district_en=dist_en,
            district_hi=dist_hi,
            synced_at=datetime.now(timezone.utc).isoformat(),
            stations=stations,
            screenings=screenings,
            histories=histories,
            is_demo_data=True,
            demo_disclaimer_en=settings.demo_disclaimer_en,
            demo_disclaimer_hi=settings.demo_disclaimer_hi,
        )
