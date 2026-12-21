import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CloudOff,
  FileText,
  Layers,
  MapPin,
  Ruler,
  ShieldCheck,
} from "lucide-react";
import { OutcomeBadge } from "../components/OutcomeBadge";
import { ErrorState, LoadingState } from "../components/LoadingAndError";
import { formatSyncTimestamp } from "../components/Layout";
import { StationTrendChart } from "../features/stations/StationTrendChart";
import { useLanguage } from "../i18n/LanguageContext";
import {
  fetchStationHistory,
  fetchStationScreening,
  OfflineUnavailableError,
} from "../services/apiClient";
import type {
  StationScreeningHistoryResponse,
  StationScreeningResponse,
} from "../types/api";

export const StationProfilePage: React.FC = () => {
  const { stationCode = "" } = useParams<{ stationCode: string }>();
  const { language, t } = useLanguage();
  const [screening, setScreening] = useState<StationScreeningResponse | null>(null);
  const [history, setHistory] = useState<StationScreeningHistoryResponse | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStation = useCallback(async () => {
    if (!stationCode) return;
    setLoading(true);
    setError(null);
    try {
      const [scrRes, histRes] = await Promise.all([
        fetchStationScreening(stationCode),
        fetchStationHistory(stationCode),
      ]);
      setScreening(scrRes.data);
      setHistory(histRes.data);
      setFromCache(scrRes.fromCache || histRes.fromCache);
      setCachedAt(scrRes.cachedAt ?? histRes.cachedAt);
    } catch (err) {
      if (err instanceof OfflineUnavailableError) {
        setError(t.stationProfile.stationUnavailableOffline);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load station");
      }
    } finally {
      setLoading(false);
    }
  }, [stationCode, t.stationProfile.stationUnavailableOffline]);

  useEffect(() => {
    loadStation();
  }, [loadStation]);

  if (loading) {
    return <LoadingState />;
  }

  if (error || !screening) {
    return <ErrorState message={error ?? "Station not found"} onRetry={loadStation} />;
  }

  const { station, latest_campaign: latest } = screening;
  const seasonLabel =
    station.latest_season === "pre_monsoon"
      ? t.seasons.pre_monsoon
      : station.latest_season === "post_monsoon"
      ? t.seasons.post_monsoon
      : station.latest_season ?? "N/A";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C5C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.stationProfile.backToDashboard}</span>
        </Link>

        <Link
          to={`/stations/${station.station_code}/report`}
          data-testid="print-report-link"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A3642] transition-colors"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>{t.stationProfile.printReport}</span>
        </Link>
      </div>

      {fromCache && (
        <div
          role="status"
          data-testid="station-cached-notice"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950"
        >
          <div className="flex items-center gap-2">
            <CloudOff className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span className="font-medium">{t.stationProfile.cachedSnapshotNotice}</span>
          </div>
          <span className="font-semibold">
            {t.status.lastSynced}: {formatSyncTimestamp(cachedAt, language) ?? t.status.neverSynced}
          </span>
        </div>
      )}

      {/* Station Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-teal-900/10 px-2.5 py-1 text-xs font-bold tracking-wider text-[#0F4C5C]">
                {station.station_code}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {t.stationProfile.sourceAttribution}: {station.source}
              </span>
              {fromCache && (
                <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
                  {t.status.cachedBadge}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2A30]">
              {language === "hi" ? station.name_hi : station.name_en}
            </h1>
            <p className="text-sm text-slate-600">
              {language === "hi"
                ? station.location_description_hi
                : station.location_description_en}
            </p>
          </div>

          <div className="lg:text-right space-y-1.5 shrink-0">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t.stationProfile.overallOutcome}
            </span>
            <OutcomeBadge outcome={station.overall_outcome} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 border-t border-slate-100 pt-4 text-xs sm:text-sm">
          <div>
            <span className="text-slate-500 flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              {t.stationProfile.districtLabel}
            </span>
            <p className="mt-0.5 font-semibold text-slate-900">
              {language === "hi" ? station.district_hi : station.district_en} (
              {language === "hi" ? station.block_hi : station.block_en})
            </p>
          </div>
          <div>
            <span className="text-slate-500 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              {t.stationProfile.latestSampleDate}
            </span>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {station.latest_sample_date ?? "N/A"} ({seasonLabel})
            </p>
          </div>
          <div>
            <span className="text-slate-500 flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              {t.stationProfile.aquiferLabel}
            </span>
            <p className="mt-0.5 font-semibold text-slate-900">{station.aquifer_type}</p>
          </div>
          <div>
            <span className="text-slate-500 flex items-center gap-1">
              <Ruler className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              {t.stationProfile.depthLabel}
            </span>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {station.well_depth_m} m
            </p>
          </div>
          <div>
            <span className="text-slate-500 block">{t.stationProfile.coordinatesLabel}</span>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {station.latitude.toFixed(3)}°N, {station.longitude.toFixed(3)}°E
            </p>
          </div>
        </div>
      </section>

      {/* Parameter-wise Screening Results */}
      <section className="space-y-3">
        <h2 className="text-lg sm:text-xl font-bold text-[#0F2A30]">
          {t.stationProfile.parameterResultsTitle}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(latest?.parameters ?? []).map((param) => {
            const name = language === "hi" ? param.display_name_hi : param.display_name_en;
            const reference =
              language === "hi"
                ? param.applicable_reference_hi
                : param.applicable_reference_en;
            const explanation =
              language === "hi" ? param.explanation_hi : param.explanation_en;

            return (
              <article
                key={param.parameter_key}
                data-testid={`param-card-${param.parameter_key}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{name}</h3>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {t.stationProfile.latestSampleDate}: {param.sample_date} •{" "}
                        {t.stationProfile.sourceAttribution}: {param.source}
                      </p>
                    </div>
                    <OutcomeBadge outcome={param.outcome} size="sm" />
                  </div>

                  <div className="flex items-baseline gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-200/70">
                    <span className="text-xs font-medium text-slate-500">
                      {t.stationProfile.measuredValue}:
                    </span>
                    {param.measured_value !== null ? (
                      <span className="text-2xl font-bold tabular-nums text-[#0F2A30]">
                        {param.measured_value}{" "}
                        <span className="text-sm font-semibold text-slate-600">
                          {param.unit}
                        </span>
                      </span>
                    ) : (
                      <span className="text-sm font-semibold text-slate-600">
                        {t.stationProfile.notRecorded}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-800 leading-relaxed">{explanation}</p>

                  {param.review_reason && (
                    <div className="rounded-lg bg-violet-50 border border-violet-200 px-3 py-1.5 text-xs text-violet-900">
                      <strong>{t.stationProfile.reviewReasonLabel}:</strong>{" "}
                      {param.review_reason}
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3 text-xs text-slate-600 space-y-1">
                  <div>
                    <span className="font-semibold text-slate-700">
                      {t.stationProfile.referenceLimit}:{" "}
                    </span>
                    <span>{reference}</span>
                  </div>
                  <div className="flex items-start gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>{t.stationProfile.citationLabel}:</strong>{" "}
                      {param.reference_citation}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Historical Seasonal Trend Chart */}
      {history && <StationTrendChart campaigns={history.campaigns} />}
    </div>
  );
};
