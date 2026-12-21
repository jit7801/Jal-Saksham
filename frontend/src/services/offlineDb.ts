/**
 * IndexedDB persistence layer for JalSaksham offline district bundles.
 *
 * Stores district sync metadata, station summaries, latest screenings,
 * and historical campaigns locally so field users can access previously
 * downloaded stations when disconnected.
 */

import type {
  DistrictBundleResponse,
  DistrictSummary,
  ScreeningOutcome,
  StationScreeningHistoryResponse,
  StationScreeningResponse,
  StationSummary,
} from "../types/api";

const DB_NAME = "jalsaksham_offline_db";
const DB_VERSION = 1;

const STORE_DISTRICTS = "districts";
const STORE_STATIONS = "stations";
const STORE_SCREENINGS = "screenings";
const STORE_HISTORIES = "histories";

export interface CachedDistrictMeta {
  district_en: string;
  district_hi: string;
  synced_at: string;
  station_count: number;
  station_codes: string[];
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DISTRICTS)) {
        db.createObjectStore(STORE_DISTRICTS, { keyPath: "district_en" });
      }
      if (!db.objectStoreNames.contains(STORE_STATIONS)) {
        db.createObjectStore(STORE_STATIONS, { keyPath: "station_code" });
      }
      if (!db.objectStoreNames.contains(STORE_SCREENINGS)) {
        db.createObjectStore(STORE_SCREENINGS, { keyPath: "station_code" });
      }
      if (!db.objectStoreNames.contains(STORE_HISTORIES)) {
        db.createObjectStore(STORE_HISTORIES, { keyPath: "station_code" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDistrictBundle(bundle: DistrictBundleResponse): Promise<CachedDistrictMeta> {
  const db = await openDatabase();
  const tx = db.transaction(
    [STORE_DISTRICTS, STORE_STATIONS, STORE_SCREENINGS, STORE_HISTORIES],
    "readwrite"
  );

  const districtStore = tx.objectStore(STORE_DISTRICTS);
  const stationStore = tx.objectStore(STORE_STATIONS);
  const screeningStore = tx.objectStore(STORE_SCREENINGS);
  const historyStore = tx.objectStore(STORE_HISTORIES);

  // Group stations by their actual district_en if "All Districts" was synced
  const grouped = new Map<string, { hi: string; codes: string[] }>();

  for (const st of bundle.stations) {
    stationStore.put({ ...st, _cachedAt: bundle.synced_at });

    const screening = bundle.screenings[st.station_code];
    if (screening) {
      screeningStore.put({
        station_code: st.station_code,
        payload: { ...screening, _fromCache: true, _cachedAt: bundle.synced_at },
      });
    }

    const history = bundle.histories[st.station_code];
    if (history) {
      historyStore.put({
        station_code: st.station_code,
        payload: { ...history, _fromCache: true, _cachedAt: bundle.synced_at },
      });
    }

    const entry = grouped.get(st.district_en) ?? { hi: st.district_hi, codes: [] };
    entry.codes.push(st.station_code);
    grouped.set(st.district_en, entry);
  }

  for (const [distEn, info] of grouped.entries()) {
    const meta: CachedDistrictMeta = {
      district_en: distEn,
      district_hi: info.hi,
      synced_at: bundle.synced_at,
      station_count: info.codes.length,
      station_codes: info.codes,
    };
    districtStore.put(meta);
  }

  await txDone(tx);
  db.close();

  localStorage.setItem("jalsaksham_last_synced", bundle.synced_at);

  return {
    district_en: bundle.district_en,
    district_hi: bundle.district_hi,
    synced_at: bundle.synced_at,
    station_count: bundle.stations.length,
    station_codes: bundle.stations.map((s) => s.station_code),
  };
}

export async function getCachedDistricts(): Promise<CachedDistrictMeta[]> {
  try {
    const db = await openDatabase();
    const tx = db.transaction(STORE_DISTRICTS, "readonly");
    const list = await reqPromise<CachedDistrictMeta[]>(
      tx.objectStore(STORE_DISTRICTS).getAll()
    );
    db.close();
    return list.sort((a, b) => (a.district_en === "Jodhpur" ? -1 : a.district_en.localeCompare(b.district_en)));
  } catch {
    return [];
  }
}

export async function getLastSyncedTimestamp(): Promise<string | null> {
  const districts = await getCachedDistricts();
  if (districts.length === 0) {
    return localStorage.getItem("jalsaksham_last_synced");
  }
  const latest = districts
    .map((d) => d.synced_at)
    .sort()
    .reverse()[0];
  return latest ?? null;
}

export async function getCachedStations(filters?: {
  district?: string;
  search?: string;
  outcome?: ScreeningOutcome | "";
}): Promise<{ stations: StationSummary[]; syncedAt: string | null }> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_STATIONS, STORE_DISTRICTS], "readonly");
  const allStations = await reqPromise<Array<StationSummary & { _cachedAt?: string }>>(
    tx.objectStore(STORE_STATIONS).getAll()
  );
  const allDistricts = await reqPromise<CachedDistrictMeta[]>(
    tx.objectStore(STORE_DISTRICTS).getAll()
  );
  db.close();

  let filtered = allStations;
  if (filters?.district && filters.district !== "All") {
    const target = filters.district.toLowerCase();
    filtered = filtered.filter((s) => s.district_en.toLowerCase() === target);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    filtered = filtered.filter(
      (s) =>
        s.station_code.toLowerCase().includes(q) ||
        s.name_en.toLowerCase().includes(q) ||
        s.name_hi.toLowerCase().includes(q) ||
        s.district_en.toLowerCase().includes(q)
    );
  }
  if (filters?.outcome) {
    filtered = filtered.filter((s) => s.overall_outcome === filters.outcome);
  }

  const latestSync =
    allDistricts.length > 0
      ? allDistricts
          .map((d) => d.synced_at)
          .sort()
          .reverse()[0]
      : localStorage.getItem("jalsaksham_last_synced");

  return { stations: filtered, syncedAt: latestSync };
}

export async function getCachedDistrictSummaries(): Promise<DistrictSummary[]> {
  const cachedDistricts = await getCachedDistricts();
  const { stations } = await getCachedStations();
  return cachedDistricts.map((meta) => {
    const distStations = stations.filter((s) => s.district_en === meta.district_en);
    const counts: Record<string, number> = {
      "Within Acceptable Limit": 0,
      "Above Acceptable but Within Permissible": 0,
      "Above Permissible Limit": 0,
      "Not Assessed": 0,
      "Data Needs Review": 0,
    };
    for (const s of distStations) {
      counts[s.overall_outcome] = (counts[s.overall_outcome] ?? 0) + 1;
    }
    return {
      district_en: meta.district_en,
      district_hi: meta.district_hi,
      station_count: meta.station_count,
      outcome_counts: counts,
      is_demo_data: true,
    };
  });
}

export async function getCachedScreening(
  stationCode: string
): Promise<StationScreeningResponse | null> {
  try {
    const db = await openDatabase();
    const tx = db.transaction(STORE_SCREENINGS, "readonly");
    const rec = await reqPromise<{ station_code: string; payload: StationScreeningResponse } | undefined>(
      tx.objectStore(STORE_SCREENINGS).get(stationCode.toUpperCase())
    );
    db.close();
    return rec ? { ...rec.payload, _fromCache: true } : null;
  } catch {
    return null;
  }
}

export async function getCachedHistory(
  stationCode: string
): Promise<StationScreeningHistoryResponse | null> {
  try {
    const db = await openDatabase();
    const tx = db.transaction(STORE_HISTORIES, "readonly");
    const rec = await reqPromise<
      { station_code: string; payload: StationScreeningHistoryResponse } | undefined
    >(tx.objectStore(STORE_HISTORIES).get(stationCode.toUpperCase()));
    db.close();
    return rec ? { ...rec.payload, _fromCache: true } : null;
  } catch {
    return null;
  }
}

export async function removeCachedDistrict(districtEn: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(
    [STORE_DISTRICTS, STORE_STATIONS, STORE_SCREENINGS, STORE_HISTORIES],
    "readwrite"
  );
  const districtStore = tx.objectStore(STORE_DISTRICTS);
  const meta = await reqPromise<CachedDistrictMeta | undefined>(
    districtStore.get(districtEn)
  );
  if (meta) {
    for (const code of meta.station_codes) {
      tx.objectStore(STORE_STATIONS).delete(code);
      tx.objectStore(STORE_SCREENINGS).delete(code);
      tx.objectStore(STORE_HISTORIES).delete(code);
    }
    districtStore.delete(districtEn);
  }
  await txDone(tx);
  db.close();
}
