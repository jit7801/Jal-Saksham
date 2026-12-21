/**
 * Typed HTTP API client with explicit IndexedDB offline fallback.
 *
 * Design rule: cached records are ALWAYS tagged with fromCache=true and their
 * original syncedAt timestamp so stale data is never presented as live server data.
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
import { API_TIMEOUT_MS, buildApiUrl } from "../config/api";
import {
  getCachedDistrictSummaries,
  getCachedHistory,
  getCachedScreening,
  getCachedStations,
  saveDistrictBundle,
} from "./offlineDb";

export interface FetchResult<T> {
  data: T;
  fromCache: boolean;
  cachedAt: string | null;
}

export class OfflineUnavailableError extends Error {
  constructor(message = "Offline and no cached data available") {
    super(message);
    this.name = "OfflineUnavailableError";
  }
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(buildApiUrl(url), {
      ...init,
      signal: init?.signal ?? controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      let detailMsg = `HTTP ${response.status}`;
      try {
        const errBody = await response.json();
        detailMsg = errBody?.detail?.message ?? detailMsg;
      } catch {
        // ignore non-JSON error body
      }
      throw new Error(detailMsg);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      throw new Error(
        "Backend API is not configured or unreachable (received HTML instead of JSON). Set VITE_API_BASE_URL in Vercel to your Render backend URL."
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Request timed out while contacting the backend service.");
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function fetchDistricts(): Promise<FetchResult<DistrictSummary[]>> {
  try {
    if (!navigator.onLine) {
      throw new Error("Navigator offline");
    }
    const data = await fetchJson<DistrictSummary[]>("/api/districts");
    return { data, fromCache: false, cachedAt: null };
  } catch (err) {
    const cached = await getCachedDistrictSummaries();
    if (cached.length > 0) {
      return {
        data: cached,
        fromCache: true,
        cachedAt: localStorage.getItem("jalsaksham_last_synced"),
      };
    }
    throw err;
  }
}

export async function fetchStations(filters?: {
  district?: string;
  search?: string;
  outcome?: ScreeningOutcome | "";
}): Promise<FetchResult<StationSummary[]>> {
  const params = new URLSearchParams();
  if (filters?.district && filters.district !== "All") {
    params.set("district", filters.district);
  }
  if (filters?.search && filters.search.trim()) {
    params.set("search", filters.search.trim());
  }
  if (filters?.outcome) {
    params.set("outcome", filters.outcome);
  }
  const qs = params.toString() ? `?${params.toString()}` : "";

  try {
    if (!navigator.onLine) {
      throw new Error("Navigator offline");
    }
    const data = await fetchJson<StationSummary[]>(`/api/stations${qs}`);
    return { data, fromCache: false, cachedAt: null };
  } catch (err) {
    const cached = await getCachedStations(filters);
    if (cached.stations.length > 0 || cached.syncedAt) {
      return {
        data: cached.stations,
        fromCache: true,
        cachedAt: cached.syncedAt,
      };
    }
    throw err;
  }
}

export async function fetchStationScreening(
  stationCode: string
): Promise<FetchResult<StationScreeningResponse>> {
  try {
    if (!navigator.onLine) {
      throw new Error("Navigator offline");
    }
    const data = await fetchJson<StationScreeningResponse>(
      `/api/screening/${encodeURIComponent(stationCode)}`
    );
    return { data, fromCache: false, cachedAt: null };
  } catch (err) {
    const cached = await getCachedScreening(stationCode);
    if (cached) {
      return {
        data: cached,
        fromCache: true,
        cachedAt: cached._cachedAt ?? null,
      };
    }
    if (!navigator.onLine) {
      throw new OfflineUnavailableError();
    }
    throw err;
  }
}

export async function fetchStationHistory(
  stationCode: string
): Promise<FetchResult<StationScreeningHistoryResponse>> {
  try {
    if (!navigator.onLine) {
      throw new Error("Navigator offline");
    }
    const data = await fetchJson<StationScreeningHistoryResponse>(
      `/api/screening/${encodeURIComponent(stationCode)}/history`
    );
    return { data, fromCache: false, cachedAt: null };
  } catch (err) {
    const cached = await getCachedHistory(stationCode);
    if (cached) {
      return {
        data: cached,
        fromCache: true,
        cachedAt: cached._cachedAt ?? null,
      };
    }
    if (!navigator.onLine) {
      throw new OfflineUnavailableError();
    }
    throw err;
  }
}

export async function sendSmsQuery(
  message: string,
  language: Language
): Promise<SMSResponse> {
  return fetchJson<SMSResponse>("/api/sms/reply", {
    method: "POST",
    body: JSON.stringify({ message, language }),
  });
}

export async function fetchIvrScript(
  stationCode: string,
  language: Language
): Promise<IVRResponse> {
  return fetchJson<IVRResponse>("/api/ivr/script", {
    method: "POST",
    body: JSON.stringify({ station_code: stationCode, language }),
  });
}

export async function syncDistrictToOffline(districtName: string) {
  if (!navigator.onLine) {
    throw new Error("Cannot sync while browser is offline");
  }
  const bundle = await fetchJson<DistrictBundleResponse>(
    `/api/districts/${encodeURIComponent(districtName)}/bundle`
  );
  return saveDistrictBundle(bundle);
}
