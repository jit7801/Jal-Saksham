"""Unit tests for the Phase 1 JalSaksham screening engine and demo dataset."""

import json
from pathlib import Path
import pytest

from app.core.config import settings
from app.models.domain import RawParameterMeasurement, ScreeningOutcome
from app.repositories.json_repository import JsonStationRepository
from app.screening.config_loader import load_threshold_config
from app.screening.engine import ScreeningEngine


@pytest.fixture
def engine() -> ScreeningEngine:
    config = load_threshold_config(settings.thresholds_path)
    return ScreeningEngine(config)


def test_ph_boundaries(engine: ScreeningEngine) -> None:
    low_ok = engine.screen_measurement(
        "ph", RawParameterMeasurement(value=6.5, unit="pH units"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    high_ok = engine.screen_measurement(
        "ph", RawParameterMeasurement(value=8.5, unit="pH"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    below = engine.screen_measurement(
        "ph", RawParameterMeasurement(value=6.49, unit="pH units"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    above = engine.screen_measurement(
        "ph", RawParameterMeasurement(value=8.51, unit="pH units"), "2026-05-18", "pre_monsoon", "CGWB"
    )

    assert low_ok.outcome == ScreeningOutcome.WITHIN_ACCEPTABLE
    assert high_ok.outcome == ScreeningOutcome.WITHIN_ACCEPTABLE
    assert below.outcome == ScreeningOutcome.ABOVE_PERMISSIBLE
    assert above.outcome == ScreeningOutcome.ABOVE_PERMISSIBLE
    assert "BIS IS 10500" in low_ok.reference_citation


def test_fluoride_dual_limit_and_boundaries(engine: ScreeningEngine) -> None:
    acc = engine.screen_measurement(
        "fluoride", RawParameterMeasurement(value=1.0, unit="mg/L"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    mid = engine.screen_measurement(
        "fluoride", RawParameterMeasurement(value=1.01, unit="mg/L"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    perm_edge = engine.screen_measurement(
        "fluoride", RawParameterMeasurement(value=1.5, unit="mg/L"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    exceed = engine.screen_measurement(
        "fluoride", RawParameterMeasurement(value=1.51, unit="mg/L"), "2026-05-18", "pre_monsoon", "CGWB"
    )

    assert acc.outcome == ScreeningOutcome.WITHIN_ACCEPTABLE
    assert mid.outcome == ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE
    assert perm_edge.outcome == ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE
    assert exceed.outcome == ScreeningOutcome.ABOVE_PERMISSIBLE
    assert "BIS IS 10500" in exceed.reference_citation
    assert exceed.explanation_en and exceed.explanation_hi


def test_nitrate_and_ec_boundaries_and_provenance(engine: ScreeningEngine) -> None:
    nit_ok = engine.screen_measurement(
        "nitrate", RawParameterMeasurement(value=45.0, unit="mg/L"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    nit_high = engine.screen_measurement(
        "nitrate", RawParameterMeasurement(value=45.1, unit="mg/L"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    ec_ok = engine.screen_measurement(
        "ec", RawParameterMeasurement(value=3000, unit="uS/cm"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    ec_high = engine.screen_measurement(
        "ec", RawParameterMeasurement(value=3001, unit="µS/cm"), "2026-05-18", "pre_monsoon", "CGWB"
    )

    assert nit_ok.outcome == ScreeningOutcome.WITHIN_ACCEPTABLE
    assert nit_high.outcome == ScreeningOutcome.ABOVE_PERMISSIBLE
    assert "BIS IS 10500" in nit_ok.reference_citation

    assert ec_ok.outcome == ScreeningOutcome.WITHIN_ACCEPTABLE
    assert ec_high.outcome == ScreeningOutcome.ABOVE_PERMISSIBLE
    assert "CGWB" in ec_ok.reference_authority
    assert "CGWB" in ec_ok.reference_citation


def test_missing_measurement_and_unconfigured_rule_return_not_assessed(engine: ScreeningEngine) -> None:
    null_val = engine.screen_measurement(
        "fluoride",
        RawParameterMeasurement(value=None, unit="mg/L", quality_flag="not_analyzed"),
        "2026-11-08",
        "post_monsoon",
        "CGWB",
    )
    missing_obj = engine.screen_measurement(
        "fluoride", None, "2026-11-08", "post_monsoon", "CGWB"
    )
    unknown_param = engine.screen_measurement(
        "arsenic",
        RawParameterMeasurement(value=0.02, unit="mg/L"),
        "2026-11-08",
        "post_monsoon",
        "CGWB",
    )

    assert null_val.outcome == ScreeningOutcome.NOT_ASSESSED
    assert missing_obj.outcome == ScreeningOutcome.NOT_ASSESSED
    assert unknown_param.outcome == ScreeningOutcome.NOT_ASSESSED


def test_invalid_units_negative_values_and_uncertain_metadata_trigger_review(
    engine: ScreeningEngine,
) -> None:
    bad_unit = engine.screen_measurement(
        "ec", RawParameterMeasurement(value=2500, unit="mg/L"), "2026-11-07", "post_monsoon", "CGWB"
    )
    bad_unit_oob = engine.screen_measurement(
        "ec", RawParameterMeasurement(value=150000, unit="mg/L"), "2026-11-07", "post_monsoon", "CGWB"
    )
    not_analyzed_with_val = engine.screen_measurement(
        "fluoride",
        RawParameterMeasurement(value=1.2, unit="mg/L", quality_flag="not_analyzed"),
        "2026-11-07",
        "post_monsoon",
        "CGWB",
    )
    negative_val = engine.screen_measurement(
        "fluoride", RawParameterMeasurement(value=-0.2, unit="mg/L"), "2026-11-07", "post_monsoon", "CGWB"
    )
    ph_over_14 = engine.screen_measurement(
        "ph", RawParameterMeasurement(value=14.8, unit="pH units"), "2026-11-07", "post_monsoon", "CGWB"
    )
    uncertain_flag = engine.screen_measurement(
        "fluoride",
        RawParameterMeasurement(value=1.1, unit="mg/L", quality_flag="uncertain"),
        "2026-11-07",
        "post_monsoon",
        "CGWB",
    )
    missing_source = engine.screen_measurement(
        "nitrate", RawParameterMeasurement(value=20.0, unit="mg/L"), "2026-11-07", "post_monsoon", ""
    )
    bad_date = engine.screen_measurement(
        "nitrate", RawParameterMeasurement(value=20.0, unit="mg/L"), "invalid-date", "post_monsoon", "CGWB"
    )

    for res in (bad_unit, bad_unit_oob, not_analyzed_with_val, negative_val, ph_over_14, uncertain_flag, missing_source, bad_date):
        assert res.outcome == ScreeningOutcome.DATA_NEEDS_REVIEW
        assert res.review_reason is not None
    assert bad_unit_oob.review_reason == "incompatible_unit"
    assert not_analyzed_with_val.review_reason == "quality_flag:not_analyzed"

    # High-precision values keep enough decimals so explanations never contradict the limit
    fine_exceed = engine.screen_measurement(
        "fluoride", RawParameterMeasurement(value=1.504, unit="mg/L"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    assert fine_exceed.outcome == ScreeningOutcome.ABOVE_PERMISSIBLE
    assert "1.504" in fine_exceed.explanation_en


def test_threshold_changes_only_require_editing_config(tmp_path: Path) -> None:
    raw = json.loads(settings.thresholds_path.read_text(encoding="utf-8"))
    # Edit config copy: tighten EC screening threshold from 3000 to 2000 and mark nitrate incomplete
    raw["parameters"]["ec"]["permissible_max"] = 2000.0
    raw["parameters"]["nitrate"]["rule_type"] = "incomplete"
    custom_cfg_path = tmp_path / "custom_thresholds.json"
    custom_cfg_path.write_text(json.dumps(raw), encoding="utf-8")

    custom_engine = ScreeningEngine(load_threshold_config(custom_cfg_path))
    ec_res = custom_engine.screen_measurement(
        "ec", RawParameterMeasurement(value=2500, unit="µS/cm"), "2026-05-18", "pre_monsoon", "CGWB"
    )
    nit_res = custom_engine.screen_measurement(
        "nitrate", RawParameterMeasurement(value=25.0, unit="mg/L"), "2026-05-18", "pre_monsoon", "CGWB"
    )

    assert ec_res.outcome == ScreeningOutcome.ABOVE_PERMISSIBLE
    assert nit_res.outcome == ScreeningOutcome.NOT_ASSESSED


def test_seeded_demo_stations_cover_all_five_outcomes(engine: ScreeningEngine) -> None:
    repo = JsonStationRepository(settings.stations_data_path)
    stations = repo.list_stations()
    assert len(stations) == 53

    outcomes_seen: set[ScreeningOutcome] = set()
    for st in stations:
        assert st.is_demo_data is True
        assert len(st.readings) >= 1
        latest = st.readings[-1]
        screened = engine.screen_campaign(latest)
        outcomes_seen.add(screened.overall_outcome)

    assert outcomes_seen == {
        ScreeningOutcome.WITHIN_ACCEPTABLE,
        ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE,
        ScreeningOutcome.ABOVE_PERMISSIBLE,
        ScreeningOutcome.NOT_ASSESSED,
        ScreeningOutcome.DATA_NEEDS_REVIEW,
    }
