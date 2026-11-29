# SURYA: Smart Unified Renewable Yield Automation

SURYA is an energy-management platform for campus microgrids. It maintains a digital twin of campus generation, storage, buildings, and grid interconnection, forecasts solar/wind/demand with quantile intervals (`P10`/`P50`/`P90`), and runs an explainable cost-and-carbon dispatch optimizer every 10 seconds.

The reference deployment models **VIT Bhopal University**: 300 kW solar PV, 120 kW wind, 2 × 125 kW (500 kWh) battery storage, three load-tiered buildings, and an 11 kV grid feeder.

![SURYA Mission Control Live Overview](docs/images/screenshots/dashboard-live-overview.png)

---

## Architecture at a Glance

```mermaid
flowchart LR
    WEB["Web Console (React 18)"] -->|"REST + WS (/ws)"| API["FastAPI Backend (1 Worker)"]
    WEB -.->|"iframe postMessage (unconsumed)"| SIM["3D Simulator (Three.js)"]
    MOB["SURYA Ops (Android)"] -->|"REST Polling (10s)"| API
    API -->|"Async SQLAlchemy"| DB[("PostgreSQL 16 / SQLite")]
    API -->|"60s TTL Weather"| OM["Open-Meteo REST"]
    API -->|"JWKS Verify"| G["Google Identity"]
```

> **Legend:** Solid = implemented and active at runtime · Dashed = implemented, not wired / unconsumed.  
> **Source files:** `backend/main.py`, `frontend/src/App.tsx`, `frontend/src/pages/DigitalTwin.tsx`, `mobile/src/lib/api.ts`.  
> Full architecture, 14 system diagrams (Mermaid + SVG/PNG), and sequence flows: **[docs/architecture.md](docs/architecture.md)** · **[docs/diagrams/README.md](docs/diagrams/README.md)**.

---

## Features & Runtime Status

| Feature | Status | Notes |
| --- | --- | --- |
| Live digital twin API, campus aggregates, WebSocket streaming | Implemented | Simulated every 3s from Open-Meteo + P50 + noise (`ml_microgrid_sync.py`); no hardware meters wired |
| Explainable dispatch optimization every 10s (`0.6` cost / `0.4` carbon) | Implemented | `scheduler.py` + `dispatch_optimizer.py` |
| Multi-horizon ML forecast (24h–14d, `P10`/`P50`/`P90`) & Open-Meteo weather | Partial | `surya_ml_forecaster.py` looks for `D:\codes\model files for surya`; falls back to `DummyQuantileModel` when absent |
| Battery scheduling, Virtual Net Metering (VNM), load-shift advice | Partial | Implemented & unit-tested, **not invoked at runtime** (`scheduler.py` does not pass DB configs) |
| Email/password (Argon2id + JWT) and Google OAuth sign-in, RBAC | Implemented | Security findings tracked in [docs/security.md](docs/security.md) (e.g., unauthenticated forecast/mutating twin routes) |
| Emergency stop & settings audit trail | Partial | Audit persisted in DB; E-stop flag held **in process memory** and ignored by the 3s ML stream |
| CSV / PDF reports (ReportLab) | Partial | Backend API works with Bearer header; `Reports.tsx` passes `?token=` in URL, causing 401 in browser |
| 3D campus simulator (11 Indian campuses, hazard drills) | Implemented | Standalone Three.js app embedded via `<iframe>` in `DigitalTwin.tsx` with its own energy model |
| SURYA Ops Android app (Capacitor 8) | Implemented | LAN HTTP polling (`10s`); evaluates alert thresholds on-device |
| Hardware adapters (REST / Modbus / MQTT) | Partial | Implemented & unit-tested in `backend/adapters/`, **not wired at runtime** |

> **About the "live" data:** No physical metering hardware is connected. Live telemetry is synthesized every 3 seconds from Open-Meteo weather, `SuryaMLForecaster.predict_realtime_point()`, and bounded random variation (`backend/services/ml_microgrid_sync.py`).

---

## Visual Tour

| View | Screenshot |
| --- | --- |
| **Landing Page (3D Scrollytelling)** | ![SURYA 3D Landing Hero](docs/images/screenshots/landing-hero.png) |
| **ML Forecasting (`P10`–`P90` Uncertainty)** | ![ML Forecast Uncertainty Chart](docs/images/screenshots/forecast-uncertainty.png) |
| **3D Campus Digital Twin** | ![3D Campus Simulator Embedded in Digital Twin](docs/images/screenshots/digital-twin-3d.png) |
| **Optimizer & Decision Audit** | ![Optimizer Decision Audit Timeline](docs/images/screenshots/optimizer-decision-audit.png) |

Additional captures (`login.png`, `reports-export.png`, `settings-policies.png`, `mobile-viewport-ui.png`) live in `docs/images/screenshots/`.

---

## Quick Start

**Prerequisites:** Python 3.11+, Node.js 22, Git. See [docs/installation-and-setup.md](docs/installation-and-setup.md) for full details.

```bash
git clone https://github.com/rasesh13/Codeverse-neural.git
cd Codeverse-neural

# 1. Backend (repository root; creates SQLite DB & seeds VIT Bhopal demo data)
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env                 # set JWT_SECRET_KEY; defaults use SQLite
uvicorn backend.main:app --reload --port 8000
# -> http://127.0.0.1:8000/docs

# 2. Web console (second terminal)
cd frontend
npm ci
npm run build:simulator              # optional: builds 3D view into frontend/public/simulator
npm run dev                          # -> http://127.0.0.1:5173 (proxies /api and /ws to :8000)
```

> **Single-worker constraint:** Run Uvicorn with **one worker** (`--workers 1`). The `DecisionScheduler`, `WebSocketManager`, `MLMicrogridSyncService`, rate limiter, and emergency-stop flag all live in process memory.

### Tests & Diagram Generation

```bash
python -m pytest                     # Backend unit & integration tests (133 tests)
python -m ruff check backend tests   # Backend linter
npm --prefix frontend run build      # TypeScript + Vite production build
npm --prefix simulator test          # Simulator unit tests (19 tests)
bash scripts/generate-diagrams.sh    # Re-render docs/diagrams/*.mmd -> SVG & PNG
```

---

## Documentation

- **[Architecture & Diagrams](docs/architecture.md)** · **[Diagram Index](docs/diagrams/README.md)**
- **[Backend](docs/backend.md)** · **[Frontend](docs/frontend.md)** · **[API Reference](docs/api-reference.md)** · **[Database](docs/database.md)**
- **[Auth & RBAC](docs/authentication-and-authorization.md)** · **[Security](docs/security.md)** · **[Deployment](docs/deployment.md)**
- **[ML & Forecasting](docs/ml-and-forecasting.md)** · **[3D Simulator](docs/simulator.md)** · **[Mobile App](docs/mobile-app.md)**
- **[Limitations & Roadmap](docs/limitations-and-roadmap.md)** · **[Known Issues](docs/KNOWN_ISSUES.md)** · **[Contributing](docs/contributing.md)**

---

## License

There is no `LICENSE` file in this repository. Ask the repository owner before reusing the code.
