<<<<<<< HEAD
# EcoTraffic

Route comparison that goes beyond ETA. Compare routes by **travel time**, **congestion**, and **estimated roadside emissions** — so you can make a genuinely informed choice.

> Emissions are treated as an additional signal for route quality, not a direct measure of traffic.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Next.js Frontend                  │
│  SearchForm → results page → MapView + RouteCards   │
└───────────────────┬─────────────────────────────────┘
                    │ POST /api/routes/compare
┌───────────────────▼─────────────────────────────────┐
│                  FastAPI Backend                     │
│                                                     │
│  ┌──────────────────────────┐                       │
│  │   Provider Abstraction   │                       │
│  │  GoogleProvider (default)│                       │
│  │  MockProvider  (fallback)│                       │
│  │  AppleProvider (stub)    │                       │
│  └──────────┬───────────────┘                       │
│             │ List[RawRoute]                        │
│  ┌──────────▼───────────────┐                       │
│  │    Scoring Engine        │                       │
│  │  emissions.py            │                       │
│  │  congestion.py           │                       │
│  │  scorer.py (normalise +  │                       │
│  │            weight)       │                       │
│  └──────────────────────────┘                       │
└─────────────────────────────────────────────────────┘
```

## File tree

```
ecomaps/
├── .env.example                ← copy to backend/.env — placeholders only
├── README.md
├── backend/
│   ├── .env                    ← NOT committed — real secrets go here
│   ├── main.py
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── tests/
│   │   ├── test_scoring.py
│   │   ├── test_mock_provider.py
│   │   └── test_api.py
│   └── app/
│       ├── config.py
│       ├── providers/
│       │   ├── base.py         ← abstract interface
│       │   ├── google.py       ← Google Routes API v2
│       │   ├── mock.py         ← seeded demo data
│       │   └── apple.py        ← stub (integration guide inside)
│       ├── routers/
│       │   ├── health.py       ← GET /api/health, /api/config
│       │   └── routes.py       ← POST /api/routes/compare, GET /api/demo
│       ├── schemas/
│       │   └── route.py        ← Pydantic request/response models
│       └── scoring/
│           ├── config.py       ← all tunable constants in one place
│           ├── congestion.py   ← congestion ratio from traffic data or heuristic
│           ├── emissions.py    ← heuristic emissions estimate
│           └── scorer.py       ← normalise, weight, label, explain
└── frontend/
    ├── .env.local              ← NOT committed — real secrets go here
    ├── .env.local.example      ← copy this to .env.local
    ├── next.config.js
    ├── tailwind.config.js
    └── src/
        ├── app/
        │   ├── page.tsx        ← home / search
        │   ├── results/page.tsx← map + route cards
        │   └── about/page.tsx  ← methodology
        ├── components/
        │   ├── MapView.tsx     ← Google Maps with polylines (graceful no-key fallback)
        │   ├── RouteCard.tsx   ← score bars + explanation
        │   ├── RouteToggle.tsx ← Fastest / Cleanest / Best Balanced
        │   ├── AnalyticsPanel.tsx
        │   ├── SearchForm.tsx
        │   └── LoadingSpinner.tsx
        └── lib/
            ├── api.ts          ← typed fetch wrappers
            └── types.ts        ← shared TypeScript types
```

---

## Setup

### Step 1 — Create your env files

```bash
# From the repo root:
cp .env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
```

**`backend/.env`** — fill in your Google Routes API key, or leave blank for mock mode:
```env
GOOGLE_MAPS_API_KEY=        # leave blank → runs in mock/demo mode
USE_MOCK_PROVIDER=false
DATABASE_URL=sqlite+aiosqlite:///./ecotraffic.db
```

**`frontend/.env.local`** — fill in your Maps JavaScript API key, or leave blank (map replaced by static summary):
```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=    # leave blank → map replaced by route list
NEXT_PUBLIC_API_URL=http://localhost:8000
```

> **No API keys?** Leave both blank — the app runs in demo/mock mode with seeded SF → Oakland data automatically.

### Step 2 — Google Maps API keys (optional)

You need two APIs enabled in Google Cloud Console:

| API | Used by | Environment variable |
|---|---|---|
| **Routes API** | Backend — fetches real traffic-aware routes | `GOOGLE_MAPS_API_KEY` in `backend/.env` |
| **Maps JavaScript API** | Frontend — renders the interactive map | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in `frontend/.env.local` |

You can use **the same key** for both if it has both APIs enabled. Or use separate keys (e.g., server key with Routes API only, browser key with Maps JS API only and HTTP referrer restriction).

Steps to get a key:
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project → Enable **Routes API** and/or **Maps JavaScript API**
3. Create an API key → restrict it to the APIs above
4. Paste it into the relevant `.env` file

### Step 3 — Run locally

**Backend (Python 3.10+):**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
API available at http://localhost:8000 · Docs at http://localhost:8000/docs

**Frontend (Node 18+):**
```bash
cd frontend
npm install
npm run dev
```
App available at http://localhost:3000

### Step 4 — Verify it works

1. Open http://localhost:3000
2. Click **"Try a demo (SF → Oakland)"** — should load results with 3 routes and scores (no keys needed)
3. Use the **Fastest / Cleanest / Best Balanced** toggles to re-sort routes
4. Click **Show analytics** to see the score breakdown panel
5. Navigate to http://localhost:3000/about for the methodology page

---

## Demo mode

Demo mode is automatic when:
- `GOOGLE_MAPS_API_KEY` is blank in `backend/.env`, **or**
- `USE_MOCK_PROVIDER=true`

In demo mode:
- The backend returns seeded SF → Oakland route data (no API calls made)
- The results page shows a **"Demo / Mock data"** badge
- Without `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, the map is replaced by a route list with color dots and ETAs
- All scoring, normalisation, and labels work identically to real mode

---

## Running tests

```bash
cd backend
source .venv/bin/activate
python -m pytest -v
```

20 tests covering:
- Score normalisation (including edge cases: all-equal, single route)
- Scoring pipeline: labels, sort order, overall score range
- Mock provider: fields, unique IDs, polylines
- API endpoints: health, demo shape, mock fallback, validation errors

---

## API reference

### `POST /api/routes/compare`
```json
{ "origin": "San Francisco, CA", "destination": "Oakland, CA" }
```
Returns scored routes. Falls back to mock if Google returns an error or no results.

### `GET /api/demo`
Returns pre-seeded SF → Oakland routes. No API key required.

### `GET /api/health`
```json
{ "status": "ok", "provider": "mock", "google_key_configured": false, "version": "1.0.0" }
```

### `GET /api/config`
Returns current scoring weights, emissions formula string, and disclaimer.

---

## Scoring model

| Signal | Weight | Source |
|---|---|---|
| ETA | 40% | Routing provider (traffic-aware) |
| Congestion | 35% | `(traffic_duration - free_flow) / free_flow`, peak-hour fallback |
| Emissions (estimated) | 25% | `distance × 120 g/km × congestion_mult × idle_penalty` |

All three are **min-max normalised** across candidate routes before weighting.

> Emissions scores are heuristic estimates for **relative comparison only**. See `/about` in the app or `backend/app/scoring/config.py` to adjust constants.

---

## What is real vs mocked

| Feature | v1 Status |
|---|---|
| Scoring engine | ✅ Real (heuristic) |
| Google Routes API | ✅ Real (requires key) |
| Mock/demo mode | ✅ Seeded data, no key needed |
| Interactive map | ✅ Real (requires Maps JS API key) |
| Map fallback (no key) | ✅ Static route list shown |
| Apple Maps provider | ○ Stub — see `providers/apple.py` |
| ML model | ○ Heuristic in v1; scaffold in `ml/` |
| Historical traffic | ○ Peak-hour heuristic only |
| Emissions data | ⚠️ Estimate, not measured |

---

## Known limitations

- **Emissions are relative, not absolute.** The heuristic (120 g CO₂/km base factor) is a rough average for a petrol passenger car. Electric vehicles, HGVs, or motorbikes will differ significantly.
- **Mock routes are fixed** (SF → Oakland only). Real addresses require a Google Routes API key.
- **No route history.** SQLAlchemy is scaffolded but no tables are created yet.
- **Node 18** is required for the frontend (tested on 18.20.x). Node 20+ should also work.
- **Python 3.10** is used in the bundled venv. Python 3.11/3.12 are also compatible.

---

## Next improvements

1. **Apple Maps integration** — implement `AppleRoutingProvider` using the Maps Server API. See `backend/app/providers/apple.py` for the full integration guide.
2. **Autocomplete** — add Places API autocomplete to SearchForm.
3. **Persistent route history** — SQLAlchemy models are scaffolded; add a `route_searches` table.
4. **Real emissions model** — collect OBD/GPS data and train a regression model. See `ml/README.md`.
5. **Heatmap overlay** — use Google Maps `HeatmapLayer` with congestion data per segment.
6. **User preferences** — let users adjust score weights via a slider UI.
=======
# Ecomaps
>>>>>>> abc9f3ccb32e9a8452807b24a0d361119a2151ee
