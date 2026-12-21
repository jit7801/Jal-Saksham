/**
 * Automatic static snapshot fallback for zero-config Vercel deployments
 * when VITE_API_BASE_URL is not configured.
 *
 * The snapshot is pre-computed by the Python ScreeningEngine so all screening
 * outcomes, citations, and bilingual explanations match the backend 1:1.
 */

import type {
  DistrictBundleResponse,
  DistrictSummary,
  IVRResponse,
  Language,
  ScreeningOutcome,
  SMSResponse,
  StationScreeningHistoryResponse,
  StationScreeningResponse,
  StationSummary,
} from "../types/api";

interface SnapshotData {
  districts: DistrictSummary[];
  stations: StationSummary[];
  screenings: Record<string, StationScreeningResponse>;
  histories: Record<string, StationScreeningHistoryResponse>;
}

let cachedSnapshot: SnapshotData | null = null;

export async function loadSnapshot(): Promise<SnapshotData> {
  if (cachedSnapshot) return cachedSnapshot;
  const res = await fetch("/data/jalsaksham_snapshot.json");
  if (!res.ok) {
    throw new Error("Failed to load static screening snapshot.");
  }
  cachedSnapshot = (await res.json()) as SnapshotData;
  return cachedSnapshot;
}

export async function snapshotStations(filters?: {
  district?: string;
  search?: string;
  outcome?: ScreeningOutcome | "";
}): Promise<StationSummary[]> {
  const snap = await loadSnapshot();
  let list = snap.stations;
  if (filters?.district && filters.district !== "All") {
    const d = filters.district.toLowerCase();
    list = list.filter((s) => s.district_en.toLowerCase() === d);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(
      (s) =>
        s.station_code.toLowerCase().includes(q) ||
        s.name_en.toLowerCase().includes(q) ||
        s.name_hi.toLowerCase().includes(q) ||
        s.district_en.toLowerCase().includes(q) ||
        s.district_hi.toLowerCase().includes(q)
    );
  }
  if (filters?.outcome) {
    list = list.filter((s) => s.overall_outcome === filters.outcome);
  }
  return list;
}

export async function snapshotDistrictBundle(
  districtName: string
): Promise<DistrictBundleResponse> {
  const snap = await loadSnapshot();
  const isAll = districtName.trim().toLowerCase() === "all";
  const stations = isAll
    ? snap.stations
    : snap.stations.filter(
        (s) => s.district_en.toLowerCase() === districtName.trim().toLowerCase()
      );
  if (stations.length === 0) {
    throw new Error(`District '${districtName}' not found`);
  }
  const screenings: Record<string, StationScreeningResponse> = {};
  const histories: Record<string, StationScreeningHistoryResponse> = {};
  for (const st of stations) {
    if (snap.screenings[st.station_code]) screenings[st.station_code] = snap.screenings[st.station_code];
    if (snap.histories[st.station_code]) histories[st.station_code] = snap.histories[st.station_code];
  }
  return {
    district_en: isAll ? "All Districts" : stations[0].district_en,
    district_hi: isAll ? "सभी जिले" : stations[0].district_hi,
    synced_at: new Date().toISOString(),
    stations,
    screenings,
    histories,
    is_demo_data: true,
    demo_disclaimer_en: stations[0].demo_disclaimer_en,
    demo_disclaimer_hi: stations[0].demo_disclaimer_hi,
  };
}

function cap160(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= 160 ? clean : `${clean.slice(0, 159).trimEnd()}…`;
}

export async function snapshotSmsReply(
  message: string,
  language: Language
): Promise<SMSResponse> {
  const snap = await loadSnapshot();
  const q = message.trim();
  const tokens = q.toUpperCase().match(/[A-Z0-9-]+/g) ?? [];

  for (const tok of tokens) {
    const scr = snap.screenings[tok];
    if (scr) {
      const st = scr.station;
      const sample = st.latest_sample_date ?? "N/A";
      const reply =
        language === "hi"
          ? cap160(
              `${st.station_code}: ${st.overall_outcome}। नमूना: ${sample}। स्रोत: ${st.source}। डेमो डेटा।`
            )
          : cap160(
              `${st.station_code}: ${st.overall_outcome}. Sample: ${sample}. Source: ${st.source}. Demo data.`
            );
      return {
        query: q,
        reply,
        char_count: reply.length,
        max_chars: 160,
        matched_type: "station",
        station_code: st.station_code,
        district_en: st.district_en,
        language,
        is_simulated: true,
        is_demo_data: true,
      };
    }
  }

  const dist = snap.districts.find(
    (d) =>
      q.toLowerCase().includes(d.district_en.toLowerCase()) ||
      q.includes(d.district_hi)
  );
  if (dist) {
    const reply =
      language === "hi"
        ? cap160(
            `${dist.district_hi} (${dist.station_count} स्टेशन): विवरण हेतु स्टेशन कोड भेजें। डेमो।`
          )
        : cap160(
            `${dist.district_en} (${dist.station_count} stns): Send station code for details. CGWB Demo.`
          );
    return {
      query: q,
      reply,
      char_count: reply.length,
      max_chars: 160,
      matched_type: "district",
      station_code: null,
      district_en: dist.district_en,
      language,
      is_simulated: true,
      is_demo_data: true,
    };
  }

  const reply =
    language === "hi"
      ? cap160(`अमान्य कोड '${q.slice(0, 18)}' । स्टेशन कोड (जैसे JOD001) भेजें। डेमो डेटा।`)
      : cap160(`Unknown code '${q.slice(0, 18)}'. Send station code (e.g. JOD001). Demo data.`);
  return {
    query: q,
    reply,
    char_count: reply.length,
    max_chars: 160,
    matched_type: "unknown",
    station_code: null,
    district_en: null,
    language,
    is_simulated: true,
    is_demo_data: true,
  };
}

export async function snapshotIvrScript(
  stationCode: string,
  language: Language
): Promise<IVRResponse> {
  const snap = await loadSnapshot();
  const scr = snap.screenings[stationCode.toUpperCase()];
  if (!scr) {
    throw new Error(`Station '${stationCode}' not found`);
  }
  const st = scr.station;
  const params = scr.latest_campaign?.parameters ?? [];
  const isHi = language === "hi";
  const segments = [
    {
      id: "greeting",
      label: isHi ? "अभिवादन" : "Greeting",
      text: isHi
        ? `जलसक्षम भूजल गुणवत्ता सूचना सेवा में आपका स्वागत है। यह ${st.demo_disclaimer_hi}।`
        : `Welcome to JalSaksham groundwater quality information service. ${st.demo_disclaimer_en}.`,
    },
    {
      id: "station_info",
      label: isHi ? "स्टेशन विवरण" : "Station Identity",
      text: isHi
        ? `स्टेशन कोड ${st.station_code}, ${st.name_hi}, जिला ${st.district_hi}।`
        : `Station ${st.station_code}, ${st.name_en}, in ${st.district_en} district.`,
    },
    ...params.map((p) => ({
      id: `param_${p.parameter_key}`,
      label: isHi ? p.display_name_hi : p.display_name_en,
      text: isHi ? p.explanation_hi : p.explanation_en,
    })),
  ];
  return {
    station_code: st.station_code,
    station_name: isHi ? st.name_hi : st.name_en,
    district: isHi ? st.district_hi : st.district_en,
    language,
    speech_lang_code: isHi ? "hi-IN" : "en-IN",
    overall_outcome: st.overall_outcome,
    segments,
    full_transcript: segments.map((s) => s.text).join(" "),
    is_simulated: true,
    is_demo_data: true,
    demo_disclaimer: isHi ? st.demo_disclaimer_hi : st.demo_disclaimer_en,
  };
}
