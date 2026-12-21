"""JSON-backed implementation of StationRepository."""

import json
from pathlib import Path
from typing import Optional
from app.models.domain import StationRecord
from app.repositories.base import StationRepository


class JsonStationRepository(StationRepository):
    """Loads seeded demo station data from a structured JSON file."""

    def __init__(self, data_path: Path) -> None:
        self.data_path = data_path
        self._stations: list[StationRecord] = []
        self._by_code: dict[str, StationRecord] = {}
        self._load()

    def _load(self) -> None:
        raw = json.loads(self.data_path.read_text(encoding="utf-8"))
        stations = [StationRecord.model_validate(item) for item in raw.get("stations", [])]
        # Ensure readings are sorted chronologically by sample_date
        for st in stations:
            st.readings.sort(key=lambda r: r.sample_date)
        self._stations = stations
        self._by_code = {st.station_code.upper(): st for st in stations}

    def list_stations(self, district: Optional[str] = None) -> list[StationRecord]:
        if not district or district.strip().lower() == "all":
            return list(self._stations)
        target = district.strip().lower()
        return [
            st
            for st in self._stations
            if st.district_en.lower() == target or st.district_hi == district.strip()
        ]

    def get_station(self, station_code: str) -> Optional[StationRecord]:
        return self._by_code.get(station_code.strip().upper())

    def list_districts(self) -> list[tuple[str, str]]:
        seen: dict[str, str] = {}
        for st in self._stations:
            seen[st.district_en] = st.district_hi
        # Put Jodhpur first as the primary focus district, then sort others alphabetically
        items = sorted(seen.items(), key=lambda pair: (0 if pair[0] == "Jodhpur" else 1, pair[0]))
        return items
