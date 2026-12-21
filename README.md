# JalSaksham — Multilingual Groundwater Quality Intelligence Platform

> **Important Notice:** All monitoring stations, coordinates, and water-quality readings in this prototype are **illustrative demo data, not a household water test** (`उदाहरणात्मक डेमो डेटा, यह घरेलू जल परीक्षण नहीं है`). Do not treat demo records as live CGWB observations or clinical/potability certification.

## 1. Project Overview

**JalSaksham** is a full-stack, bilingual (**English / Hindi**), location-based groundwater quality screening prototype for Rajasthan, initially focused on **Jodhpur** district and neighboring districts (Barmer, Nagaur, Pali, and Jaisalmer).

It delivers a single deterministic screening engine across four communication channels:
1. **Interactive Web Dashboard & Map**: Leaflet station map color-coded by worst latest screening outcome, district/outcome filters, search, and station profiles with Recharts seasonal pre/post-monsoon trend charts.
2. **Simulated Two-Way SMS Gateway**: Dynamic `<= 160`-character bilingual replies generated from backend screening data.
3. **Voice IVR Simulator**: Browser Web Speech API (`SpeechSynthesis`) audio playback in `en-IN` and `hi-IN` with synchronized transcripts and graceful fallback.
4. **Offline PWA & Assisted-Access Print Workflow**: Installable Progressive Web App with Service Worker shell caching, IndexedDB district bundle storage, offline status/sync tracking, and one-page A4 printable station reports.

---

## 2. Architecture & Folder Structure

```text
Jal/
├── backend/
│   ├── app/
│   │   ├── api/            # FastAPI routes and dependency injection
│   │   ├── core/           # Settings and configuration
│   │   ├── models/         # Pydantic v2 schemas and ScreeningOutcome enum
│   │   ├── repositories/   # Abstract StationRepository + JSON implementation
│   │   ├── screening/      # Configurable 7-step screening engine
│   │   ├── services/       # Station, SMS (<=160 chars), and IVR services
│   │   └── main.py         # FastAPI entry point, CORS, error handlers
│   ├── config/
│   │   └── bis_thresholds.json   # Editable BIS IS 10500 & CGWB thresholds
│   ├── data/
│   │   └── demo_stations.json    # 14 fictional Rajasthan stations (2024–2026)
│   ├── tests/              # Pytest unit and API integration tests
│   ├── pyproject.toml
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   │   ├── icons/jalsaksham-icon.svg
│   │   ├── manifest.webmanifest
│   │   └── sw.js           # Service worker for offline app shell
│   ├── src/
│   │   ├── components/     # Layout, OutcomeBadge, OutcomeTheme, Disclaimers
│   │   ├── features/
│   │   │   ├── map/        # Leaflet StationMap with offline tile fallback
│   │   │   └── stations/   # Recharts seasonal StationTrendChart
│   │   ├── hooks/          # useOfflineSync hook
│   │   ├── i18n/           # Centralized EN/HI dictionary & LanguageContext
│   │   ├── pages/          # Dashboard, StationProfile, SMS, IVR, Offline, Report
│   │   ├── services/       # apiClient.ts & IndexedDB offlineDb.ts
│   │   ├── styles/         # Tailwind CSS v4 + A4 @media print styles
│   │   └── types/          # TypeScript API models
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
├── .gitignore
└── README.md
```

---

## 3. Prerequisites & Dependencies

- **Python**: 3.11+ (tested on Python 3.14)
- **Node.js**: 20+ (tested on Node 24) and npm
- **Backend packages**: `fastapi`, `uvicorn[standard]`, `pydantic`, `pydantic-settings`, `pytest`, `httpx`
- **Frontend packages**: React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7, Leaflet + React Leaflet 5, Recharts 2, Lucide React

---

## 4. Setup & Running Locally (macOS & Linux)

### Backend Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env   # optional
```

Start the FastAPI backend server:

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- API Base URL: `http://127.0.0.1:8000`
- Interactive OpenAPI Docs: `http://127.0.0.1:8000/docs`

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env   # optional (leave VITE_API_BASE_URL empty to use Vite proxy)
```

Start the Vite development server:

```bash
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173` in your browser.

For production build & preview:

```bash
cd frontend
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

---

## 5. Automated Testing

### Backend Pytest Suite

```bash
cd backend
.venv/bin/pytest -v
```

Covers:
- All five screening outcomes and boundary conditions (`pH`, `Fluoride`, `Nitrate`, `EC`)
- Missing measurements, incomplete rules, incompatible units, negative/out-of-bounds values, uncertain metadata
- External threshold config editability (`bis_thresholds.json`)
- All REST API endpoints, 404/422 error handling, `<= 160`-character SMS invariant in EN & HI, and bilingual IVR scripts.

### Frontend TypeScript & Production Build

```bash
cd frontend
npm run typecheck
npm run build
```

---

## 6. REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service status, loaded station & threshold counts |
| `GET` | `/api/districts` | District list with station counts and outcome breakdowns |
| `GET` | `/api/districts/{district_name}/bundle` | Offline-sync bundle (stations, screenings, histories) |
| `GET` | `/api/stations` | List stations (`?district=`, `?search=`, `?outcome=`) |
| `GET` | `/api/stations/{station_code}` | Single station summary + worst latest outcome |
| `GET` | `/api/readings/{station_code}` | Historical seasonal readings (`?season=pre_monsoon\|post_monsoon`) |
| `GET` | `/api/screening/{station_code}` | Latest campaign screened results + citations |
| `GET` | `/api/screening/{station_code}/history` | All historical campaigns screened chronologically |
| `POST` | `/api/sms/reply` | Generate `<= 160`-char bilingual SMS reply (`{ message, language }`) |
| `POST` | `/api/ivr/script` | Generate bilingual IVR voice segments & transcript (`{ station_code, language }`) |

---

## 7. Screening Engine & Threshold Configuration

### 7-Step Processing Sequence (`backend/app/screening/engine.py`)
1. Read measured value.
2. Validate measurement and metadata (`sample_date`, `source`, `quality_flag`, numeric finiteness, physical bounds).
3. Verify unit compatibility against `accepted_units` (normalizing `uS/cm` and `µS/cm`).
4. Retrieve applicable reference rule from `backend/config/bis_thresholds.json`.
5. Compare measured value with configured limits without inventing missing thresholds.
6. Assign one of exactly five screening outcomes:
   - `Within Acceptable Limit`
   - `Above Acceptable but Within Permissible`
   - `Above Permissible Limit`
   - `Not Assessed`
   - `Data Needs Review`
7. Generate plain-language explanations in English and Hindi with reference provenance.

### Editable Threshold Configuration (`backend/config/bis_thresholds.json`)
Thresholds live outside application code and distinguish authoritative sources:
- **pH**: Acceptable range `6.5–8.5` (no relaxation) — *BIS IS 10500:2012*
- **Fluoride**: Acceptable `1.0 mg/L`; Permissible `1.5 mg/L` — *BIS IS 10500:2012*
- **Nitrate**: Permissible `45 mg/L` (no relaxation) — *BIS IS 10500:2012*
- **Electrical Conductivity (EC)**: Screening threshold `3,000 µS/cm` — *CGWB Ground Water Quality Bulletin (Rajasthan)*

Edit `backend/config/bis_thresholds.json` and restart the backend to update thresholds without changing Python code.

---

## 8. Demo Dataset (`backend/data/demo_stations.json`)

Includes **14 fictional monitoring stations** across Jodhpur (`JOD001`–`JOD007`), Barmer (`BAR001`–`BAR002`), Nagaur (`NAG001`–`NAG002`), Pali (`PAL001`–`PAL002`), and Jaisalmer (`JAI001`), spanning 2024–2026 Pre-Monsoon and Post-Monsoon rounds.

The dataset intentionally exercises all five outcomes:
- `JOD001` (Mandore Ridge Demo Station): Fluoride `1.8 mg/L` in May 2026 (`Above Permissible Limit`)
- `JOD002`, `NAG001`, `PAL002`: Fluoride `1.25–1.35 mg/L` (`Above Acceptable but Within Permissible`)
- `JOD003`, `BAR002`, `PAL001`: All parameters `Within Acceptable Limit`
- `JOD006`: Fluoride pending (`Not Assessed` at parameter level) while other parameters are within limits
- `JOD007`: Latest campaign pending analysis (`Not Assessed` overall)
- `NAG002`: QA `uncertain` flag & incompatible EC unit (`Data Needs Review` overall)

---

## 9. Offline PWA & Print Workflow

- Open **Offline & Sync** (`/offline`), select a district (e.g., `Jodhpur`), and click **Download & Cache District**.
- Station summaries, latest screenings, and full seasonal histories are stored atomically in **IndexedDB** (`jalsaksham_offline_db`), and `public/sw.js` caches the app shell.
- When `navigator.onLine` is false or network requests fail, the app shows an **Offline** badge, preserves existing cached records on failed syncs, displays **Last synced** timestamps, and labels cached views clearly.
- Open `/stations/:stationCode/report` and click **Print / Save as PDF** for a clean single-page A4 handout.

---

## 10. Simulated Components & Known Limitations

### Explicitly Simulated Components
- **Groundwater Stations & Readings**: Fictional demo stations and synthetic seasonal values in `demo_stations.json` (source-tagged as `CGWB` for workflow traceability).
- **SMS Gateway (`/sms`)**: Simulated web phone UI calling `/api/sms/reply`; no telecom SMPP/GSM carrier integration is connected.
- **Voice IVR (`/ivr`)**: Browser Web Speech API (`window.speechSynthesis`) simulation calling `/api/ivr/script`; no PSTN/telephony SIP trunk is connected.

### Known Limitations
- OpenStreetMap tiles require internet access; offline mode switches to a fallback grid canvas while keeping station markers interactive.
- Web Speech API voice availability (especially `hi-IN`) varies across OS/browser combinations; synchronized transcripts are always displayed as fallback.
- Service worker offline reload of arbitrary routes works most reliably on production builds (`npm run build && npm run preview`), because Vite dev mode serves numerous unbundled ESM module requests.

---

## 11. Future Database Migration & Authentic CGWB Integration

### Migrating to PostgreSQL + PostGIS or Supabase
The repository abstraction in `backend/app/repositories/base.py` (`StationRepository`) isolates storage from screening and API logic:
1. Create `PostgresStationRepository(StationRepository)` using `asyncpg` / SQLAlchemy / `psycopg` or the Supabase Python client.
2. Store stations in a `stations` table with a PostGIS `GEOGRAPHY(Point, 4326)` column for spatial queries (nearest stations, radius buffers, district polygons).
3. Store campaigns and parameter readings in normalized `sampling_campaigns` and `parameter_measurements` tables.
4. Swap `get_station_repository()` in `backend/app/api/dependencies.py` without rewriting `ScreeningEngine` or FastAPI route handlers.

### Integrating Authentic CGWB Datasets
1. Obtain official CGWB Ground Water Year Book / Rajasthan State Ground Water Quality datasets or authorized India-WRIS API feeds.
2. Map official station IDs, verified lat/lon coordinates, sampling dates, laboratory methods, and QA/QC flags into the `StationRecord` schema and set `is_demo_data = false`.
3. Independently verify every parameter limit, unit, and relaxation footnote in `backend/config/bis_thresholds.json` against the latest **BIS IS 10500** standard and official **CGWB Rajasthan** advisories before production use.
4. Add user/admin authentication, audit logging, and automated ingestion validation pipelines before connecting real SMS/IVR gateways (e.g., NIC SMS Gateway / Exotel / Bhashini ASR-TTS).
# Jal-Saksham
