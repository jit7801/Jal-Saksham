# JalSaksham — Deployment & Post-Deployment Checklist

## Pre-Deployment Verification (Local)
- [x] `backend`: `pytest -v` passes all unit and API integration tests
- [x] `frontend`: `npm run typecheck` passes with 0 TypeScript errors
- [x] `frontend`: `npm run build` produces `frontend/dist/` cleanly
- [x] `.gitignore` excludes `.env`, `.env.*`, `node_modules/`, `.venv/`, `__pycache__/`, `dist/`
- [x] `render.yaml` configured with `rootDir: backend`, `$PORT`, and `/api/health`
- [x] `frontend/vercel.json` configured with `outputDirectory: dist` and SPA rewrite

## Render (Backend) Deployment
- [ ] Create Render Web Service / Blueprint from `jit7801/Jal-Saksham`
- [ ] Verify `ENVIRONMENT=production` is set
- [ ] Set `CORS_ORIGINS` to your Vercel production URL
- [ ] Verify `GET https://YOUR-RENDER-BACKEND.onrender.com/api/health` returns `200 OK`
- [ ] Verify `GET https://YOUR-RENDER-BACKEND.onrender.com/api/stations` returns 53 stations

## Vercel (Frontend) Deployment
- [ ] Import `jit7801/Jal-Saksham` in Vercel with **Root Directory** = `frontend`
- [ ] Set `VITE_API_BASE_URL=https://YOUR-RENDER-BACKEND.onrender.com`
- [ ] Deploy and open the production URL

## Post-Deployment Smoke Tests
- [ ] Dashboard `/` loads map, 53 stations, and 5 outcome cards without console/CORS errors
- [ ] Direct navigation & browser refresh on `/stations/JOD001` works (no 404)
- [ ] Language toggle switches all UI text between English and Hindi
- [ ] `/sms` returns `<= 160`-character bilingual replies
- [ ] `/ivr` generates bilingual scripts and plays/displays transcript
- [ ] `/offline` downloads `Jodhpur` into IndexedDB and serves cached data when offline
- [ ] `/stations/JOD001/report` renders clean A4 print layout
