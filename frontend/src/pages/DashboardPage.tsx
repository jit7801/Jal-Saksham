import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CloudOff,
  FileText,
  FilterX,
  MapPin,
  Search,
  Waves,
} from "lucide-react";
import { ALL_OUTCOMES, OUTCOME_STYLES } from "../components/OutcomeTheme";
import { OutcomeBadge, OutcomeIcon } from "../components/OutcomeBadge";
import { ErrorState, LoadingState } from "../components/LoadingAndError";
import { formatSyncTimestamp } from "../components/Layout";
import { StationMap } from "../features/map/StationMap";
import { useLanguage } from "../i18n/LanguageContext";
import { fetchDistricts, fetchStations } from "../services/apiClient";
import type { DistrictSummary, ScreeningOutcome, StationSummary } from "../types/api";

export const DashboardPage: React.FC = () => {
  const { language, t } = useLanguage();
  const [stations, setStations] = useState<StationSummary[]>([]);
  const [districts, setDistricts] = useState<DistrictSummary[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>("All");
  const [selectedOutcome, setSelectedOutcome] = useState<ScreeningOutcome | "">("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedStation, setSelectedStation] = useState<StationSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState<boolean>(false);
  const [cachedAt, setCachedAt] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [stRes, distRes] = await Promise.all([
        fetchStations(),
        fetchDistricts(),
      ]);
      setStations(stRes.data);
      setDistricts(distRes.data);
      setFromCache(stRes.fromCache || distRes.fromCache);
      setCachedAt(stRes.cachedAt ?? distRes.cachedAt);
      if (stRes.data.length > 0) {
        setSelectedStation((prev) => {
          if (prev) {
            return stRes.data.find((s) => s.station_code === prev.station_code) ?? stRes.data[0];
          }
          return stRes.data[0];
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load stations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredStations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stations.filter((s) => {
      if (selectedDistrict !== "All" && s.district_en !== selectedDistrict) {
        return false;
      }
      if (selectedOutcome && s.overall_outcome !== selectedOutcome) {
        return false;
      }
      if (q) {
        const hit =
          s.station_code.toLowerCase().includes(q) ||
          s.name_en.toLowerCase().includes(q) ||
          s.name_hi.toLowerCase().includes(q) ||
          s.district_en.toLowerCase().includes(q) ||
          s.district_hi.toLowerCase().includes(q) ||
          s.block_en.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [stations, selectedDistrict, selectedOutcome, searchQuery]);

  // Ensure selected station stays aligned with filtered set if current selection disappears
  useEffect(() => {
    if (
      filteredStations.length > 0 &&
      (!selectedStation ||
        !filteredStations.some((s) => s.station_code === selectedStation.station_code))
    ) {
      setSelectedStation(filteredStations[0]);
    } else if (filteredStations.length === 0) {
      setSelectedStation(null);
    }
  }, [filteredStations, selectedStation]);

  const outcomeCounts = useMemo(() => {
    const counts: Record<ScreeningOutcome, number> = {
      "Within Acceptable Limit": 0,
      "Above Acceptable but Within Permissible": 0,
      "Above Permissible Limit": 0,
      "Not Assessed": 0,
      "Data Needs Review": 0,
    };
    const scope =
      selectedDistrict === "All"
        ? stations
        : stations.filter((s) => s.district_en === selectedDistrict);
    for (const s of scope) {
      counts[s.overall_outcome] += 1;
    }
    return { total: scope.length, counts };
  }, [stations, selectedDistrict]);

  const resetFilters = () => {
    setSelectedDistrict("All");
    setSelectedOutcome("");
    setSearchQuery("");
  };

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadData} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2A30]">
            {t.dashboard.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">{t.dashboard.subtitle}</p>
        </div>
      </div>

      {fromCache && (
        <div
          role="status"
          data-testid="dashboard-cached-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950"
        >
          <div className="flex items-center gap-2">
            <CloudOff className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span className="font-medium">{t.dashboard.offlineCachedNotice}</span>
          </div>
          <span className="font-semibold">
            {t.status.lastSynced}: {formatSyncTimestamp(cachedAt, language) ?? t.status.neverSynced}
          </span>
        </div>
      )}

      {/* KPI Summary Grid */}
      <section aria-label="Screening outcome summary" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setSelectedOutcome("")}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            selectedOutcome === ""
              ? "border-[#0F4C5C] bg-[#0F4C5C] text-white shadow-sm"
              : "border-slate-200 bg-white text-[#0F2A30] hover:border-teal-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium opacity-85">
              {t.dashboard.totalStations}
            </span>
            <Waves className="h-4 w-4 opacity-80" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums">{outcomeCounts.total}</p>
        </button>

        {ALL_OUTCOMES.map((outcome) => {
          const style = OUTCOME_STYLES[outcome];
          const isSelected = selectedOutcome === outcome;
          return (
            <button
              key={outcome}
              type="button"
              onClick={() => setSelectedOutcome(isSelected ? "" : outcome)}
              className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                isSelected
                  ? `${style.bgClass} ${style.borderClass} ring-2 ring-offset-1 ring-[#0F4C5C]`
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="text-xs font-medium text-slate-700 leading-tight line-clamp-2">
                  {t.outcomes[outcome]}
                </span>
                <span
                  className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${style.bgClass} ${style.textClass}`}
                >
                  <OutcomeIcon outcome={outcome} className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0F2A30]">
                {outcomeCounts.counts[outcome]}
              </p>
            </button>
          );
        })}
      </section>

      {/* Filters & Search Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5">
            <label htmlFor="station-search" className="block text-xs font-semibold text-slate-600 mb-1">
              {t.dashboard.stationsListTitle}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="station-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.dashboard.searchPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="district-select" className="block text-xs font-semibold text-slate-600 mb-1">
              {t.dashboard.districtFilter}
            </label>
            <select
              id="district-select"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
            >
              <option value="All">{t.dashboard.allDistricts}</option>
              {districts.map((d) => (
                <option key={d.district_en} value={d.district_en}>
                  {language === "hi" ? d.district_hi : d.district_en} ({d.station_count})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="outcome-select" className="block text-xs font-semibold text-slate-600 mb-1">
              {t.dashboard.outcomeFilter}
            </label>
            <select
              id="outcome-select"
              value={selectedOutcome}
              onChange={(e) => setSelectedOutcome(e.target.value as ScreeningOutcome | "")}
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
            >
              <option value="">{t.dashboard.allOutcomes}</option>
              {ALL_OUTCOMES.map((outcome) => (
                <option key={outcome} value={outcome}>
                  {t.outcomes[outcome]}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={resetFilters}
              title={t.dashboard.clearFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <FilterX className="h-4 w-4" aria-hidden="true" />
              <span className="lg:hidden">{t.dashboard.clearFilters}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Map + Selected Station Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <div>
              <h2 className="text-lg font-bold text-[#0F2A30]">{t.dashboard.mapTitle}</h2>
              <p className="text-xs sm:text-sm text-slate-600">{t.dashboard.mapSubtitle}</p>
            </div>
          </div>

          <StationMap
            stations={filteredStations}
            selectedStationCode={selectedStation?.station_code ?? null}
            onSelectStation={setSelectedStation}
          />

          {/* 5-Outcome Legend */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
              {t.dashboard.legendTitle}
            </p>
            <div className="flex flex-wrap gap-3">
              {ALL_OUTCOMES.map((outcome) => {
                const style = OUTCOME_STYLES[outcome];
                return (
                  <div key={outcome} className="flex items-center gap-1.5 text-xs text-slate-800">
                    <span
                      className="h-3 w-3 rounded-full border border-white shadow-xs shrink-0"
                      style={{ backgroundColor: style.hex }}
                      aria-hidden="true"
                    />
                    <span className="font-medium">{t.outcomes[outcome]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Station Summary Panel */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[#0F2A30]">
            {t.dashboard.selectedStation}
          </h2>

          {!selectedStation ? (
            <p className="text-sm text-slate-600">{t.dashboard.clickMarkerHint}</p>
          ) : (
            <div className="space-y-4" data-testid="selected-station-summary">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-md bg-teal-900/10 px-2 py-0.5 text-xs font-bold tracking-wide text-[#0F4C5C]">
                    {selectedStation.station_code}
                  </span>
                  <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                    {language === "hi" ? selectedStation.name_hi : selectedStation.name_en}
                  </h3>
                  <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>
                      {language === "hi"
                        ? `${selectedStation.district_hi} • ${selectedStation.block_hi}`
                        : `${selectedStation.district_en} • ${selectedStation.block_en}`}
                    </span>
                  </p>
                </div>
              </div>

              <div>
                <OutcomeBadge outcome={selectedStation.overall_outcome} />
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {t.outcomeDescriptions[selectedStation.overall_outcome]}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 border border-slate-200/70 text-xs">
                <div>
                  <span className="text-slate-500 block">{t.dashboard.latestSample}</span>
                  <span className="mt-0.5 font-semibold text-slate-900 flex items-center gap-1 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                    {selectedStation.latest_sample_date ?? "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t.dashboard.sourceLabel}</span>
                  <span className="mt-0.5 font-semibold text-slate-900 block">
                    {selectedStation.source}
                  </span>
                </div>
                {selectedStation.worst_parameter_key && (
                  <div className="col-span-2 pt-1 border-t border-slate-200/70">
                    <span className="text-slate-500">{t.dashboard.worstParameter}: </span>
                    <span className="font-semibold text-slate-900">
                      {t.parameters[
                        selectedStation.worst_parameter_key as keyof typeof t.parameters
                      ] ?? selectedStation.worst_parameter_key}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Link
                  to={`/stations/${selectedStation.station_code}`}
                  data-testid="open-station-profile-link"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3642] transition-colors"
                >
                  <span>{t.dashboard.openProfile}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to={`/stations/${selectedStation.station_code}/report`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <FileText className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  <span>{t.dashboard.openReport}</span>
                </Link>
              </div>
            </div>
          )}
        </aside>
      </section>

      {/* Station Cards List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F2A30]">
            {t.dashboard.stationsListTitle} ({filteredStations.length})
          </h2>
        </div>

        {filteredStations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            {t.dashboard.noStationsMatch}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStations.map((station) => {
              const isSelected = selectedStation?.station_code === station.station_code;
              return (
                <div
                  key={station.station_code}
                  className={`rounded-2xl border bg-white p-4 shadow-xs transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? "border-[#0F4C5C] ring-1 ring-[#0F4C5C]"
                      : "border-slate-200 hover:border-teal-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-teal-900/10 px-2 py-0.5 text-xs font-bold text-[#0F4C5C]">
                        {station.station_code}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {station.latest_sample_date ?? "N/A"}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {language === "hi" ? station.name_hi : station.name_en}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {language === "hi"
                        ? `${station.district_hi} • ${station.block_hi}`
                        : `${station.district_en} • ${station.block_en}`}
                    </p>
                    <div className="mt-3">
                      <OutcomeBadge outcome={station.overall_outcome} size="sm" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-500">
                      {t.dashboard.sourceLabel}: <strong className="text-slate-700">{station.source}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedStation(station)}
                        className="font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                      >
                        {t.dashboard.focusOnMap}
                      </button>
                      <Link
                        to={`/stations/${station.station_code}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#0F4C5C] hover:underline"
                      >
                        <span>{t.dashboard.openProfile}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
