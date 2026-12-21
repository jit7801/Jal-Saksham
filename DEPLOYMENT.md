# JalSaksham — Production Deployment Guide (Vercel + Render)

This guide covers deploying **JalSaksham** with:
- **Backend (FastAPI)**: Render (`render.yaml` in repo root, `rootDir: backend`)
- **Frontend (React + Vite + TypeScript)**: Vercel (`frontend/vercel.json`, Root Directory: `frontend`)

---

## 1. Prerequisites

- GitHub repository pushed and up to date: `https://github.com/jit7801/Jal-Saksham`
- A [Render](https://render.com) account
- A [Vercel](https://vercel.com) account

---

## 2. Deploy the Backend on Render

1. Log in to **Render** and click **New +** -> **Blueprint** (or **Web Service**).
2. Connect your GitHub repository (`jit7801/Jal-Saksham`).
3. If using **Blueprint**, Render automatically reads `render.yaml` from the repo root:
   - **Root Directory**: `backend`
   - **Runtime**: Python `3.11.11`
   - **Build Command**: `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/api/health`
4. Set the following **Environment Variables** in Render:
   - `ENVIRONMENT` = `production`
   - `CORS_ORIGINS` = `https://your-vercel-app.vercel.app` (you can update this after Vercel gives you the production URL; comma-separated for multiple origins)
5. Deploy and wait for the service to become **Live**.
6. Copy your Render backend URL, e.g. `https://jalsaksham-api.onrender.com`, and verify:
   - `https://YOUR-RENDER-BACKEND.onrender.com/api/health` returns `{"status":"ok", ...}`
   - `https://YOUR-RENDER-BACKEND.onrender.com/docs` loads Swagger UI.

---

## 3. Deploy the Frontend on Vercel

1. Log in to **Vercel** and click **Add New...** -> **Project**.
2. Import your GitHub repository (`jit7801/Jal-Saksham`).
3. Configure **Project Settings**:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend` (important!)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   Vercel will also read `frontend/vercel.json`, which configures the SPA rewrite (`/(.*) -> /index.html`) so direct navigation and browser refresh on `/stations/JOD001`, `/sms`, `/ivr`, `/offline`, etc. work without 404 errors.
4. Set the **Environment Variable** in Vercel:
   - `VITE_API_BASE_URL` = `https://YOUR-RENDER-BACKEND.onrender.com` (no trailing slash needed, though handled safely)
5. Click **Deploy**.

---

## 4. Connect CORS Between Vercel and Render

1. Copy your deployed Vercel URL (e.g., `https://jal-saksham.vercel.app`).
2. Go back to **Render** -> **Environment** -> edit `CORS_ORIGINS`:
   ```text
   https://jal-saksham.vercel.app
   ```
   (If you also use custom domains or preview URLs, separate them with commas, e.g. `https://jal-saksham.vercel.app,https://jalsaksham.in`.)
3. Save changes on Render (Render will automatically redeploy the backend).

---

## 5. Notes on Free-Tier Behavior & PWA

- **Render Free Tier Cold Starts**: Render free web services spin down after 15 minutes of inactivity. The first request after spin-down may take 30–50 seconds. The frontend uses a 20-second request timeout and clean error/retry states.
- **PWA & Offline Mode**: Vercel serves over HTTPS, which enables the Service Worker (`/sw.js`) and IndexedDB district caching (`/offline`).
