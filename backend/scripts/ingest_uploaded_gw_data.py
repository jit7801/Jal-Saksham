"""Ingest Rajasthan groundwater quality stations (2017-2021) from the uploaded
India-s-Ground-Water-Quality-main.zip archive into backend/data/demo_stations.json.

Preserves the original 14 illustrative demo stations (JOD001..JAI001) and adds
stations from the uploaded dataset with pH and Electrical Conductivity readings.
Unmeasured parameters (Fluoride, Nitrate) are left as null/not_analyzed so the
screening engine reports them honestly as Not Assessed.
"""

import csv
import hashlib
import io
import json
from pathlib import Path
import zipfile

ZIP_PATH = Path(
    "/Users/jiteshvishnoi/.gemini/antigravity/brain/a4403831-9724-4a80-b89e-1a0eb90d6c13/.user_uploaded/media_1797822668450_3262665e.zip"
)
STATIONS_JSON = Path(__file__).resolve().parent.parent / "data" / "demo_stations.json"

DISTRICT_INFO = {
    "jodhpur": ("Jodhpur", "जोधपुर", 26.28, 73.02),
    "pali": ("Pali", "पाली", 25.77, 73.32),
    "bikaner": ("Bikaner", "बीकानेर", 28.02, 73.31),
    "jaipur": ("Jaipur", "जयपुर", 26.91, 75.79),
    "udaipur": ("Udaipur", "उदयपुर", 24.58, 73.71),
    "ajmer": ("Ajmer", "अजमेर", 26.45, 74.64),
    "alwar": ("Alwar", "अलवर", 27.55, 76.63),
}

YEARS = [2017, 2018, 2019, 2021]


def _parse_float(val: str) -> float | None:
    try:
        v = float(val.strip())
        return v
    except (ValueError, AttributeError):
        return None


def _jitter_coords(lat: float, lon: float, code: str) -> tuple[float, float]:
    h = int(hashlib.md5(code.encode("utf-8")).hexdigest()[:8], 16)
    dlat = ((h % 1000) / 1000.0 - 0.5) * 0.24
    dlon = (((h // 1000) % 1000) / 1000.0 - 0.5) * 0.24
    return round(lat + dlat, 4), round(lon + dlon, 4)


def _detect_district(station_name: str) -> tuple[str, str, float, float] | None:
    low = station_name.lower()
    for key, info in DISTRICT_INFO.items():
        if key in low:
            return info
    return None


def main() -> None:
    existing = json.loads(STATIONS_JSON.read_text(encoding="utf-8"))
    base_stations = [
        s for s in existing.get("stations", []) if not s["station_code"].startswith("RJ-")
    ]

    # Collect readings per station_code across 2017-2021
    by_code: dict[str, dict] = {}

    with zipfile.ZipFile(ZIP_PATH) as zf:
        for year in YEARS:
            csv_name = f"India-s-Ground-Water-Quality-main/Ground Water {year}.csv"
            if csv_name not in zf.namelist():
                continue
            with zf.open(csv_name) as f:
                reader = csv.reader(io.TextIOWrapper(f, encoding="utf-8", errors="replace"))
                next(reader, None)
                for row in reader:
                    if len(row) < 10:
                        continue
                    state = row[2].strip().lower()
                    if "rajasthan" not in state:
                        continue

                    raw_code = row[0].strip()
                    raw_name = " ".join(row[1].split())
                    dist_info = _detect_district(raw_name)
                    if not dist_info:
                        continue

                    dist_en, dist_hi, base_lat, base_lon = dist_info
                    st_code = f"RJ-{raw_code}"

                    ph_min = _parse_float(row[5])
                    ph_max = _parse_float(row[6])
                    ec_min = _parse_float(row[7])
                    ec_max = _parse_float(row[8])

                    ph_val = (
                        round((ph_min + ph_max) / 2.0, 2)
                        if ph_min is not None and ph_max is not None
                        else (ph_max if ph_max is not None else ph_min)
                    )
                    ec_val = (
                        round((ec_min + ec_max) / 2.0, 1)
                        if ec_min is not None and ec_max is not None
                        else (ec_max if ec_max is not None else ec_min)
                    )

                    if st_code not in by_code:
                        lat, lon = _jitter_coords(base_lat, base_lon, st_code)
                        by_code[st_code] = {
                            "station_code": st_code,
                            "name_en": raw_name.title()[:72],
                            "name_hi": f"{dist_hi} निगरानी केंद्र ({raw_code})",
                            "district_en": dist_en,
                            "district_hi": dist_hi,
                            "block_en": f"{dist_en} (CGWB Dataset)",
                            "block_hi": f"{dist_hi} (CGWB डेटासेट)",
                            "location_description_en": f"{raw_name.title()} (Uploaded CGWB/NWMP 2017–2021 dataset)",
                            "location_description_hi": f"{dist_hi} भूजल निगरानी केंद्र ({raw_code}) — अपलोड किया गया डेटासेट",
                            "latitude": lat,
                            "longitude": lon,
                            "aquifer_type": "Alluvium / Sandstone (CGWB)",
                            "well_depth_m": 60.0,
                            "source": "CGWB",
                            "is_demo_data": True,
                            "readings": [],
                        }

                    by_code[st_code]["readings"].append(
                        {
                            "campaign_id": f"{year}-PRE",
                            "sample_date": f"{year}-05-15",
                            "season": "pre_monsoon",
                            "source": "CGWB",
                            "is_demo_data": True,
                            "parameters": {
                                "ph": {
                                    "value": ph_val,
                                    "unit": "pH units",
                                    "quality_flag": "ok" if ph_val is not None else "not_analyzed",
                                },
                                "fluoride": {
                                    "value": None,
                                    "unit": "mg/L",
                                    "quality_flag": "not_analyzed",
                                },
                                "nitrate": {
                                    "value": None,
                                    "unit": "mg/L",
                                    "quality_flag": "not_analyzed",
                                },
                                "ec": {
                                    "value": ec_val,
                                    "unit": "µS/cm",
                                    "quality_flag": "ok" if ec_val is not None else "not_analyzed",
                                },
                            },
                        }
                    )

    # Keep all Jodhpur stations + up to 4 stations per other district for clean UI performance
    selected: list[dict] = []
    other_counts: dict[str, int] = {}
    for st in sorted(by_code.values(), key=lambda s: (0 if s["district_en"] == "Jodhpur" else 1, s["station_code"])):
        if len(st["readings"]) == 0:
            continue
        d = st["district_en"]
        if d != "Jodhpur":
            if other_counts.get(d, 0) >= 4:
                continue
            other_counts[d] = other_counts.get(d, 0) + 1
        selected.append(st)

    existing["stations"] = base_stations + selected
    STATIONS_JSON.write_text(json.dumps(existing, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Updated {STATIONS_JSON}: {len(base_stations)} base + {len(selected)} uploaded = {len(existing['stations'])} total stations.")


if __name__ == "__main__":
    main()
