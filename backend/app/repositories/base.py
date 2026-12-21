"""Repository interface for station and reading data access.

Keeping this abstraction separate from JSON/SQLite storage allows future migration
to PostgreSQL + PostGIS or Supabase without changing the screening engine or API routes.
"""

from abc import ABC, abstractmethod
from typing import Optional
from app.models.domain import StationRecord


class StationRepository(ABC):
    """Abstract repository interface for monitoring stations."""

    @abstractmethod
    def list_stations(self, district: Optional[str] = None) -> list[StationRecord]:
        """Return all stations, optionally filtered by district name (case-insensitive)."""

    @abstractmethod
    def get_station(self, station_code: str) -> Optional[StationRecord]:
        """Return a single station by code (case-insensitive) or None."""

    @abstractmethod
    def list_districts(self) -> list[tuple[str, str]]:
        """Return unique (district_en, district_hi) pairs sorted alphabetically."""
