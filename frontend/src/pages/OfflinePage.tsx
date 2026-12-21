import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  CloudOff,
  Download,
  HardDrive,
  RefreshCw,
  Smartphone,
  Trash2,
  Wifi,
  WifiOff,
  AlertTriangle,
} from "lucide-react";
import { formatSyncTimestamp } from "../components/Layout";
import { useLanguage } from "../i18n/LanguageContext";
import { useOfflineSync } from "../hooks/useOfflineSync";
import { fetchDistricts } from "../services/apiClient";
import { getCachedStations } from "../services/offlineDb";
import type { DistrictSummary, StationSummary } from "../types/api";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DEFAULT_DISTRICTS: Array<{ en: string; hi: string }> = [
  { en: "Jodhpur", hi: "जोधपुर" },
  { en: "Barmer", hi: "बाड़मेर" },
  { en: "Nagaur", hi: "नागौर" },
  { en: "Pali", hi: "पाली" },
  { en: "Jaisalmer", hi: "जैसलमेर" },
];

export const OfflinePage: React.FC = () => {
  const { language, t } = useLanguage();
  const {
    isOnline,
    cachedDistricts,
    lastSyncedAt,
    isSyncing,
    syncDistrict,
    deleteDistrictCache,
  } = useOfflineSync();

  const [availableDistricts, setAvailableDistricts] = useState<DistrictSummary[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>("Jodhpur");
  const [cachedStations, setCachedStations] = useState<StationSummary[]>([]);
  const [syncNotice, setSyncNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [swReady, setSwReady] = useState<boolean>(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => setSwReady(false));
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  useEffect(() => {
    fetchDistricts()
      .then((res) => setAvailableDistricts(res.data))
      .catch(() => {
        // Fallback district names allow UI to remain clear even before first sync
      });
  }, []);

  useEffect(() => {
    // Load cached stations directly for quick offline browsing
    getCachedStations().then((res) => setCachedStations(res.stations));
  }, [cachedDistricts]);

  const handleDownloadDistrict = async (targetDistrict: string) => {
    setSyncNotice(null);
    try {
      await syncDistrict(targetDistrict);
      setSyncNotice({ type: "success", text: t.offline.syncSuccess });
    } catch {
      // Existing IndexedDB data is intentionally untouched on sync failure
      setSyncNotice({ type: "error", text: t.offline.syncFailedPreserved });
    }
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const districtOptions =
    availableDistricts.length > 0
      ? availableDistricts.map((d) => ({ en: d.district_en, hi: d.district_hi }))
      : DEFAULT_DISTRICTS;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2A30]">{t.offline.title}</h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">{t.offline.subtitle}</p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-[#0F2A30]">{t.offline.networkStatusTitle}</h2>

          <div className="flex flex-wrap items-center gap-2">
            {isOnline ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-300 px-3 py-1 text-xs font-semibold text-teal-900">
                <Wifi className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                {t.status.online}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-semibold text-amber-950">
                <WifiOff className="h-3.5 w-3.5 text-amber-800" aria-hidden="true" />
                {t.status.offlineBadge}
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700">
              <HardDrive className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
              {swReady ? t.offline.swActive : t.offline.swInactive}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600">
            <strong>{t.status.lastSynced}:</strong>{" "}
            <span data-testid="offline-page-last-synced">
              {formatSyncTimestamp(lastSyncedAt, language) ?? t.status.neverSynced}
            </span>
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#0F4C5C]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0F2A30]">{t.offline.installAppTitle}</h2>
          </div>

          {installPrompt ? (
            <div className="space-y-2.5">
              <p className="text-xs sm:text-sm text-slate-600">{t.offline.installAppReady}</p>
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A3642] cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t.offline.installButton}</span>
              </button>
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-600">{t.offline.installUnsupported}</p>
          )}
        </section>
      </div>

      {/* Download District Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F2A30]">{t.offline.downloadDistrictTitle}</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {t.offline.downloadDescription}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="sm:w-72">
            <label
              htmlFor="offline-district-select"
              className="block text-xs font-semibold text-slate-600 mb-1"
            >
              {t.offline.selectDistrict}
            </label>
            <select
              id="offline-district-select"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              data-testid="offline-district-select"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F4C5C] focus:bg-white focus:outline-none"
            >
              {districtOptions.map((d) => (
                <option key={d.en} value={d.en}>
                  {language === "hi" ? d.hi : d.en}
                </option>
              ))}
              <option value="All">{t.dashboard.allDistricts}</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => handleDownloadDistrict(selectedDistrict)}
            disabled={isSyncing}
            data-testid="download-district-btn"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F4C5C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3642] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{isSyncing ? t.offline.syncingButton : t.offline.downloadButton}</span>
          </button>
        </div>

        {syncNotice && (
          <div
            role="status"
            data-testid="sync-notice"
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
              syncNotice.type === "success"
                ? "border-teal-300 bg-teal-50 text-teal-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            {syncNotice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
            )}
            <span className="font-medium">{syncNotice.text}</span>
          </div>
        )}
      </section>

      {/* Cached Districts List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-bold text-[#0F2A30]">{t.offline.cachedDistrictsTitle}</h2>

        {cachedDistricts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
            <CloudOff className="mx-auto h-7 w-7 text-slate-400 mb-2" aria-hidden="true" />
            <p>{t.offline.noCachedDistricts}</p>
          </div>
        ) : (
          <div className="space-y-3" data-testid="cached-districts-list">
            {cachedDistricts.map((cd) => (
              <div
                key={cd.district_en}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {language === "hi" ? cd.district_hi : cd.district_en}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {cd.station_count} {t.offline.stationsCached} • {t.status.lastSynced}:{" "}
                    {formatSyncTimestamp(cd.synced_at, language)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadDistrict(cd.district_en)}
                    disabled={isSyncing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} aria-hidden="true" />
                    <span>{t.offline.syncNow}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDistrictCache(cd.district_en)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.offline.removeCache}</span>
                  </button>
                </div>
              </div>
            ))}

            {cachedStations.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  {t.offline.viewStations} ({cachedStations.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {cachedStations.map((st) => (
                    <Link
                      key={st.station_code}
                      to={`/stations/${st.station_code}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-1.5 text-xs font-semibold text-[#0F4C5C] hover:bg-teal-100"
                    >
                      <span>{st.station_code}</span>
                      <span className="text-slate-600 font-normal">
                        ({language === "hi" ? st.name_hi : st.name_en})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
