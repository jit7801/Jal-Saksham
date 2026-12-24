"""Integration tests for Phase 2 JalSaksham FastAPI endpoints."""

from fastapi.testclient import TestClient
import pytest

from app.main import app

client = TestClient(app)


def test_health_and_docs_endpoints() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["stations_loaded"] == 53
    assert data["thresholds_loaded"] == 4
    assert data["is_demo_dataset"] is True

    docs = client.get("/docs")
    assert docs.status_code == 200


def test_districts_and_bundle_endpoints() -> None:
    resp = client.get("/api/districts")
    assert resp.status_code == 200
    districts = resp.json()
    assert len(districts) == 10
    assert districts[0]["district_en"] == "Jodhpur"
    assert districts[0]["station_count"] == 25

    bundle = client.get("/api/districts/Jodhpur/bundle")
    assert bundle.status_code == 200
    bdata = bundle.json()
    assert len(bdata["stations"]) == 25
    assert "JOD001" in bdata["screenings"]
    assert "JOD001" in bdata["histories"]

    missing_bundle = client.get("/api/districts/Atlantis/bundle")
    assert missing_bundle.status_code == 404

    all_bundle = client.get("/api/districts/All/bundle")
    assert all_bundle.status_code == 200
    assert len(all_bundle.json()["stations"]) == 53


def test_stations_filtering_and_detail() -> None:
    all_resp = client.get("/api/stations")
    assert all_resp.status_code == 200
    assert len(all_resp.json()) == 53

    jod_resp = client.get("/api/stations", params={"district": "Jodhpur"})
    assert jod_resp.status_code == 200
    assert len(jod_resp.json()) == 25

    search_resp = client.get("/api/stations", params={"search": "JOD001"})
    assert search_resp.status_code == 200
    assert len(search_resp.json()) == 1
    assert search_resp.json()[0]["station_code"] == "JOD001"

    detail = client.get("/api/stations/JOD001")
    assert detail.status_code == 200
    assert detail.json()["overall_outcome"] == "Above Permissible Limit"

    missing = client.get("/api/stations/INVALID99")
    assert missing.status_code == 404
    assert missing.json()["detail"]["error"] == "station_not_found"

    unassessed = client.get("/api/stations/JOD007")
    assert unassessed.status_code == 200
    assert unassessed.json()["worst_parameter_key"] is None


def test_readings_and_screening_history() -> None:
    readings = client.get("/api/readings/JOD001", params={"season": "pre_monsoon"})
    assert readings.status_code == 200
    rdata = readings.json()
    assert all(r["season"] == "pre_monsoon" for r in rdata["readings"])

    screening = client.get("/api/screening/JOD001")
    assert screening.status_code == 200
    sdata = screening.json()
    assert sdata["latest_campaign"]["overall_outcome"] == "Above Permissible Limit"
    fluoride = next(
        p for p in sdata["latest_campaign"]["parameters"] if p["parameter_key"] == "fluoride"
    )
    assert fluoride["measured_value"] == 1.8
    assert fluoride["unit"] == "mg/L"
    assert fluoride["source"] == "CGWB"
    assert "BIS IS 10500" in fluoride["reference_citation"]

    history = client.get("/api/screening/JOD001/history")
    assert history.status_code == 200
    assert len(history.json()["campaigns"]) == 5


@pytest.mark.parametrize("lang", ["en", "hi"])
def test_sms_reply_length_and_dynamic_content(lang: str) -> None:
    # Check JOD001 example
    resp = client.post("/api/sms/reply", json={"message": "JOD001", "language": lang})
    assert resp.status_code == 200
    payload = resp.json()
    assert payload["matched_type"] == "station"
    assert payload["char_count"] <= 160
    assert len(payload["reply"]) == payload["char_count"] <= 160
    assert "JOD001" in payload["reply"]
    assert "CGWB" in payload["reply"]

    # Check every station in both languages (including hyphenated RJ-* codes)
    stations = client.get("/api/stations").json()
    for st in stations:
        r = client.post(
            "/api/sms/reply", json={"message": st["station_code"], "language": lang}
        )
        assert r.status_code == 200
        d = r.json()
        assert d["matched_type"] == "station"
        assert d["station_code"] == st["station_code"]
        assert len(d["reply"]) <= 160
        assert d["char_count"] <= 160

    # Check every district in English and Hindi
    for dist in client.get("/api/districts").json():
        query = dist["district_hi"] if lang == "hi" else dist["district_en"]
        dist_r = client.post("/api/sms/reply", json={"message": query, "language": lang})
        assert dist_r.status_code == 200
        assert dist_r.json()["matched_type"] == "district"
        assert dist_r.json()["district_en"] == dist["district_en"]
        assert len(dist_r.json()["reply"]) <= 160

    # Guard against substring false positive ("pali" inside "municipality")
    fp_r = client.post("/api/sms/reply", json={"message": "municipality", "language": lang})
    assert fp_r.status_code == 200
    assert fp_r.json()["matched_type"] == "unknown"

    # Whitespace-only query is rejected by Pydantic stripping
    ws_r = client.post("/api/sms/reply", json={"message": "   ", "language": lang})
    assert ws_r.status_code == 422

    # Check unknown station validation
    unk_r = client.post("/api/sms/reply", json={"message": "XYZ999", "language": lang})
    assert unk_r.status_code == 200
    assert unk_r.json()["matched_type"] == "unknown"
    assert len(unk_r.json()["reply"]) <= 160


@pytest.mark.parametrize("lang,expected_code", [("en", "en-IN"), ("hi", "hi-IN")])
def test_ivr_script_bilingual(lang: str, expected_code: str) -> None:
    resp = client.post(
        "/api/ivr/script", json={"station_code": "JOD001", "language": lang}
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["speech_lang_code"] == expected_code
    assert len(data["segments"]) >= 5
    joined = " ".join(s["text"] for s in data["segments"])
    assert joined == data["full_transcript"]
    assert "JOD001" in data["full_transcript"]

    missing = client.post(
        "/api/ivr/script", json={"station_code": "NOPE01", "language": lang}
    )
    assert missing.status_code == 404
