"""Pydantic domain models and API schemas for JalSaksham."""

from enum import Enum
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


class ScreeningOutcome(str, Enum):
    """Exactly five allowed screening outcomes for water-quality parameters."""

    WITHIN_ACCEPTABLE = "Within Acceptable Limit"
    ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE = "Above Acceptable but Within Permissible"
    ABOVE_PERMISSIBLE = "Above Permissible Limit"
    NOT_ASSESSED = "Not Assessed"
    DATA_NEEDS_REVIEW = "Data Needs Review"


class ThresholdRule(BaseModel):
    """Editable reference limit configuration for a single parameter."""

    parameter_key: str
    display_name_en: str
    display_name_hi: str
    canonical_unit: str
    accepted_units: list[str]
    rule_type: Literal[
        "range_no_relaxation",
        "dual_upper_limit",
        "single_upper_limit",
        "incomplete",
    ]
    acceptable_min: Optional[float] = None
    acceptable_max: Optional[float] = None
    permissible_min: Optional[float] = None
    permissible_max: Optional[float] = None
    valid_physical_min: Optional[float] = None
    valid_physical_max: Optional[float] = None
    reference_summary_en: str
    reference_summary_hi: str
    authority: str
    citation: str


class ThresholdConfig(BaseModel):
    """Root structure for bis_thresholds.json."""

    schema_version: str
    last_updated: str
    notes: str = ""
    parameters: dict[str, ThresholdRule]


class RawParameterMeasurement(BaseModel):
    """Single measured parameter inside a seasonal sampling campaign."""

    value: Optional[float] = None
    unit: Optional[str] = None
    quality_flag: str = "ok"


class SamplingCampaign(BaseModel):
    """One seasonal groundwater sampling event at a monitoring station."""

    campaign_id: str
    sample_date: str
    season: Literal["pre_monsoon", "post_monsoon"]
    source: str = "CGWB"
    is_demo_data: bool = True
    parameters: dict[str, RawParameterMeasurement]


class StationRecord(BaseModel):
    """Full stored station metadata and seasonal reading history."""

    station_code: str
    name_en: str
    name_hi: str
    district_en: str
    district_hi: str
    block_en: str
    block_hi: str
    location_description_en: str
    location_description_hi: str
    latitude: float
    longitude: float
    aquifer_type: str
    well_depth_m: float
    source: str = "CGWB"
    is_demo_data: bool = True
    readings: list[SamplingCampaign]


class ParameterScreeningResult(BaseModel):
    """Complete traceable screening output for one parameter measurement."""

    parameter_key: str
    display_name_en: str
    display_name_hi: str
    measured_value: Optional[float] = None
    unit: Optional[str] = None
    expected_unit: Optional[str] = None
    sample_date: str
    season: str
    source: str
    applicable_reference_en: str
    applicable_reference_hi: str
    reference_authority: str
    reference_citation: str
    outcome: ScreeningOutcome
    explanation_en: str
    explanation_hi: str
    review_reason: Optional[str] = None
    is_demo_data: bool = True


class CampaignScreeningResult(BaseModel):
    """Screened result for an entire sampling campaign."""

    campaign_id: str
    sample_date: str
    season: str
    source: str
    overall_outcome: ScreeningOutcome
    parameters: list[ParameterScreeningResult]
    is_demo_data: bool = True


class StationSummary(BaseModel):
    """Station card and map marker summary enriched with latest computed screening."""

    station_code: str
    name_en: str
    name_hi: str
    district_en: str
    district_hi: str
    block_en: str
    block_hi: str
    location_description_en: str
    location_description_hi: str
    latitude: float
    longitude: float
    aquifer_type: str
    well_depth_m: float
    source: str
    latest_sample_date: Optional[str] = None
    latest_season: Optional[str] = None
    overall_outcome: ScreeningOutcome
    worst_parameter_key: Optional[str] = None
    parameter_outcomes: dict[str, ScreeningOutcome] = Field(default_factory=dict)
    is_demo_data: bool = True
    demo_disclaimer_en: str
    demo_disclaimer_hi: str


class StationReadingsResponse(BaseModel):
    """Raw historical readings response for a station."""

    station_code: str
    name_en: str
    name_hi: str
    district_en: str
    district_hi: str
    source: str
    is_demo_data: bool = True
    demo_disclaimer_en: str
    demo_disclaimer_hi: str
    readings: list[SamplingCampaign]


class StationScreeningResponse(BaseModel):
    """Latest screening result for a station."""

    station: StationSummary
    latest_campaign: Optional[CampaignScreeningResult] = None
    is_demo_data: bool = True
    demo_disclaimer_en: str
    demo_disclaimer_hi: str


class StationScreeningHistoryResponse(BaseModel):
    """Full historical screened campaigns for a station."""

    station: StationSummary
    campaigns: list[CampaignScreeningResult]
    is_demo_data: bool = True
    demo_disclaimer_en: str
    demo_disclaimer_hi: str


class DistrictSummary(BaseModel):
    """Aggregated district metrics and outcome breakdown."""

    district_en: str
    district_hi: str
    station_count: int
    outcome_counts: dict[str, int]
    is_demo_data: bool = True


class DistrictBundleResponse(BaseModel):
    """Offline-ready district bundle containing stations, screenings, and histories."""

    district_en: str
    district_hi: str
    synced_at: str
    stations: list[StationSummary]
    screenings: dict[str, StationScreeningResponse]
    histories: dict[str, StationScreeningHistoryResponse]
    is_demo_data: bool = True
    demo_disclaimer_en: str
    demo_disclaimer_hi: str


class SMSRequest(BaseModel):
    """Incoming simulated SMS query."""

    model_config = ConfigDict(str_strip_whitespace=True)

    message: str = Field(..., min_length=1, max_length=160)
    language: Literal["en", "hi"] = "en"


class SMSResponse(BaseModel):
    """Simulated SMS response guaranteed <= 160 characters."""

    query: str
    reply: str
    char_count: int
    max_chars: int = 160
    matched_type: Literal["station", "district", "unknown"]
    station_code: Optional[str] = None
    district_en: Optional[str] = None
    language: Literal["en", "hi"]
    is_simulated: bool = True
    is_demo_data: bool = True


class IVRRequest(BaseModel):
    """Request to generate a bilingual IVR voice script for a station."""

    model_config = ConfigDict(str_strip_whitespace=True)

    station_code: str = Field(..., min_length=2, max_length=32)
    language: Literal["en", "hi"] = "en"


class IVRSegment(BaseModel):
    """A single spoken segment of the IVR script."""

    id: str
    label: str
    text: str


class IVRResponse(BaseModel):
    """Structured IVR script and full transcript for Web Speech API synthesis."""

    station_code: str
    station_name: str
    district: str
    language: Literal["en", "hi"]
    speech_lang_code: Literal["en-IN", "hi-IN"]
    overall_outcome: ScreeningOutcome
    segments: list[IVRSegment]
    full_transcript: str
    is_simulated: bool = True
    is_demo_data: bool = True
    demo_disclaimer: str


class HealthResponse(BaseModel):
    """API health and configuration check."""

    status: str
    app_name: str
    version: str
    stations_loaded: int
    thresholds_loaded: int
    thresholds_last_updated: str
    is_demo_dataset: bool = True
