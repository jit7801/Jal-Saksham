import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Droplets, Printer } from "lucide-react";
import { OutcomeBadge } from "../components/OutcomeBadge";
import { ErrorState, LoadingState } from "../components/LoadingAndError";
import { useLanguage } from "../i18n/LanguageContext";
import { fetchStationScreening, OfflineUnavailableError } from "../services/apiClient";
import type { StationScreeningResponse } from "../types/api";

export const StationReportPage: React.FC = () => {
  const { stationCode = "" } = useParams<{ stationCode: string }>();
  const { language, t } = useLanguage();
  const [screening, setScreening] = useState<StationScreeningResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    if (!stationCode) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStationScreening(stationCode);
      setScreening(res.data);
    } catch (err) {
      if (err instanceof OfflineUnavailableError) {
        setError(t.stationProfile.stationUnavailableOffline);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load report");
      }
    } finally {
      setLoading(false);
    }
  }, [stationCode, t.stationProfile.stationUnavailableOffline]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  if (loading) return <LoadingState />;
  if (error || !screening) {
    return <ErrorState message={error ?? "Station not found"} onRetry={loadReport} />;
  }

  const { station, latest_campaign: latest } = screening;

  return (
    <div className="space-y-4">
      {/* Screen-only toolbar hidden during A4 print */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/stations/${station.station_code}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C5C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.report.backToStation}</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          data-testid="trigger-print-btn"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A3642] cursor-pointer"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>{t.report.printButton}</span>
        </button>
      </div>

      {/* Printable One-Page A4 Sheet */}
      <article
        data-testid="a4-report-sheet"
        className="print-only-sheet mx-auto max-w-[210mm] rounded-2xl border border-slate-300 bg-white p-6 sm:p-8 shadow-sm text-slate-900 space-y-4"
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-4 border-b-2 border-[#0F4C5C] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F4C5C] text-white shrink-0">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#0F4C5C] leading-tight">
                {t.report.title}
              </h1>
              <p className="text-xs text-slate-600">{t.report.subtitle}</p>
            </div>
          </div>
          <div className="text-right text-xs text-slate-600 shrink-0">
            <div className="font-bold text-slate-900 text-sm">{station.station_code}</div>
            <div>
              {t.stationProfile.sourceAttribution}: {station.source}
            </div>
          </div>
        </header>

        {/* Bilingual Demo Disclaimer */}
        <div className="rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          {station.demo_disclaimer_en} • {station.demo_disclaimer_hi}
        </div>

        {/* Station Identity */}
        <section className="avoid-break rounded-lg border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {station.name_en} / {station.name_hi}
              </h2>
              <p className="text-xs text-slate-600">
                {language === "hi"
                  ? station.location_description_hi
                  : station.location_description_en}
              </p>
            </div>
            <OutcomeBadge outcome={station.overall_outcome} size="sm" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs border-t border-slate-200 pt-2">
            <div>
              <span className="text-slate-500">{t.stationProfile.districtLabel}: </span>
              <strong>
                {station.district_en} ({station.district_hi})
              </strong>
            </div>
            <div>
              <span className="text-slate-500">{t.stationProfile.latestSampleDate}: </span>
              <strong className="tabular-nums">{station.latest_sample_date ?? "N/A"}</strong>
            </div>
            <div>
              <span className="text-slate-500">{t.stationProfile.aquiferLabel}: </span>
              <strong>{station.aquifer_type}</strong>
            </div>
            <div>
              <span className="text-slate-500">{t.stationProfile.coordinatesLabel}: </span>
              <strong className="tabular-nums">
                {station.latitude.toFixed(3)}°N, {station.longitude.toFixed(3)}°E
              </strong>
            </div>
          </div>
        </section>

        {/* Latest Readings Table */}
        <section className="avoid-break space-y-1.5">
          <h3 className="text-sm font-bold text-[#0F4C5C]">{t.report.latestResultsTable}</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#0F4C5C] text-white text-left">
                  <th className="px-2.5 py-2 font-semibold">{t.report.colParameter}</th>
                  <th className="px-2.5 py-2 font-semibold">{t.report.colValue}</th>
                  <th className="px-2.5 py-2 font-semibold">{t.report.colReference}</th>
                  <th className="px-2.5 py-2 font-semibold">{t.report.colOutcome}</th>
                  <th className="px-2.5 py-2 font-semibold">{t.report.colCitation}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(latest?.parameters ?? []).map((p) => (
                  <tr key={p.parameter_key} className="align-top">
                    <td className="px-2.5 py-2 font-semibold">
                      {p.display_name_en} / {p.display_name_hi}
                    </td>
                    <td className="px-2.5 py-2 tabular-nums">
                      {p.measured_value !== null
                        ? `${p.measured_value} ${p.unit ?? ""}`
                        : t.stationProfile.notRecorded}
                    </td>
                    <td className="px-2.5 py-2">
                      {language === "hi" ? p.applicable_reference_hi : p.applicable_reference_en}
                    </td>
                    <td className="px-2.5 py-2 font-semibold">{t.outcomes[p.outcome]}</td>
                    <td className="px-2.5 py-2 text-slate-600">{p.reference_citation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bilingual Explanations */}
        <section className="avoid-break space-y-1.5">
          <h3 className="text-sm font-bold text-[#0F4C5C]">{t.report.explanationsTitle}</h3>
          <div className="space-y-1.5 text-[11px] leading-snug">
            {(latest?.parameters ?? []).map((p) => (
              <div
                key={p.parameter_key}
                className="rounded border border-slate-200 bg-slate-50/40 px-2.5 py-1.5"
              >
                <p className="text-slate-900">
                  <strong>{p.display_name_en}:</strong> {p.explanation_en}
                </p>
                <p className="text-slate-700 mt-0.5">
                  <strong>{p.display_name_hi}:</strong> {p.explanation_hi}
                </p>
              </div>
            ))}
          </div>
        </section>

        <footer className="border-t border-slate-200 pt-2 text-[11px] text-slate-600 flex flex-wrap justify-between gap-2">
          <span>{t.report.methodologyNote}</span>
          <span>
            {t.stationProfile.sourceAttribution}: {station.source} • {station.demo_disclaimer_en}
          </span>
        </footer>
      </article>
    </div>
  );
};
