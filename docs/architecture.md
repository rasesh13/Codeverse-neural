# SURYA System Architecture

This document presents the code-verified architecture of **SURYA** across system context, runtime containers, backend internals, simulated live telemetry, dispatch optimization, database schema, ML pipeline, deployment topologies, authentication/RBAC, and sequence flows.

All diagrams are stored as standalone Mermaid sources in [`docs/diagrams/`](diagrams/README.md) and rendered to SVG/PNG in [`docs/images/diagrams/`](images/diagrams/).

> **Status Legend (applies to all diagrams):**  
> - **Solid line (`-->`)**: Implemented and invoked at runtime.  
> - **Dashed line (`-.->`)**: Implemented in code, but **not wired** at runtime (or `postMessage` unconsumed).  
> - **Labelled fallback / placeholder**: Active fallback when external resources or local model weights are absent.

---

## 1. System Context

![System Context Diagram](images/diagrams/system-context.svg)

* **What it shows:** External actors (`Admin`, `Operator`, `Viewer`), client surfaces (React Web Console, embedded Three.js 3D Simulator, Capacitor Android App), the single-worker FastAPI backend, relational database, and external APIs (Open-Meteo, `wttr.in`, Google Identity Services).
* **Why it matters:** Clarifies that the 3D simulator runs its own client-side energy/weather model and its `postMessage` telemetry is not consumed by the console, while the mobile app polls the backend over LAN HTTP.
* **Key files:** `backend/main.py`, `frontend/src/App.tsx`, `simulator/src/App.jsx`, `mobile/src/App.tsx`.
* **Source:** [`docs/diagrams/system-context.mmd`](diagrams/system-context.mmd) · [PNG](images/diagrams/system-context.png)

---

## 2. Container Architecture

![Container Architecture Diagram](images/diagrams/container-architecture.svg)

* **What it shows:** The runtime boundaries inside the single-worker Uvicorn process (`REST Routers`, `WebSocketManager`, `DecisionScheduler`, `MLMicrogridSyncService`, `SuryaMLForecaster`), browser SPA + iframe, Android app, and PostgreSQL/SQLite database.
* **Why it matters:** Highlights why SURYA must run with **one backend worker**: the 10s scheduler, 3s ML stream, WebSocket connection set, rate limiter, and emergency-stop flag all reside in process memory.
* **Key files:** `backend/main.py`, `backend/ws/routes_ws.py`, `frontend/src/pages/DigitalTwin.tsx`, `mobile/src/lib/api.ts`.
* **Source:** [`docs/diagrams/container-architecture.mmd`](diagrams/container-architecture.mmd) · [PNG](images/diagrams/container-architecture.png)

---

## 3. Backend Internals & Unwired Components

![Backend Internals Diagram](images/diagrams/backend-internals.svg)

* **What it shows:** Request flow from FastAPI routers (`routes_*.py`) through domain services (`DecisionManager`, `DispatchOptimizer`, `MLMicrogridSyncService`, `SuryaMLForecaster`, `ExportService`) and repositories (`UserRepository`, `TwinRepository`, `DecisionRepository`) to SQLAlchemy models.
* **Why it matters:** Explicitly distinguishes active runtime paths from implemented-but-unwired modules (`backend/adapters/*`, `BatteryScheduler`, `VNMOptimizer`, `LoadAdvisor`).
* **Key files:** `backend/api/*.py`, `backend/services/*.py`, `backend/adapters/*.py`, `backend/db/repositories/*.py`.
* **Source:** [`docs/diagrams/backend-internals.mmd`](diagrams/backend-internals.mmd) · [PNG](images/diagrams/backend-internals.png)

---

## 4. Data Flow of "Live" Values

![Live Data Flow Diagram](images/diagrams/live-data-flow.svg)

* **What it shows:** How "live" campus values are synthesized every 3.0 seconds: Open-Meteo weather (60s TTL cache, or analytical diurnal fallback) feeds `SuryaMLForecaster.predict_realtime_point()`, which uses `DummyQuantileModel` if `D:\codes\model files for surya` is absent. `MLMicrogridSyncService` adds bounded noise, updates `AssetCurrentState` and `TelemetryPoint`, and broadcasts over `/ws`.
* **Why it matters:** Documents honestly that no physical meters or inverters are connected at runtime; real hardware adapters exist in `backend/adapters/` but are not wired.
* **Key files:** `backend/services/ml_microgrid_sync.py`, `backend/services/surya_ml_forecaster.py`, `backend/ws/websocket_manager.py`.
* **Source:** [`docs/diagrams/live-data-flow.mmd`](diagrams/live-data-flow.mmd) · [PNG](images/diagrams/live-data-flow.png)

---

## 5. Dispatch Decision Flowchart

![Dispatch Decision Flowchart](images/diagrams/dispatch-decision-flowchart.svg)

* **What it shows:** The 10-second `DecisionScheduler` execution pipeline: in-memory E-stop check, `DigitalTwinStore` snapshot loading, `ReliabilityGuard` + `ForecastEngine`, candidate generation in `DispatchOptimizer` (`0.6` cost + `0.4` carbon), persistence of `decision_cycles`/`decision_logs`/`decision_alternatives`, and WebSocket broadcast.
* **Why it matters:** Shows how explainable decisions and rejected alternatives are recorded, and why `control_commands` remains empty at runtime (`BatteryScheduler` / `VNMOptimizer` / `LoadAdvisor` receive no DB configs).
* **Key files:** `backend/services/scheduler.py`, `backend/services/decision_manager.py`, `backend/services/dispatch_optimizer.py`, `backend/services/reliability_guard.py`.
* **Source:** [`docs/diagrams/dispatch-decision-flowchart.mmd`](diagrams/dispatch-decision-flowchart.mmd) · [PNG](images/diagrams/dispatch-decision-flowchart.png)

---

## 6. Sequence Diagrams

### 6a. Email & Password Login
![Email Login Sequence](images/diagrams/seq-email-login.svg)
* **What it shows:** Rate-limited (`15/60s`) credential lookup, Argon2id verification, HS256 JWT creation (`token_version` embedded), and `localStorage` persistence.
* **Key files:** `backend/api/routes_auth.py`, `backend/services/auth_crypto.py`, `frontend/src/pages/Login.tsx`.
* **Source:** [`docs/diagrams/seq-email-login.mmd`](diagrams/seq-email-login.mmd) · [PNG](images/diagrams/seq-email-login.png)

### 6b. Google Sign-In & Role Assignment
![Google Sign-In Sequence](images/diagrams/seq-google-signin.svg)
* **What it shows:** Google ID token verification against Google JWKS, followed by role assignment: new Google users default to `OPERATOR` (unlike email signup's `VIEWER`), and a hard-coded email address (`raseshvarshney@gmail.com`) is promoted to `ADMIN`.
* **Key files:** `backend/api/routes_auth.py`, `backend/services/google_identity.py`, `frontend/src/components/GoogleSignInButton.tsx`.
* **Source:** [`docs/diagrams/seq-google-signin.mmd`](diagrams/seq-google-signin.mmd) · [PNG](images/diagrams/seq-google-signin.png)

### 6c. 10-Second Decision Cycle
![10s Decision Cycle Sequence](images/diagrams/seq-decision-cycle.svg)
* **What it shows:** End-to-end 10-second loop from `DecisionScheduler` lock acquisition through `DecisionManager`, `DispatchOptimizer`, database persistence, and WebSocket broadcast.
* **Key files:** `backend/services/scheduler.py`, `backend/services/decision_manager.py`, `backend/ws/websocket_manager.py`.
* **Source:** [`docs/diagrams/seq-decision-cycle.mmd`](diagrams/seq-decision-cycle.mmd) · [PNG](images/diagrams/seq-decision-cycle.png)

### 6d. Emergency Stop
![Emergency Stop Sequence](images/diagrams/seq-emergency-stop.svg)
* **What it shows:** Admin-only E-stop toggle via `POST /api/v1/control/emergency-stop`, recording an `AuditEvent` in the DB while toggling an **in-memory** flag on `DecisionScheduler`. Crucially, `MLMicrogridSyncService` (the 3s stream) does not check this flag.
* **Key files:** `backend/api/routes_control.py`, `backend/services/scheduler.py`, `backend/services/ml_microgrid_sync.py`.
* **Source:** [`docs/diagrams/seq-emergency-stop.mmd`](diagrams/seq-emergency-stop.mmd) · [PNG](images/diagrams/seq-emergency-stop.png)

### 6e. Report Generation (CSV / PDF)
![Report Export Sequence](images/diagrams/seq-report-export.svg)
* **What it shows:** Backend `ExportService` generating RFC 4180 CSV and ReportLab PDF responses behind `require_viewer_or_above`, contrasted with the current `Reports.tsx` UI defect (`?token=` query parameter instead of `Authorization: Bearer` header, returning 401).
* **Key files:** `backend/api/routes_export.py`, `backend/services/export_service.py`, `frontend/src/pages/Reports.tsx`.
* **Source:** [`docs/diagrams/seq-report-export.mmd`](diagrams/seq-report-export.mmd) · [PNG](images/diagrams/seq-report-export.png)

---

## 7. Database Entity-Relationship Diagram

![Database ER Diagram](images/diagrams/er-diagram.svg)

* **What it shows:** All 14 SQLAlchemy tables (`users`, `sites`, `assets`, `telemetry_points`, `asset_current_state`, `decision_cycles`, `decision_logs`, `decision_alternatives`, `control_commands`, `building_configs`, `battery_configs`, `alert_thresholds`, `vnm_sharing_rules`, `audit_events`), their primary/foreign keys, and cardinality.
* **Why it matters:** Reflects the exact schema managed by Alembic migrations `001_initial_schema.py` and `002_telemetry_decisions.py`.
* **Key files:** `backend/models/*.py`, `backend/db/migrations/versions/*.py`.
* **Source:** [`docs/diagrams/er-diagram.mmd`](diagrams/er-diagram.mmd) · [PNG](images/diagrams/er-diagram.png)

---

## 8. ML Training & Inference Pipeline

![ML Pipeline Diagram](images/diagrams/ml-pipeline.svg)

* **What it shows:** Offline training scripts (`training/step1..6_*.py`, `train_vit_bhopal_models.py`), artifact paths (`./models/` in repo vs hardcoded `D:\codes\model files for surya` in `surya_ml_forecaster.py`), `DummyQuantileModel` fallback, and `/api/v1/forecast/*` endpoints.
* **Why it matters:** Explains why cloud/dev deployments fall back to `DummyQuantileModel` despite `.joblib` files existing in `./models/`, and documents that `POST /api/v1/forecast/train-region` runs `step5` synchronously without auth.
* **Key files:** `training/*.py`, `backend/services/surya_ml_forecaster.py`, `backend/api/routes_forecast.py`.
* **Source:** [`docs/diagrams/ml-pipeline.mmd`](diagrams/ml-pipeline.mmd) · [PNG](images/diagrams/ml-pipeline.png)

---

## 9. Deployment Topologies

![Deployment Topologies Diagram](images/diagrams/deployment.svg)

* **What it shows:** Split cloud deployment (`render.yaml` + `vercel.json`) alongside self-hosted container deployment (`docker-compose.yml` + `nginx/nginx.conf`).
* **Why it matters:** Captures real deployment constraints: `backend/Dockerfile` omits `training/` (breaking `routes_forecast` import), `backend/entrypoint.sh` defaults to 4 workers (duplicating schedulers), and `Overview.tsx`/`Forecast.tsx` use relative `/api/v1/forecast/48h` fetches on Vercel.
* **Key files:** `render.yaml`, `vercel.json`, `docker-compose.yml`, `nginx/nginx.conf`, `backend/Dockerfile`, `frontend/Dockerfile`.
* **Source:** [`docs/diagrams/deployment.mmd`](diagrams/deployment.mmd) · [PNG](images/diagrams/deployment.png)

---

## 10. Authentication & RBAC Matrix

![Auth and RBAC Matrix](images/diagrams/auth-rbac-matrix.svg)

* **What it shows:** Access matrix across `Anonymous`, `Viewer`, `Operator`, and `Admin` roles versus backend endpoint groups.
* **Why it matters:** Flags unauthenticated forecast routes (including mutating `/reload`, `/train-region`, `/reset-to-zero`) and unauthenticated mutating twin routes (`/twin/reset-to-zero`, `/twin/fluctuate-*`), plus `/ws` skipping `token_version` revocation checks.
* **Key files:** `backend/api/deps.py`, `backend/api/routes_*.py`, `backend/ws/routes_ws.py`.
* **Source:** [`docs/diagrams/auth-rbac-matrix.mmd`](diagrams/auth-rbac-matrix.mmd) · [PNG](images/diagrams/auth-rbac-matrix.png)

---

## 11. Live UI Screenshots

| Screen | Capture |
| --- | --- |
| **Login** | ![SURYA Login Screen](images/screenshots/login.png) |
| **Mission Control (Live Overview)** | ![Mission Control Live Overview](images/screenshots/dashboard-live-overview.png) |
| **Digital Twin & 3D Simulator** | ![Campus Digital Twin with 3D Simulator](images/screenshots/digital-twin-3d.png) |
| **ML Forecast & Uncertainty Bands** | ![48h Forecast with P10-P90 Uncertainty Bands](images/screenshots/forecast-uncertainty.png) |
| **Optimizer & Decision Audit** | ![Optimizer Decision Audit Timeline](images/screenshots/optimizer-decision-audit.png) |
| **Reports & Export** | ![Reports and Data Export Page](images/screenshots/reports-export.png) |
| **Settings & Policies (Admin)** | ![System Settings and Policies](images/screenshots/settings-policies.png) |
| **Mobile Viewport (390×844)** | ![Console Mobile Viewport UI](images/screenshots/mobile-viewport-ui.png) |
