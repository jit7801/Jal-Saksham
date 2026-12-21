import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  PhoneCall,
  Play,
  RefreshCw,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { OutcomeBadge } from "../components/OutcomeBadge";
import { ErrorState, LoadingState } from "../components/LoadingAndError";
import { useLanguage } from "../i18n/LanguageContext";
import { useOfflineSync } from "../hooks/useOfflineSync";
import { fetchIvrScript, fetchStations } from "../services/apiClient";
import type { IVRResponse, Language, StationSummary } from "../types/api";

export const IvrSimulatorPage: React.FC = () => {
  const { language: globalLang, t } = useLanguage();
  const { isOnline } = useOfflineSync();

  const [ivrLang, setIvrLang] = useState<Language>(globalLang);
  const [stations, setStations] = useState<StationSummary[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>("All");
  const [selectedCode, setSelectedCode] = useState<string>("JOD001");
  const [script, setScript] = useState<IVRResponse | null>(null);
  const [loadingStations, setLoadingStations] = useState(true);
  const [loadingScript, setLoadingScript] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Web Speech API state
  const speechSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Sync IVR language when user toggles global app language
  useEffect(() => {
    setIvrLang(globalLang);
  }, [globalLang]);

  useEffect(() => {
    if (!speechSupported) return;
    const updateVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    updateVoices();
    window.speechSynthesis.addEventListener("voiceschanged", updateVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", updateVoices);
      window.speechSynthesis.cancel();
    };
  }, [speechSupported]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchStations();
        if (!active) return;
        setStations(res.data);
        if (res.data.length > 0 && !res.data.some((s) => s.station_code === "JOD001")) {
          setSelectedCode(res.data[0].station_code);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load stations");
      } finally {
        if (active) setLoadingStations(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const districtList = useMemo(() => {
    const map = new Map<string, string>();
    for (const st of stations) {
      map.set(st.district_en, st.district_hi);
    }
    return Array.from(map.entries());
  }, [stations]);

  const filteredStations = useMemo(() => {
    if (selectedDistrict === "All") return stations;
    return stations.filter((s) => s.district_en === selectedDistrict);
  }, [stations, selectedDistrict]);

  useEffect(() => {
    if (
      filteredStations.length > 0 &&
      !filteredStations.some((s) => s.station_code === selectedCode)
    ) {
      setSelectedCode(filteredStations[0].station_code);
    }
  }, [filteredStations, selectedCode]);

  const loadScript = useCallback(async () => {
    if (!selectedCode) return;
    setLoadingScript(true);
    setError(null);
    if (speechSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    try {
      const res = await fetchIvrScript(selectedCode, ivrLang);
      setScript(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.ivr.offlineWarning);
      setScript(null);
    } finally {
      setLoadingScript(false);
    }
  }, [selectedCode, ivrLang, speechSupported, t.ivr.offlineWarning]);

  useEffect(() => {
    loadScript();
  }, [loadScript]);

  const matchingVoice = useMemo(() => {
    if (!speechSupported || voices.length === 0) return null;
    const targetPrefix = ivrLang === "hi" ? "hi" : "en";
    return (
      voices.find((v) => v.lang.toLowerCase() === (ivrLang === "hi" ? "hi-in" : "en-in")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ??
      null
    );
  }, [speechSupported, voices, ivrLang]);

  const handlePlay = () => {
    if (!speechSupported || !script) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(script.full_transcript);
    utterance.lang = script.speech_lang_code;
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }
    utterance.rate = 0.96;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleStop = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  if (loadingStations) {
    return <LoadingState />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2A30]">{t.ivr.title}</h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">{t.ivr.subtitle}</p>
      </div>

      <div
        role="note"
        className="flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-xs sm:text-sm text-teal-950"
      >
        <PhoneCall className="h-4 w-4 shrink-0 text-[#0F4C5C]" aria-hidden="true" />
        <span className="font-medium">{t.ivr.simulatedBanner}</span>
      </div>

      {!isOnline && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t.ivr.offlineWarning}</span>
        </div>
      )}

      {!speechSupported ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950"
        >
          <VolumeX className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t.ivr.speechUnsupported}</span>
        </div>
      ) : (
        voices.length > 0 &&
        !matchingVoice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950"
          >
            <Volume2 className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>{t.ivr.voiceUnavailable}</span>
          </div>
        )
      )}

      {/* Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ivr-lang" className="block text-xs font-semibold text-slate-600 mb-1">
              {t.ivr.languageLabel}
            </label>
            <select
              id="ivr-lang"
              value={ivrLang}
              onChange={(e) => setIvrLang(e.target.value as Language)}
              data-testid="ivr-lang-select"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F4C5C] focus:bg-white focus:outline-none"
            >
              <option value="en">English (en-IN)</option>
              <option value="hi">हिंदी (hi-IN)</option>
            </select>
          </div>

          <div>
            <label htmlFor="ivr-district" className="block text-xs font-semibold text-slate-600 mb-1">
              {t.ivr.districtLabel}
            </label>
            <select
              id="ivr-district"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              data-testid="ivr-district-select"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F4C5C] focus:bg-white focus:outline-none"
            >
              <option value="All">{t.dashboard.allDistricts}</option>
              {districtList.map(([en, hi]) => (
                <option key={en} value={en}>
                  {ivrLang === "hi" ? hi : en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ivr-station" className="block text-xs font-semibold text-slate-600 mb-1">
              {t.ivr.stationLabel}
            </label>
            <select
              id="ivr-station"
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              data-testid="ivr-station-select"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F4C5C] focus:bg-white focus:outline-none"
            >
              {filteredStations.map((st) => (
                <option key={st.station_code} value={st.station_code}>
                  {st.station_code} — {ivrLang === "hi" ? st.name_hi : st.name_en}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={handlePlay}
            disabled={!speechSupported || !script || loadingScript}
            data-testid="ivr-play-btn"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3642] disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{t.ivr.playButton}</span>
          </button>

          <button
            type="button"
            onClick={handleStop}
            disabled={!speechSupported || !isSpeaking}
            data-testid="ivr-stop-btn"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            <Square className="h-4 w-4" aria-hidden="true" />
            <span>{t.ivr.stopButton}</span>
          </button>

          <button
            type="button"
            onClick={loadScript}
            disabled={loadingScript}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loadingScript ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{t.ivr.refreshScript}</span>
          </button>

          <div className="ml-auto flex items-center gap-2 text-xs font-semibold">
            <Volume2
              className={`h-4 w-4 ${isSpeaking ? "text-teal-700 animate-pulse" : "text-slate-400"}`}
              aria-hidden="true"
            />
            <span data-testid="ivr-playback-status" className={isSpeaking ? "text-teal-800" : "text-slate-600"}>
              {isSpeaking ? t.ivr.speakingNow : t.ivr.readyToPlay}
            </span>
          </div>
        </div>
      </section>

      {error && <ErrorState message={error} onRetry={loadScript} />}

      {/* Synchronized Transcript */}
      {script && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-lg font-bold text-[#0F2A30]">{t.ivr.transcriptTitle}</h2>
              <p className="text-xs text-slate-500">
                {script.station_code} • {script.station_name} ({script.district}) •{" "}
                {script.speech_lang_code}
              </p>
            </div>
            <OutcomeBadge outcome={script.overall_outcome} size="sm" />
          </div>

          <div className="space-y-2.5" data-testid="ivr-segments">
            {script.segments.map((seg, idx) => (
              <div
                key={seg.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3"
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C5C] mb-1">
                  {idx + 1}. {seg.label}
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">{seg.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
