/**
 * Centralized API configuration for JalSaksham frontend.
 *
 * - In local development (Vite), VITE_API_BASE_URL is empty so requests use `/api/*`
 *   and are proxied to http://127.0.0.1:8000 via vite.config.ts.
 * - In production (Vercel), set VITE_API_BASE_URL to the Render backend URL
 *   (e.g. https://your-render-backend.onrender.com).
 */

const rawBase = (import.meta.env.VITE_API_BASE_URL ?? "").trim();

export const API_BASE_URL = rawBase.replace(/\/+$/, "");

export const API_TIMEOUT_MS = 20_000;

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}
