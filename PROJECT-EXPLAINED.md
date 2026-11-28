# SURYA — The Complete Explainer

> **A plain-language guide to what this project is, what every feature does, how it works under the hood, and what is real vs. demo.**
> Written so you can explain SURYA to a friend, a professor, a recruiter, or a panel of judges — without hand-waving.

---

## Table of Contents

1. [The one-paragraph version](#1-the-one-paragraph-version)
2. [The problem it solves](#2-the-problem-it-solves)
3. [What SURYA is, in one analogy](#3-what-surya-is-in-one-analogy)
4. [The reference site: VIT Bhopal University](#4-the-reference-site-vit-bhopal-university)
5. [The five moving parts](#5-the-five-moving-parts)
6. [Feature-by-feature deep dive](#6-feature-by-feature-deep-dive)
7. [The optimisation engine (the brain)](#7-the-optimisation-engine-the-brain)
8. [The reliability guard (the safety brake)](#8-the-reliability-guard-the-safety-brake)
9. [The ML + forecasting pipeline](#9-the-ml--forecasting-pipeline)
10. [The database (14 tables)](#10-the-database-14-tables)
11. [The API surface](#11-the-api-surface)
12. [Authentication and roles](#12-authentication-and-roles)
13. [What is real vs. what is simulated](#13-what-is-real-vs-what-is-simulated)
14. [Security posture](#14-security-posture)
15. [Known defects (honest list)](#15-known-defects-honest-list)
16. [How to run it locally](#16-how-to-run-it-locally)
17. [How it is deployed](#17-how-it-is-deployed)
18. [Glossary of every domain term](#18-glossary-of-every-domain-term)
19. [The 2-minute pitch](#19-the-2-minute-pitch)
20. [Judge / interviewer FAQ](#20-judge--interviewer-faq)
21. [Project facts sheet](#21-project-facts-sheet)

---

## 1. The one-paragraph version

**SURYA** stands for **S**mart **U**nified **R**enewable **Y**ield **A**utomation. It is an energy-management platform for **campus microgrids** — the combination of rooftop solar panels, wind turbines, battery storage, campus buildings, and a connection to the public electricity grid that you find on a modern university campus. SURYA keeps a **live digital twin** of every energy asset, **forecasts** how much sun and wind power will be available over the next 48 hours, and every 10 seconds runs an **explainable optimiser** that decides the best way to move energy around while balancing **cost** against **carbon emissions** — and it always refuses to do anything that would endanger critical loads like a research lab. The results are shown in a **React web console**, a **3D campus simulator**, and an **Android app** that pushes alerts to an operator's phone. It was built for the **Agnitia Hackathon 2026** by a 3-person team.

---

## 2. The problem it solves

### The real-world pain

Indian university campuses are small power plants that nobody is optimising.

| The problem | Why it hurts |
|---|---|
| **Time-of-Day (ToD) tariffs** | Electricity costs different amounts at different hours — as much as ₹11.50/unit at peak, ₹6.00/unit off-peak. A campus that runs its chillers at the wrong hour burns money for no reason. |
| **Solar and wind are unpredictable** | A cloud passes over, output drops 60% in two minutes. Without a forecast, you cannot plan around it. |
| **Battery degradation is expensive** | Charge and discharge a lithium battery too hard or too often and a ₹1-crore asset loses capacity in two years instead of ten. There is a hard limit (C-rate) you must not cross. |
| **Virtual Net Metering (VNM) rules** | In India, solar energy shared between buildings must follow **registered sharing ratios** that sum to exactly 100%. Get the maths wrong and the distribution company rejects your claim. |
| **Critical vs. non-critical loads** | A research lab running a −80 °C freezer must never lose power. A hostel water heater can wait an hour. Someone has to encode that priority. |
| **Nobody can explain the decisions** | Existing monitoring portals tell you what happened *yesterday*. Ask "why did the battery discharge at 3 PM?" and there is no answer. |

### What most campuses actually have

A **passive monitoring dashboard** — a screen showing numbers. It tells you the past. It cannot act, and it cannot explain.

### What SURYA tries to be

An **active operations platform** — a system that looks at the present, predicts the future, chooses an action, explains why, and records everything for audit.

> **The one-line pitch:** *"Most campus energy tools are a rear-view mirror. SURYA is a decision engine with a reason for every decision."*

---

## 3. What SURYA is, in one analogy

Think of a campus microgrid as a **small business with a cash-flow problem**, where the "cash" is electricity:

- **Solar and wind** = irregular income (arrives when the weather feels like it)
- **Battery** = a savings account (you can deposit surplus, withdraw when short)
- **Grid** = a bank that charges you interest that changes hourly
- **Buildings** = your expenses, some essential (rent) and some optional (subscriptions)
- **Carbon** = your carbon footprint, which you also want to minimise

A good finance manager does four things:

1. Knows the current balance → **digital twin**
2. Predicts next month's income → **forecasting**
3. Moves money between accounts at the right times → **dispatch optimiser**
4. Never lets the rent bounce → **reliability guard**

SURYA is that finance manager, running every 10 seconds, for a campus.

---

## 4. The reference site: VIT Bhopal University

SURYA is not generic — it ships with one fully modelled site, and all the numbers in the docs refer to it.

| Asset | ID | Capacity | Role |
|---|---|---|---|
| Solar array 1 | `solar-pv-01` | 180 kW | Rooftop PV |
| Solar array 2 | `solar-pv-02` | 120 kW | Rooftop / canopy PV |
| Wind turbine | `wind-wt-01` | 120 kW | Vertical-axis turbine |
| Battery unit 1 | `bess-unit-01` | 125 kW | Storage |
| Battery unit 2 | `bess-unit-02` | 125 kW | Storage |
| Engineering Block | `bldg-eng` | — | **essential** tier, shiftable HVAC |
| Administration Block | `bldg-admin` | — | **critical** tier, uninterruptible |
| Hostel Block | `bldg-hostel` | — | **non-critical**, shiftable water heating |
| Grid connection | `grid-mpmkvvcl-01` | — | MP Paschim Kshetra Vidyut Vitaran Co. feeder |

**Totals:** 300 kW solar + 120 kW wind + 250 kW battery + 3 buildings = **9 assets on one site (`site_id = 1`)**.

> Site 1 is hard-coded everywhere — the UI, the mobile app, and the ML stream all assume it. There is no multi-site support.

---

## 5. The five moving parts

The repository is **four independently built applications plus one offline training pipeline**. This is the single most important structural fact about the project — they are not one app with folders, they are four apps that talk to each other.

```mermaid
flowchart TB
    subgraph clients[" "]
        WEB["Web console<br/>React 18 + Vite + TS<br/>/frontend"]
        SIM["3D simulator<br/>React 19 + three.js<br/>/simulator"]
        MOB["SURYA Ops<br/>Android, Capacitor 8<br/>/mobile"]
    end
    subgraph server["FastAPI process (backend/)"]
        API["REST /api/v1/*"]
        WS["WebSocket /ws"]
        SCHED["DecisionScheduler<br/>every 10 s"]
        MLS["ML fluctuation stream<br/>every 3 s"]
        DM["DecisionManager"]
    end
    DB[("PostgreSQL<br/>or SQLite")]
    OM["Open-Meteo<br/>weather API"]

    WEB -->|"JSON + JWT"| API
    WEB -->|"WSS ?token"| WS
    WEB -->|iframe| SIM
    MOB -->|"JSON + JWT, poll 10 s"| API
    API --> DB
    SCHED --> DM
    MLS --> DM
    MLS -->|"weather"| OM
    DM --> DB
    SCHED -->|"full_cycle"| WS
    MLS -->|"twin_update"| WS
```

| Part | Path | Stack | Size | Runs where |
|---|---|---|---|---|
| **Backend API** | `backend/` | FastAPI, SQLAlchemy 2 async, Alembic, Pydantic v2, PyJWT, Argon2, ReportLab | 64 files, ~13.7k lines | Render / Docker / local Uvicorn |
| **Web console** | `frontend/` | React 18, TypeScript, Vite 5, Tailwind 3, framer-motion, GSAP, Lenis | 69 files, ~16.1k lines | Vercel / nginx |
| **3D simulator** | `simulator/` | React 19, three.js, @react-three/fiber, drei | 23 files (one is 6,660 lines!) | Built into `frontend/public/simulator/`, shown in an iframe |
| **Android app** | `mobile/` | React 19, Capacitor 8, TypeScript | 19 files, ~2.5k lines | Android phones on the same LAN |
| **ML training** | `training/` | pandas, NumPy, scikit-learn, LightGBM, XGBoost | 6 scripts | A developer's workstation only |

**Architectural style:** a **modular monolith**. One FastAPI process holds the REST API, the WebSocket hub, the optimiser, and the ML inference. There is no microservice split, no message queue, no Redis.

> **The critical consequence:** background loops, the WebSocket hub, the rate limiter, and the emergency-stop flag all live in **process memory**. This means the backend must run as **exactly one worker**. Two workers = two schedulers, two ML streams writing the same rows, an emergency stop that only stops one of them, and WebSocket clients that only see events from their own worker.

---

## 6. Feature-by-feature deep dive

### 6.1 Live digital twin

**What it means:** a software mirror of the physical campus. For every asset, the system stores the latest known state.

**What is stored per asset** (table `asset_current_state`):

| Field | Example |
|---|---|
| `operational_status` | `online` / `degraded` / `stale` / `offline` |
| `active_power_kw` | 187.4 |
| `energy_kwh` | cumulative |
| `soc_percent` | 74.2 (batteries only) |
| `health_percent` | 97.0 (state of health) |
| `temperature_celsius` | 31.5 |
| `wind_speed_ms` | 6.8 |
| `voltage_v` | 415.2 |
| `frequency_hz` | 50.01 |
| `telemetry_quality` | `good` / `suspect` / `stale` / `missing` / `invalid` |
| `observed_at`, `received_at` | two separate timestamps |

**Why two timestamps matter:** `observed_at` is when the sensor says it measured the value; `received_at` is when the server got it. If they are far apart, the data is **stale** — and a well-built operations system must show that rather than pretend the number is current.

**Campus aggregates** are computed from the current valid readings: total generation, total demand, battery power, net grid flow, plus counts of assets online / stale / offline.

**How it updates:** every 3 seconds, from the ML fluctuation stream (see §9).

### 6.2 Campus aggregates and power balance

The system maintains a physically consistent balance:

```
P_solar + P_wind + P_battery(discharge − charge) + P_grid(import − export) = P_load
```

This is not decoration — `PowerFlowDiagram` on the Overview page renders exactly this, with animated flows between solar, wind, battery, grid, and campus blocks.

### 6.3 The decision cycle (the core loop)

Every **10 seconds** (`DECISION_CYCLE_SECONDS`), and also on demand via a "Force cycle" button, the system runs this pipeline:

```mermaid
flowchart TD
    A["1. Create decision_cycles row — status STARTED"] --> B{"2. Emergency stop active?"}
    B -- yes --> Z["Update cycle to BLOCKED, return"]
    B -- no --> C["3. Load asset_current_state, compute campus aggregate"]
    C --> D["4. Forecast 4 hours × 15 min windows"]
    D --> E["5. ReliabilityGuard.assess_campus_reliability"]
    E --> F{"6. Shortfall detected?"}
    F -- yes --> G["Emit reliability / load-shedding decisions"]
    F -- no --> H
    G --> H["7. DispatchOptimizer: build up to 5 candidates, score, pick winner"]
    H --> I{"8. Battery configs passed?"}
    I -- yes --> J["BatteryScheduler per unit → ControlCommand if closed loop"]
    I -- no --> K{"9. VNM rules passed?"}
    J --> K
    K -- yes --> L["VNMOptimizer: allocate kWh per building"]
    K -- no --> M{"10. Building configs passed?"}
    L --> M
    M -- yes --> N["LoadAdvisor: shift flexible loads"]
    M -- no --> O["11. Persist decisions + ALL alternatives"]
    N --> O
    O --> P["12. Status: DEGRADED if forecast degraded / quality bad / stale assets, else COMPLETED"]
    P --> Q["13. Broadcast full_cycle over WebSocket"]
```

**Four entry points** all call the same `DecisionManager.run_decision_cycle`:

1. `DecisionScheduler._loop` — every 10 s
2. `POST /api/v1/control/force-cycle` — manual, operator or admin
3. `MLMicrogridSyncService.apply_ml_prediction` — the "zero to ML" demo
4. Every **eighth step** of the ML fluctuation stream (~every 24 s)

**Cycle statuses:** `started` → `completed` / `degraded` / `blocked` / `failed`. Nothing is allowed to silently half-succeed.

**Concurrency control:** an `asyncio.Lock` means a second cycle triggered while one is running is skipped, and `force-cycle` returns HTTP `409`. Failures increment `consecutive_failures` and appear on `/health/scheduler`; the loop keeps going.

> ⚠️ **Important wiring gap:** every runtime caller invokes `execute_cycle()` with **no** `building_configs`, `battery_configs`, or `vnm_rules`. Steps 8, 9, and 10 above are therefore **always skipped**. The running system produces only **dispatch** decisions (plus reliability decisions in an emergency). It never produces battery, VNM, or load-shift decisions, and never a control command. Evidence: the local dev database had **889 cycles, 865 decision logs, 0 control commands**. Those three services exist and are unit-tested — they are just never called in the live path.

### 6.4 Explainable decisions

Every cycle persists three things:

| Table | What it holds |
|---|---|
| `decision_logs` | The **winner** — action, setpoint, reason, confidence, expected savings (₹), carbon impact (kg), context JSON |
| `decision_alternatives` | **Every rejected candidate** — its score, cost component, carbon component, and *why* it was rejected |
| `decision_cycles` | The cycle envelope — status, input snapshot hash, timing, health summary |

**Why this matters:** this is the rarest feature in energy dashboards. A normal dashboard says *"Battery discharging at 80 kW."* SURYA says:

> *"Battery discharging at 80 kW — selected `cand-02-cost-min` with score 0.312 (cost 0.28 × 0.6 + carbon 0.36 × 0.4). Rejected `cand-04-conservative-res` (score 0.641, no savings during ₹12.00 peak tariff) and `cand-05-grid-export` (score 0.812, export credit ₹3.50/kWh below import cost)."*

That is the difference between a monitor and an operator tool.

**Audit integrity:** decision and audit records are **append-only by application convention** — corrections use compensating records, not destructive updates. (Caveat: nothing in the database *prevents* an update, so it is a convention, not an enforced guarantee.)

### 6.5 Virtual Net Metering (VNM)

**The concept:** when one building's solar panels generate more than that building needs, Indian regulation lets the surplus be credited to another building's meter on the same campus — but only according to **registered sharing ratios**.

**What SURYA implements** (`vnm_optimizer.py`):

- Ratios per building in `vnm_sharing_rules`, each between 0 and 1
- Constraint: **Σαᵢ = 1.000** (must sum to exactly 100%)
- Two allocation strategies:
  - **Proportional** — split strictly by configured ratio
  - **Critical-first** — give Tier-1 critical buildings solar up to their measured consumption first, then distribute the remainder proportionally
- Output: allocated **kWh** + **₹ value**, with the tariff and rule version stored for audit
- `rule_version` increments whenever a ratio changes, so you can always prove which rules were in force

**Honest caveat:** SURYA does *not* claim regulatory compliance. It says so explicitly — you cannot claim compliance without a documented jurisdiction and administrator-configured rule version, and this is a hackathon prototype.

> ⚠️ As noted in §6.3, the VNM optimiser is **never invoked at runtime** — no rules are passed into the cycle.

### 6.6 Load shifting (demand-side management)

**The concept:** move a flexible load from an expensive hour to a cheap hour. Run the HVAC harder at 11 AM when solar is surging and cheap, and let the building coast at 3 PM when the tariff peaks.

**What `load_advisor.py` produces** per recommendation:

- Load ID and start/end shift window
- Expected surplus or deficit it is moving into
- Estimated ₹ savings
- Comfort / operational constraints
- A confidence score

**Guard rails:** only loads explicitly marked flexible get a recommendation. A recommendation is **not** an executed action — it needs to be accepted and supported by an adapter.

> ⚠️ Also never invoked at runtime (no building configs passed).

### 6.7 Battery health protection

**Non-negotiable physical constraints** (`battery_configs` defaults):

| Constraint | Default | Why |
|---|---|---|
| `min_soc` | **10.0 %** | Never fully drain — destroys lithium cells |
| `max_soc` | **95.0 %** | Never fully saturate — also degrades cells |
| `reserve_floor` | **20.0 %** | Energy below this is reserved for emergencies only, never for tariff arbitrage |
| `max_charge_power_kw` | **200.0 kW** | ≈ 0.5C for a 400 kWh pack |
| `max_discharge_power_kw` | **200.0 kW** | Same |
| `round_trip_efficiency` | **0.92** | 8% lost going in and out |
| `health_floor` | **70.0 %** | Below 70% state of health the unit needs replacement |

**C-rate explained:** the rate at which you charge relative to capacity. 0.5C on a 400 kWh pack = 200 kW. Capping at 0.5C roughly **doubles cycle life** versus aggressive fast charging. This is the single biggest money-saver in the whole system.

**The two-pool model** (`reliability_guard.calculate_battery_discharge_capacity`):

```
SoC  0%────────10%────────20%────────────────95%────100%
     │ unusable │ emergency │     ECONOMIC      │ dead │
     │          │  reserve  │   (can trade)     │      │
```

Only the **economic** pool above 20% may be discharged for cost or carbon reasons. The emergency reserve between 10% and 20% is untouchable except to keep critical loads alive.

### 6.8 The reliability guard

**The core design principle:** reliability is a **hard constraint, not a score bonus.** A cheap, low-carbon strategy that would drop a critical load is rejected outright — it never even reaches the scoring stage.

What the guard does:

1. Maintains a configurable reserve floor for critical loads
2. Prevents battery discharge below `min_soc`
3. Detects projected shortfall over the configured horizon
4. Protects critical buildings before essential, essential before non-critical
5. Produces a **deterministic** shedding priority list (same inputs → same order, always)
6. Rejects economic actions that would violate reserve or critical-load coverage
7. Emits an explicit reliability decision when emergency protection kicks in

**Shedding order on shortfall:** non-critical → essential → critical. In the demo site, that means the **hostel water heaters shed first**, then engineering HVAC, and the **administration block's uninterruptible loads last**.

### 6.9 CSV and PDF reporting

`export_service.py` builds two formats:

- **CSV** — RFC 4180 compliant, with `#` comment lines at the top disclosing the period, timezone, currency, tariffs, carbon factor, and data-quality limitations
- **PDF** — formatted executive summary via **ReportLab**

Both aggregate `decision_logs` over a date range and include totals for generation, carbon displaced, and arbitrage savings.

> ⚠️ The API works. The **console download buttons fail with 401** because `Reports.tsx` opens `/api/v1/export/csv?token=…` in a new tab — and the backend only reads the `Authorization` header, not a query parameter.

### 6.10 Real-time WebSocket streaming

**Endpoint:** `GET /ws?token=<jwt>`

**Versioned envelope** on every message:

```json
{
  "version": 1,
  "type": "twin_update",
  "message_id": "uuid",
  "sent_at": "2026-10-09T14:22:31.004Z",
  "request_id": "uuid-or-null",
  "data": { }
}
```

**Event types:**

| Type | Sent when | Contains |
|---|---|---|
| `twin_update` | every 3 s | asset states, campus aggregates, weather, physics baseline |
| `full_cycle` | after each decision cycle | decisions, alternatives summary, quality, command outcomes |
| `alert` | on alert change | **never sent by the backend** — the type exists but no code emits it |
| `health` | on health change | adapter, DB, scheduler health |
| `error` | on safe client error | request ID |

**Client behaviour:** 15 s ping, exponential-backoff reconnect `min(1000·2ⁿ + jitter, 30000)` ms with no limit, and a **staleness timer** — after 30 s without a message the UI flips every badge to "Stale" rather than showing frozen numbers as if they were live. That is a genuinely mature detail.

### 6.11 Alerts — and where they actually live

This is a subtle but important design point:

| Layer | What it does |
|---|---|
| **Backend** | `alert_thresholds` table exists and is editable via API. **No code evaluates it.** The `alert` WebSocket type is never emitted. |
| **Android app** | Evaluates rules **on the device** and raises local notifications. This is the only place alerting actually works. |
| **Web console** | Shows WebSocket alerts (which never arrive) **plus three hard-coded demo alerts**. "Acknowledge" is local-only. |

**The on-device rules** (`mobile/src/lib/alerts.ts`):

| Rule | Condition | Severity |
|---|---|---|
| `battery-soc` | Avg SoC < 15% / < 25% | critical / warning |
| `grid-import` | `grid_import_kw` > 450 | warning |
| `telemetry-stale` | data age > 120 s | warning |
| `asset-<id>` | offline/fault/tripped, or quality `bad` | critical / warning |
| `temp-<id>` | Battery temp > 45 °C | critical |
| `optimizer-cycle` | Latest cycle failed / degraded | critical / warning |
| `emergency-stop` | E-stop reported active | critical |
| `connection` | 3 consecutive refresh failures | warning |

Alert lifecycle is well designed: an alert opens when its condition appears, resolves when it clears, and a **severity change resolves the old alert and opens a new one** — so an escalation notifies again instead of staying silent. History caps at 150 entries.

### 6.12 Emergency stop

**Triggered by:** Settings page button (admin) or press-and-hold in the Android Control tab.

**What happens:**
1. `POST /api/v1/control/emergency-stop {active, reason}` — reason must be 3–255 chars
2. `scheduler.set_emergency_stop(True)` sets the flag, forces `closed_loop_enabled = False`
3. An `audit_events` row records it permanently
4. Every subsequent scheduler cycle is recorded as **`BLOCKED`** with no decisions

**Three honest limitations:**

- The flag is **in memory** — lost on restart, not shared between workers
- The **ML stream keeps updating twin values**, and its periodic decision cycles **do not check the flag**
- No adapter exists, so no physical setpoint is actually frozen

This is documented in `security.md` as finding **S12** and in the defect table as **D7**.

### 6.13 Roles and permissions

| You can… | Viewer | Operator | Admin |
|---|:-:|:-:|:-:|
| See dashboards, decisions, reports | ✔ | ✔ | ✔ |
| Force an optimisation cycle | | ✔ | ✔ |
| Acknowledge a control command | | ✔ | ✔ |
| Open Settings (policy, VNM, thresholds, tiers) | | | ✔ |
| Emergency stop | | | ✔ |

- Email/password signup → new users get **`viewer`**
- Google sign-in → new users get **`operator`** (finding S5 — arguably too generous)
- **First account in an empty database** becomes **admin**
- Role changes require direct database edits — **no user-management screen exists**

### 6.14 The 3D campus simulator

**What it is:** a standalone React 19 + three.js app that renders **11 Indian campuses** as interactive 3D models. The flagship is VIT Bhopal University.

**What you can do:**
- Left-drag to rotate, right-drag to pan, scroll to zoom
- Toggle **weather scenarios**: clear, monsoon, storm, winter, night
- Run **hazard drills**: overload, transformer fire, battery thermal runaway, solar DC fire, wind overspeed, lightning
- Pick camera presets
- Search the campus list

**What is in it:**
- `CampusScene.jsx` — 6,660 lines of VIT Bhopal geometry
- `energyIntelligence.js` — its own energy model: PV wiring, turbine power curve, BESS C-rate and reserve, diesel backup, losses, financial and carbon metrics
- `weather.js` — live weather from **wttr.in** with **Open-Meteo** as backup, cached in `localStorage`

**Integration with the console:** embedded as `<iframe src="/simulator/index.html?embed=1#vit-bhopal">` in the Digital Twin tab, with full-screen and open-in-new-tab buttons.

> ⚠️ **The simulator does not read backend telemetry.** It runs its own physics model, so its numbers will not match the dashboard. It posts `surya:campus-telemetry` messages to its parent window — and the console **does not listen**. It is a beautiful, self-contained visualisation, not a live twin.

### 6.15 The Android app — SURYA Ops

| Aspect | Detail |
|---|---|
| Package | `in.surya.ops`, React 19 + Capacitor 8 |
| Tabs | Home, Alerts, Energy, Insights, Control (+ Settings overlay) |
| Transport | Capacitor native HTTP — **no CORS**, cleartext HTTP allowed |
| Polling | Every 10 s foreground (configurable 5–60 s); ~15 min background |
| Alerting | **On-device rules + local notifications** (3 channels: critical, warning, updates) |
| WebSocket | None |
| Google sign-in | None |
| Server address | Pre-filled hard-coded LAN IP on port **8010**, user-editable, last value remembered |
| Background | Capacitor background-runner, WorkManager minimum 15 min, subscribes to a subset of rules (SoC, grid import, offline assets, E-stop) |
| Demo mode | "Explore demo" runs a fully offline time-of-day fake microgrid with no backend |

**Honest limitations:** LAN-only HTTP, no push notifications from the server, no token refresh, single site, `versionCode` fixed at 1.

---

## 7. The optimisation engine (the brain)

This is the part worth understanding properly. Everything else is plumbing; this is the product.

### 7.1 The objective function

For each candidate strategy `c`:

$$
\text{score}(c) = w_{\text{cost}} \cdot \text{norm\_cost}(c) + w_{\text{carbon}} \cdot \text{norm\_carbon}(c)
$$

- `w_cost + w_carbon = 1` (default **0.6 / 0.4**, validated at startup to ±1e-4)
- Normalisation is **min–max across the candidate set within the cycle**, so scores are only comparable inside one cycle — which is correct, because that is the only comparison that matters.
- **Lower is better.**

The weights are admin-tunable from the Settings page (`PUT /api/v1/settings/control-policy`), and the scheduler picks up the new values **without a restart**.

### 7.2 The five candidate strategies

Every cycle generates up to five dispatch candidates:

| ID | Name | Battery behaviour |
|---|---|---|
| `cand-01-self-cons` | **Self Consumption** | Charges with surplus if renewables cover demand; otherwise discharges to cover the deficit |
| `cand-02-cost-min` | **Cost Minimization** | Discharges up to the deficit to avoid expensive import |
| `cand-03-carbon-min` | **Carbon Minimization** | Discharges up to the deficit — *same power as cost-min, different label* |
| `cand-04-conservative-res` | **Conservative Reserve** | 0 kW — battery idle, maximum safety margin |
| `cand-05-grid-export` | **Grid Export Support** | 0 kW — added only if renewables > 0, sells surplus to the grid |

> **Note on cand-03:** carbon-min and cost-min produce identical battery power. They differ only in label and in how the score is computed. With a flat grid emission factor (0.82 kg/kWh for everything), minimising cost and minimising carbon genuinely coincide — because import volume is the only variable. So this is mathematically defensible, not a bug, but it does mean the carbon dimension only bites when the emission factor varies by time — which it currently does not.

### 7.3 What each candidate is evaluated on

For every candidate the engine computes:

1. **Grid import and export** — limits of **1,000 kW import** and **500 kW export**
2. **Interval cost** (`CostOptimizer`) — import cost − export credit + battery degradation cost
3. **Interval emissions** (`CarbonOptimizer`) — grid import × 0.82 kg CO₂e/kWh
4. **Reliability margin** — how much headroom remains before a shortfall

### 7.4 The tie-breakers (deterministic)

If two candidates score identically, the winner is chosen by, in order:

```
1. Feasible candidates before infeasible
2. Higher reliability margin
3. Lower carbon
4. Lower cost
5. Candidate ID (alphabetical)
```

Rule 5 exists purely so the same inputs always produce the same decision. **Determinism is a feature** — an audit trail is worthless if the same conditions can produce two different answers.

### 7.5 The emissions factor problem

There are **three different carbon factors** in the codebase:

| Value | Where |
|---|---|
| **0.716** kg CO₂e/kWh | `Settings` (the configurable one) |
| **0.82** kg CO₂e/kWh | Optimisers, UI, exports, demo guide (the CEA figure) |
| **0.74** kg CO₂e/kWh | ML regional models |

The real Central Electricity Authority baseline for the Indian grid is **0.82**, so the optimisers and UI are using the right number — but the setting that *looks* authoritative (0.716) is not the one in force. Logged as defect **D11**. Same story with tariffs: settings say ₹8.50 import, the decision manager hard-codes ₹9.50.

### 7.6 Cost model

```
interval_cost = (grid_import_kw × import_tariff)
              − (grid_export_kw × export_tariff)
              + (battery_throughput_kwh × degradation_cost)   ← when configured
```

**Demo tariffs** (MPMKVVCL time-of-day, hard-coded in the Grid page):

| Period | Import (₹/kWh) | Export (₹/kWh) |
|---|---|---|
| Off-peak | 6.00 | 3.50 |
| Normal | 8.50 | 3.50 |
| **Peak** | **12.00** | 3.50 |

Negative interval cost is possible and desirable — it means you earned money exporting.

---

## 8. The reliability guard (the safety brake)

The guard runs **before** candidate generation, and it has veto power.

### 8.1 Supply adequacy check

```
available = current_generation
          + usable_battery_discharge      (SoC above 20%)
          + grid_capacity                 (up to 1000 kW import)

if available < demand:  → SHORTFALL
```

### 8.2 What a shortfall produces

A **deterministic shedding list**, ordered by criticality tier:

| Order | Tier | Example on the demo site |
|---|---|---|
| 1st | `non_critical` | Hostel water heating |
| 2nd | `essential` | Engineering block HVAC |
| 3rd | `critical` | Administration block uninterruptible loads |

Plus an explicit reliability decision recorded in `decision_logs` with `decision_type = "reliability"`, so there is a permanent record that automation protected the site.

### 8.3 Why "hard constraint" matters

Consider a strategy that would save ₹4,000 by draining the battery to 12% during peak tariff. The optimiser would *love* it — great cost score. But:

- 12% is below the 20% reserve floor
- The reserve exists so a grid outage at 3 PM does not kill the research freezer

The reliability guard rejects the candidate **before scoring**. It never becomes a scored option. This is the correct architecture: **you cannot out-score a safety constraint.**

---

## 9. The ML + forecasting pipeline

SURYA has **two completely separate forecasting paths**. Confusing them is the most common mistake people make when reading this repo.

### 9.1 Path A — the heuristic forecast (always works)

`forecast_engine.py` → `generate_campus_forecast()`

- Horizon: **4 hours, 15-minute resolution** (16 buckets)
- Method: diurnal solar factor (a sine-squared curve peaking at solar noon) + persistence of current values
- Needs **no model files**, no network, no dependencies
- Used inside **every decision cycle**
- Flags `degraded` confidence when input data quality is poor

This is the path that actually drives decisions in production. It is simple, explainable, and always available.

### 9.2 Path B — the ML forecaster (the fancy one)

`agnitia_ml_forecaster.py` → the `ml_forecaster` singleton

- Horizon: **48 hours, hourly**
- Models: **LightGBM** and **XGBoost quantile regressors**, three each (P10 / P50 / P90) for three targets (solar, wind, demand)
- Expected artifacts: **18 joblib files** for grid models + regional models per region
- Powers: `/api/v1/forecast/*` routes, the **Forecast page**, and the **live fluctuation stream**

**Regions with coordinates:** Bhopal (300 kW solar / 120 kW wind), Gujarat, Tamil Nadu, Rajasthan, and an all-India reference.

**Weather source:** Open-Meteo `current=` fields — temperature, humidity, DNI, diffuse irradiance, shortwave (GHI), wind speed and direction, cloud cover. Cached **60 seconds** per region. Falls back to the last cached value, then to a time-of-day solar model.

### 9.3 The quantile bands (P10 / P50 / P90)

This is a genuinely good design choice. Instead of a single number, the forecast gives a **range**:

| Band | Meaning | How an operator uses it |
|---|---|---|
| **P10** | Pessimistic — only 10% chance actual output is lower | Plan conservatively: "even in the bad case we have this much" |
| **P50** | Median — the best single guess | Normal planning |
| **P90** | Optimistic — only 10% chance actual output is higher | Do not promise this to anyone |

Point forecasts hide risk. Quantile bands make risk visible. If P10 and P90 are far apart, the day is uncertain and you should hold more reserve.

### 9.4 The model loading problem (be honest about this)

```python
MODEL_DIR = Path(r"D:\codes\model files for agnitia hack it")
```

**No model artifacts are committed to the repository.** On any machine without that exact Windows path — including Render, Docker, CI, and your laptop — this happens:

| What | Effect |
|---|---|
| `self.models` | Filled with `DummyQuantileModel` instances that predict a **constant** `50 × {0.85, 1.0, 1.15}` |
| Metrics | Replaced by **generated placeholder numbers**, not real evaluation results |
| `is_ready()` | **Returns `true` anyway** ← the dangerous part |

So the deployed demo shows a beautiful ML forecast page with accuracy metrics — and those metrics are fabricated defaults. The `README` is admirably upfront about this (`⚠️ Partial: real models load only from a local path`), but `is_ready()` returning `true` means nothing in the system can detect the difference.

**The fix** (roadmap item 3): make the path a `MODEL_DIR` setting, ship the artifacts or download them from object storage, and expose real-vs-dummy status on `/health/ready`.

### 9.5 The live fluctuation stream — where "live" data comes from

`ml_microgrid_sync.py` runs **every 3 seconds**, started at boot. This is the single most important thing to understand about the project.

**Each step:**

1. **Get weather** from Open-Meteo (60 s cache), add small Gaussian noise to GHI, wind, temperature
2. **Compute a physics baseline:**
   - **Solar:** `300 kW × (GHI / 1000) × 0.85`, then derate **0.4 % per °C** above 25 °C cell temperature
   - **Wind:** 120 kW on a cubic power curve — cut-in **1.5 m/s**, rated **12 m/s**, cut-out **25 m/s**
3. **Get P10/P50/P90** from `predict_realtime_point` (real models or dummy)
4. **Mean-revert** the previous solar, wind, and demand values toward P50 with Gaussian noise — so values drift smoothly instead of jumping randomly
5. **Derive** battery and grid flows from the balance equation
6. **Add realistic noise** to electrical quantities: voltage **415 ± 0.4 V**, frequency **50 ± 0.02 Hz**
7. **Write** `asset_current_state` + one `telemetry_points` row per asset, commit
8. **Broadcast** `twin_update`
9. **Every 8th step** (~24 s): run a decision cycle and broadcast `full_cycle`

**So the numbers on the dashboard are modelled, not measured.** Real weather goes in; the physics and ML turn it into plausible power values. This is why it responds convincingly to real conditions — a cloudy day in Bhopal genuinely lowers the solar reading.

### 9.6 The offline training pipeline

Six scripts in `training/`, run manually on a workstation:

| Script | Input | Output |
|---|---|---|
| `step1_fast_extract.py` | Zip of monthly **SCADA Excel** files (demand, solar, wind) | `processed/hourly_energy_2021_2025.parquet` |
| `step2_train_models.py` | That parquet | Persistence baseline vs. LightGBM vs. XGBoost quantile models for solar/wind/demand; `feature_metadata.json`; `evaluation_metrics.json` |
| `step3_fetch_regional_weather.py` | Open-Meteo **archive** API | Regional hourly weather + `regional_profiles.json` |
| `step4_train_regional_models.py` | Regional weather | Per-region LightGBM quantile models + `regional_evaluation_metrics.json` |
| `step5_test_and_train_custom_region.py` | Coordinates, or a custom CSV/Parquet | Walk-forward validation (physics vs. LightGBM vs. XGBoost) + new regional models |
| `step6_train_site_scada_models.py` | Plant generation + weather CSVs, `Turbine_Data.csv` | Site-level inverter and turbine models + `site_evaluation_metrics.json` |

**Metrics computed:** MAE, RMSE, MAPE, R², and **[P10, P90] empirical coverage rate** (what fraction of actuals fell inside the predicted band — the honest way to score a quantile model).

**Honest caveat:** the source datasets are **not in the repository** and their provenance/licensing is undocumented. Training cannot be reproduced from the repo alone. Every script also hard-codes `D:\codes\...` paths.

---

## 10. The database (14 tables)

### 10.1 Stack

| Aspect | Implementation |
|---|---|
| ORM | SQLAlchemy 2.0 **async** (`AsyncEngine`, `AsyncSession`, typed `Mapped[...]`) |
| Dev / test | **SQLite** via `aiosqlite` (`sqlite+aiosqlite:///./surya_dev.db`) |
| Production | **PostgreSQL** via `asyncpg` |
| URL normalisation | `postgres://` and `postgresql://` auto-rewritten to `postgresql+asyncpg://` (Render hands out the former) |
| Migrations | **Alembic**, 2 revisions |
| Sessions | One per request via `get_db()`, rolls back on exception, always closes |

### 10.2 Schema creation has two paths (a real trap)

| `ENVIRONMENT` | Schema | Demo seed |
|---|---|---|
| `development`, `test` | `Base.metadata.create_all` at startup | Always seeds VIT Bhopal |
| `staging`, `production` | **Not created** — you must run `alembic upgrade head` | Only if `SEED_DEMO_DATA=true` |

> **The trap:** in development, `create_all` means a model change works locally **without a migration** — then fails in production. Every model change needs an Alembic revision.

### 10.3 Table map

```mermaid
erDiagram
    users ||--o{ audit_events : "user_id"
    users ||--o{ alert_thresholds : "updated_by"
    users ||--o{ vnm_sharing_rules : "updated_by"
    sites ||--o{ assets : "site_id"
    assets ||--o{ assets : "parent_asset_id"
    assets ||--o| building_configs : "asset_id"
    assets ||--o| battery_configs : "asset_id"
    assets ||--o{ vnm_sharing_rules : "building_asset_id"
    assets ||--o{ telemetry_points : "asset_id"
    assets ||--o| asset_current_state : "asset_id (PK)"
    sites ||--o{ decision_cycles : "site_id"
    decision_cycles ||--o{ decision_logs : "cycle_id"
    decision_cycles ||--o{ decision_alternatives : "cycle_id"
    decision_logs ||--o{ control_commands : "decision_id"
    assets ||--o{ control_commands : "target_asset_id"
```

### 10.4 Grouped by purpose

**Identity & config (8 tables)**
- `users` — email, Argon2id hash, Google subject, role, active flag, **`token_version`** (increment = revoke all tokens)
- `sites` — name, timezone (`Asia/Kolkata`), jurisdiction (`India`), currency (`INR`), config version
- `assets` — slug PK (`solar-pv-01`), type enum, parent FK, rated capacity, adapter mapping
- `building_configs` — criticality tier, flexible-load policy, peak load
- `battery_configs` — the SoC/reserve/power/efficiency/health limits from §6.7
- `alert_thresholds` — metric, value, unit, severity (**stored but never evaluated**)
- `vnm_sharing_rules` — building, ratio, **rule version**, jurisdiction, effective dates
- `audit_events` — event type, actor, action, resource, details JSON

**Telemetry (2 tables)**
- `telemetry_points` — the time-series history. Indexed on `(asset_id, metric_name, observed_at)`
- `asset_current_state` — latest value per asset, PK = `asset_id`. This is what all twin endpoints read

**Decisions (4 tables)**
- `decision_cycles` — UUID PK, site, status, **input snapshot hash**, timing, health summary
- `decision_logs` — the chosen decision: type, action, setpoint, ₹ savings, kg CO₂, reason, confidence
- `decision_alternatives` — every rejected candidate with score, cost, carbon, rejection reason
- `control_commands` — idempotency key (unique), target, setpoint, status, validity window, adapter response

### 10.5 A subtle enum gotcha

All enums use `native_enum=False`, so they store as `VARCHAR` — and SQLAlchemy stores the **member name**, not the value. Inspection of the local DB shows `users.role = 'ADMIN'` (uppercase).

But the Alembic migrations declare **lowercase** `server_default` values (`server_default="viewer"`). Those defaults only fire on raw SQL inserts, and would produce a value the ORM cannot load. **Always insert through the ORM.** Logged as defect **D12**.

### 10.6 Data growth (no retention job)

| Writer | Rate | Daily volume |
|---|---|---|
| ML stream → `telemetry_points` | 9 rows every 3 s | **~259,000 rows/day** |
| Scheduler → cycles + logs + alternatives | ~6 rows every 10 s | **~52,000 rows/day** |

`TELEMETRY_RETENTION_DAYS` and `DECISION_AUDIT_RETENTION_DAYS` exist in `Settings` — but **no code purges anything**. On a free-tier Render Postgres, storage fills up and the instance eventually expires. There is also **no backup tooling** in the repo.

---

## 11. The API surface

All protected routes live under `/api/v1` and use Bearer authentication. Errors return a typed envelope: `{code, message, request_id, details?}`.

### Authentication
| Method | Path |
|---|---|
| POST | `/api/v1/auth/signup` |
| POST | `/api/v1/auth/login` |
| POST | `/api/v1/auth/google` |
| GET | `/api/v1/auth/me` |
| POST | `/api/v1/auth/logout` |

### Health
| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness only |
| GET | `/health/ready` | DB + adapter + scheduler + config readiness |
| GET | `/health/scheduler` | Last cycle, next cycle, lock state, failure count |

### Digital twin & telemetry
| Method | Path |
|---|---|
| GET | `/api/v1/twin/site` |
| GET | `/api/v1/twin/buildings` |
| GET | `/api/v1/twin/assets` |
| GET | `/api/v1/twin/live` |
| GET | `/api/v1/telemetry/series` |

### Decisions & reports
| Method | Path |
|---|---|
| GET | `/api/v1/decisions` (paginated, filtered) |
| GET | `/api/v1/decisions/latest` |
| GET | `/api/v1/decisions/{id}` |
| GET | `/api/v1/decisions/stats` |
| GET | `/api/v1/export/csv` |
| GET | `/api/v1/export/pdf` |
| GET | `/api/v1/export/stats` |

### Settings (admin writes)
| Method | Path |
|---|---|
| GET/PUT | `/api/v1/settings/alert-thresholds/{id}` |
| GET/PUT | `/api/v1/settings/building-tiers/{id}` |
| GET/PUT | `/api/v1/settings/vnm-sharing-rules/{id}` |
| GET/PUT | `/api/v1/settings/assets/{id}` |
| GET/PUT | `/api/v1/settings/control-policy` |

### Control
| Method | Path | Role |
|---|---|---|
| POST | `/api/v1/control/force-cycle` | operator+ |
| POST | `/api/v1/control/commands/{id}/acknowledge` | operator+ |
| POST | `/api/v1/control/emergency-stop` | **admin only** |

### ML / forecast (⚠️ unauthenticated)
`/api/v1/forecast/{48h, metrics, regions, weather-live, site-metrics, reload, train-region}`
`/api/v1/twin/{reset-to-zero, apply-ml-prediction, fluctuate-step, fluctuate-stream/start|stop, ml-comparison}`

### WebSocket
`GET /ws?token=<jwt>` — see §6.10

---

## 12. Authentication and roles

### Token design

| Aspect | Choice |
|---|---|
| Algorithm | **HS256** (HMAC-SHA256) |
| Lifetime | **120 minutes** |
| Claims | `user_id`, `role`, `iat`, `exp`, **`token_version`** |
| Revocation | Increment `users.token_version` → every issued token becomes invalid |
| Password hashing | **Argon2id** — time cost 3, memory **64 MiB**, parallelism 4 |
| Google | RS256 ID-token verification against Google's JWKS (cached 6 h), run in a thread |

### Why Argon2id at 64 MiB is a good sign

Argon2id is memory-hard, which means an attacker cannot parallelise password cracking with GPUs cheaply — each guess needs 64 MiB of RAM. Combined with time cost 3, this is a modern, defensible choice for a hackathon project. Most student projects use `md5` or `bcrypt` with default rounds.

### The role bootstrap

- **First account in an empty database → admin.** This is an explicit, documented bootstrap — not a backdoor.
- Everyone after that: signup → `viewer`, Google → `operator`
- Role changes require **direct DB edits**; there is no user-management API

### The Google privilege escalation (finding S4)

```python
# backend/api/routes_auth.py — google_auth
if email == "<a specific hard-coded personal email>":
    role = "admin"
```

One **hard-coded personal email address** is promoted to admin on every Google sign-in. This is tied to a person, exists in public source, and cannot be audited or revoked. It needs to be removed and replaced with a configurable bootstrap admin list.

---

## 13. What is real vs. what is simulated

This is the most important section in this document. If you explain this project to anyone technical, lead with honesty here.

| Component | Status | Reality |
|---|---|---|
| Digital twin API + campus aggregates | ✅ **Real** | Genuine computation over stored state |
| Decision scheduler + cycle persistence | ✅ **Real** | Actually runs every 10 s, writes real rows |
| Dispatch optimizer + scoring + alternatives | ✅ **Real** | Real maths, real candidate generation, real audit trail |
| Reliability guard | ✅ **Real** | Real constraint enforcement |
| WebSocket streaming + reconnect + staleness | ✅ **Real** | Production-quality client behaviour |
| Auth (JWT, Argon2id, roles, rate limiting) | ✅ **Real** | Properly implemented |
| CSV / PDF export **API** | ✅ **Real** | ReportLab PDF, RFC 4180 CSV |
| **Live telemetry values** | ⚠️ **Modelled** | Generated every 3 s from real weather + physics + ML P50 + noise. **No metering hardware is connected.** |
| **ML models** | ⚠️ **Dummy in deployment** | Real models exist only on one laptop at `D:\codes\...`; everywhere else predicts a constant 50 kW |
| **ML accuracy metrics** | ⚠️ **Placeholder** | Generated defaults, not evaluation results |
| Battery scheduling | ⚠️ **Never called** | Implemented + unit-tested, not wired into the cycle |
| VNM allocation | ⚠️ **Never called** | Same |
| Load-shift advice | ⚠️ **Never called** | Same |
| Control commands | ⚠️ **Never created** | Requires battery configs + closed loop; neither happens |
| Hardware adapters (REST/Modbus/MQTT) | ⚠️ **Never wired** | Implemented + tested; nothing constructs one outside tests |
| Telemetry quality evaluation | ⚠️ **Unused** | Only adapters and tests use it |
| Server-side alerting | ❌ **Not implemented** | Thresholds stored, never evaluated |
| Data retention / purging | ❌ **Not implemented** | Tables grow forever |
| 3D simulator ↔ backend link | ❌ **Does not exist** | Simulator runs its own model; console ignores its messages |
| Frontend fallback data | ⚠️ **Fabricated** | 7 pages show hard-coded "realistic" values on API failure |

### The honest one-sentence summary

> **SURYA's engineering skeleton is production-shaped — async backend, real migrations, proper auth, deterministic optimisation with full audit trails. Its substance is demo-grade — no meters, models that load from one laptop path, and three "wired" optimisation modules that never actually run.**

### The documentation drift

`spec.md` and `PLAN.md` are a **22-section absolute prohibition** on simulation:

> *"The simulator must not be implemented in any way. The implementation MUST NOT include: a physics simulator, synthetic energy generator, scenario engine, accelerated clock, or demo playback mode... A frontend 3D campus simulator or a build step that produces simulator assets... Do not create a simulator directory or rename a 3D simulator into a disguised equivalent."*

Meanwhile `simulator/` exists with 54 files and 6,660 lines in one of them. The team later rewrote the README to say production adapters ingest authentic telemetry "while visual simulations and analytical fallbacks exist as resilient demonstration backups." That is a reasonable explanation — but it is a rewrite of the spec, and worth naming honestly rather than papering over.

---

## 14. Security posture

The repo's own `docs/security.md` lists **18 findings (S1–S18)**, all verified against the code. This level of self-critique is unusual and genuinely impressive — most hackathon repos have no security review at all.

### Critical / High

| ID | Finding | Impact |
|---|---|---|
| **S1** | **Admin demo credentials committed to public source**, seeded when `SEED_DEMO_DATA=true` (which the Render blueprint sets) | **Anyone can sign in as admin on the hosted demo** — change settings, toggle emergency stop, change policy |
| **S2** | **State-changing ML/forecast routes have no auth** | Anonymous users can zero the digital twin, overwrite it, start/stop the live stream, reload models |
| **S3** | `POST /forecast/train-region` unauthenticated, trains synchronously, accepts **`custom_file_path`** — a server filesystem path read with pandas | DoS (blocks the event loop) **and** filesystem probing / arbitrary file parsing |
| **S4** | Hard-coded email → admin on Google sign-in | Undocumented privilege escalation tied to one person |

### Medium

| ID | Finding |
|---|---|
| **S5** | New Google users get `operator` (email signups get `viewer`) |
| **S6** | Rate limiter keys on the **first** `X-Forwarded-For` — client-controlled, so brute-force limit is bypassable |
| **S7** | Uvicorn runs `--forwarded-allow-ips="*"` |
| **S8** | JWT in `localStorage` **and** in URL query strings (`/ws?token=`, `?token=` on exports) — XSS-stealable, leaks into logs and history |
| **S9** | Logout is client-side only; WebSocket ignores `token_version` — stolen tokens live for 120 min after "sign out" |
| **S10** | `docker-compose.yml` has fallback JWT secret and Postgres password — and the fallback is long enough to **pass** the production check |
| **S11** | Any viewer can start the ML stream; `interval_seconds` has **no lower bound** → tight DB write loop |
| **S12** | Emergency stop doesn't stop the ML stream's cycles; flag is in-memory and per-process |
| **S13–S18** | Readiness leaks DB exception text; log redaction declared but never applied; unbounded battery limits + invalid enums → 500s; simulator `postMessage` uses `*`; mobile allows cleartext HTTP; `/docs` public in production |

### The pattern

The auth *cryptography* is solid (Argon2id 64 MiB, HS256 with versioned revocation). The *authorisation coverage* is not — several mutating routes were added later and never got a `Depends(require_...)` guard. That is the classic shape of a hackathon codebase: strong foundations, uneven perimeter.

---

## 15. Known defects (honest list)

The repo tracks **13 verified defects (D1–D13)**. The ones that actually matter:

| # | Defect | Where | Real-world effect |
|---|---|---|---|
| **D1** | WebSocket broadcast after `apply_ml_prediction` references **undefined variables** (`solar_total`, `setpoints`, `assets`, ...) → `NameError` caught and logged | `ml_microgrid_sync.py` ~L240–280 | Clients are **never notified** after that action |
| **D2** | Docker backend image omits `training/` → import fails at startup | `backend/Dockerfile` | Docker deployment broken at boot |
| **D3** | Export downloads pass token as query param → **401** | `Reports.tsx`, `api.ts` | CSV/PDF download buttons don't work |
| **D4** | Asset modal calls a **non-existent** endpoint `/twin/assets/{id}/telemetry` | `AssetDetailModal.tsx` | 404 on every asset click |
| **D5** | Relative `fetch('/api/v1/forecast/48h')` ignores `VITE_API_URL` | `Overview.tsx`, `Forecast.tsx` | Forecast broken on Vercel |
| **D7** | ML stream cycles **ignore the emergency stop and the scheduler lock** | `ml_microgrid_sync.py` | E-stop is not actually a stop |
| **D8** | `SCHEDULER_ENABLED` and `CLOSED_LOOP_CONTROL_ENABLED` are **ignored** | `main.py`, `scheduler.py` | Config flags appear to work but don't |
| **D10** | Docker entrypoint defaults to **4 workers** | `entrypoint.sh` | Four schedulers, four ML streams, split E-stop, split WebSockets |
| **D11** | Three different carbon factors and two different tariffs | various | Numbers disagree across pages and reports |
| **D12** | Migration `server_default`s use lowercase enum values, ORM stores uppercase | `001_initial_schema.py` | Raw SQL inserts produce unloadable rows |

### Code quality

| Gate | Status |
|---|---|
| `ruff check backend tests` | **140 errors** — mostly E501 (line length), I001 (import order), F401 (unused), plus the F821 from D1 |
| `npm --prefix frontend run lint` | **4 errors** — `prefer-const` on lines 51, 53, 83, 85 of `Forecast.tsx` |
| `pytest` | 133 tests, 100% pass claimed in the demo guide (27 test files) |
| Frontend tests | **None** |
| CI/CD | **None** — no `.github/` directory |
| Docs link check | `docs/testing.md` is **referenced by README but does not exist** |

---

## 16. How to run it locally

### Prerequisites

- **Python 3.11 or 3.12** (not 3.13+ — dependency compatibility)
- **Node.js 22**
- **Git**
- SQLite needs nothing; PostgreSQL needs a server

### Backend

```bash
# from the repository root
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1

pip install -r requirements.txt

cp .env.example .env
# set JWT_SECRET_KEY in .env — defaults use SQLite

uvicorn backend.main:app --reload --port 8000
# → http://127.0.0.1:8000/docs
```

In `development` mode the app **creates tables and seeds the demo campus automatically** — no migration step needed.

### Web console

```bash
cd frontend
npm ci
npm run build:simulator    # optional: 3D view for the Digital Twin tab
npm run dev                # → http://localhost:5173
```

The Vite dev server proxies `/api` → `http://127.0.0.1:8000` and `/ws` → `ws://127.0.0.1:8000`, so the relative-URL bugs (D5) don't show up locally.

### Demo login

```
Email:    admin@surya-energy.com
Password: AdminSecret123!
```

(These are in public source — see S1. Never reuse them anywhere real.)

### Android app

```bash
cd mobile
npm ci
npm run build && npx cap sync android
cd android && ./gradlew assembleRelease      # Windows: gradlew.bat assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

The backend must listen on a reachable interface: `uvicorn backend.main:app --host 0.0.0.0 --port 8010`.

### Quality gates

```bash
python -m pytest                          # backend tests
python -m ruff check backend tests        # lint (currently 140 findings)
npm --prefix frontend run lint            # (currently 4 findings)
npm --prefix frontend run build           # tsc + vite build
npm --prefix simulator test               # 19 node:test cases
```

### Production build

```bash
npm --prefix frontend run build:simulator && npm --prefix frontend run build
alembic upgrade head && uvicorn backend.main:app --host 0.0.0.0 --port $PORT
```

> **Run with exactly ONE worker.** Scheduler, WebSocket hub, rate limiter, ML stream, and E-stop flag are all process-memory singletons.

---

## 17. How it is deployed

```mermaid
flowchart TB
    subgraph hosted["Hosted (free tiers)"]
        V["Vercel<br/>frontend/dist + /simulator/"]
        R["Render<br/>surya-backend — 1 worker"]
        RDB[("Render Postgres<br/>free plan")]
    end
    subgraph compose["Self-hosted (docker compose)"]
        NG["nginx :80<br/>security headers + gzip"]
        BE["backend :8000<br/>4 workers ⚠️"]
        PG[("postgres:16")]
    end
    V -.->|"VITE_API_URL"| R
    R --> RDB
    NG -->|"/api/, /ws, /health"| BE
    BE --> PG
```

| Target | Config file | Notes |
|---|---|---|
| **Backend + Postgres** | `render.yaml` | Blueprint: `alembic upgrade head && uvicorn ... --port $PORT`, health check `/health`, **1 worker by design**, Singapore region, free plan |
| **Web console** | `vercel.json` | Install builds simulator + frontend; output `frontend/dist`; SPA rewrite to `index.html`; long cache on `/assets/` |
| **Self-hosted** | `docker-compose.yml` + `nginx/nginx.conf` | nginx serves SPA with history fallback, proxies `/api`, `/ws`, `/health`, adds security headers and gzip |

**Reference URLs:** the config references `https://surya-sim.vercel.app` as the console origin — its availability was not verified while the docs were written. The free Render instance **sleeps when idle**, which stops the background loops and causes cold starts.

---

## 18. Glossary of every domain term

If you are explaining this to someone outside energy, this table is your friend.

| Term | Full form | Plain meaning |
|---|---|---|
| **Microgrid** | — | A small, self-contained electricity network that can run alongside or independently of the main grid |
| **Digital twin** | — | A live software model of a physical system, kept in sync with reality |
| **VPP** | Virtual Power Plant | A group of small energy assets coordinated to behave like one big power plant |
| **PV** | Photovoltaic | Solar panels that turn light directly into electricity |
| **BESS** | Battery Energy Storage System | The battery pack + inverter + controls |
| **SoC** | State of Charge | Battery fullness as a percentage (like a phone battery bar) |
| **SoH** | State of Health | How much capacity the battery has left versus when it was new |
| **C-rate** | — | Charge/discharge speed relative to capacity. 0.5C on 400 kWh = 200 kW. Lower = longer battery life |
| **Reserve floor** | — | A SoC level below which energy is locked for emergencies only, never traded |
| **VNM / GNM** | Virtual / Group Net Metering | Indian regulation letting one building's solar surplus be credited to another building's meter on the same campus |
| **ToD tariff** | Time-of-Day tariff | Electricity priced differently by hour (peak / normal / off-peak) |
| **Import / Export** | — | Buying power from the grid / selling surplus back to it |
| **Dispatch** | — | Deciding where energy goes right now — which source serves which load |
| **Load** | — | Anything that consumes electricity (HVAC, lights, servers, freezers) |
| **Load shedding** | — | Deliberately cutting power to some loads to protect the rest |
| **Criticality tier** | — | Priority class: `critical` > `essential` > `non_critical` |
| **P10 / P50 / P90** | Quantile forecast bands | Pessimistic / median / optimistic prediction. P10 = only 10% chance reality is lower |
| **Quantile regression** | — | ML that predicts a range, not just a single number |
| **GHI** | Global Horizontal Irradiance | Total sunlight hitting a flat surface (W/m²) |
| **DNI** | Direct Normal Irradiance | Direct beam sunlight (W/m²) |
| **DNI vs GHI** | — | DNI excludes diffuse sky light; GHI includes it |
| **NWP** | Numerical Weather Prediction | Physics-based weather forecasting (as opposed to statistical) |
| **Cut-in / rated / cut-out** | Wind speeds | Speed at which a turbine starts producing / reaches full power / must shut down for safety (1.5 / 12 / 25 m/s here) |
| **CEA** | Central Electricity Authority | India's statutory body; publishes the grid emission baseline |
| **Emission factor** | — | kg CO₂e released per kWh of grid electricity (0.82 for India) |
| **kg CO₂e** | CO₂ equivalent | Emissions normalised to CO₂ for comparison |
| **Explainability** | — | Being able to state *why* an automated decision was made, with the rejected alternatives |
| **Audit trail** | — | Permanent, append-only record of every decision and configuration change |
| **Idempotency key** | — | A unique ID so the same command sent twice takes effect only once |
| **Closed loop** | Closed-loop control | The system actually sends commands to hardware (vs. recommendation-only) |
| **E-stop** | Emergency stop | A hard interlock that halts automated action immediately |
| **Adapter** | — | A vendor-neutral interface translating between the platform and specific hardware protocols |
| **Modbus** | — | A common industrial protocol for talking to meters and inverters |
| **MQTT** | — | A lightweight publish/subscribe messaging protocol common in IoT |
| **Monolith** | Modular monolith | One deployable process with well-separated internal modules |
| **Stale data** | — | A reading older than its acceptable age — must be flagged, never shown as current |
| **Arbitrage** | Tariff arbitrage | Buy/charge when cheap, use/sell when expensive |

---

## 19. The 2-minute pitch

Use this verbatim if someone asks "so what did you build?"

> **"SURYA is an energy management platform for campus microgrids — the mix of rooftop solar, wind, batteries, buildings, and grid connection you find on a university campus.**
>
> **The problem:** Indian campuses pay time-of-day tariffs that swing from ₹6 to ₹12 per unit, they have batteries that degrade if you cycle them too hard, they have VNM regulations requiring sharing ratios to sum to exactly 100%, and they have research labs that must never lose power. Most campus energy tools are passive dashboards — a rear-view mirror that tells you what happened yesterday.
>
> **What we built:** a system that keeps a live digital twin of every asset, forecasts 48 hours of solar and wind with P10/P50/P90 uncertainty bands using LightGBM and XGBoost quantiles driven by real Open-Meteo weather, and runs an explainable optimiser every 10 seconds.
>
> **The optimiser** generates up to five dispatch strategies each cycle, scores them as `0.6 × normalised cost + 0.4 × normalised carbon`, and picks the winner. But reliability is a **hard constraint, not a score bonus** — a cheap strategy that would drain the battery below its 20% emergency reserve is rejected before it's ever scored. We enforce a 0.5C C-rate cap to double battery cycle life, a 10% minimum SoC, and critical-first load shedding.
>
> **What makes it different:** every single decision is stored with its reasoning *and* every rejected alternative with its score and rejection reason. An operator can ask 'why did the battery discharge at 3 PM?' and get a real answer. That's the audit trail — and it's the difference between a monitor and an operations tool.
>
> **Delivery:** a React 18 TypeScript console with 11 operational pages, a Three.js 3D campus simulator covering 11 Indian campuses with hazard drills, and an Android app that evaluates alert rules on-device and pushes notifications. Backend is async FastAPI with SQLAlchemy 2, Alembic migrations, Argon2id auth, and 133 passing tests.
>
> **And honestly:** no metering hardware is connected — live values are generated from real weather plus our physics model and ML forecast. The architecture has real adapter boundaries for Modbus, MQTT, and REST when hardware does arrive."

### The 20-second version

> *"It's a virtual power plant for college campuses. It predicts solar and wind for the next 48 hours, then every 10 seconds picks the cheapest low-carbon way to run the campus — while hard-blocking anything that would endanger a research lab. Every decision is stored with its reasoning and the alternatives it rejected."*

### The one-sentence version

> *"A decision engine, not a dashboard — for campus microgrids."*

---

## 20. Judge / interviewer FAQ

**Q: Is the data real or simulated?**
> Real weather from Open-Meteo goes in; the power values are computed by a physics model plus our ML forecast plus calibrated noise. No metering hardware is connected. The adapter layer for real Modbus/MQTT/REST hardware is implemented and unit-tested, but not wired into the runtime. We say this openly rather than claiming live metering.

**Q: Are the ML models actually running?**
> In our demo environment, no — the trained LightGBM/XGBoost artifacts live on one developer's machine at a hard-coded path, so deployed instances fall back to constant-prediction dummy models. The training pipeline, the quantile approach, and the metrics code are all real; only the weights are missing. Making the path configurable and shipping the artifacts is roadmap item 3.

**Q: Why not use a proper optimisation library like PuLP or CVXPY?**
> Our decision space is a small discrete set — five candidate strategies — so exhaustive scoring is both correct and trivially auditable. A linear program would give a mathematically optimal setpoint but make it much harder to explain *why* in plain language, and explainability is the product's core differentiator. For a larger action space, MILP would be the right next step.

**Q: How do you handle battery degradation?**
> Three constraints plus a cost term. Hard limits: SoC clamped to 10–95%, charge/discharge capped at 200 kW (≈0.5C on our pack), and a round-trip efficiency of 0.92 applied to energy accounting. On top of that, the reliability guard splits each battery into an economic pool (above 20% SoC) and an emergency reserve (10–20%) that can never be used for tariff arbitrage. Capping at 0.5C roughly doubles cycle life versus aggressive fast charging.

**Q: What is VNM and why does it matter?**
> Virtual Net Metering — Indian regulation allowing solar surplus generated at one building's meter to be credited to another building on the same campus, according to registered sharing ratios that must sum to exactly 100%. We implement proportional and critical-first allocation, validate that Σα = 1.000, and store the rule version with each allocation so you can prove which rules were in force. We deliberately do *not* claim regulatory compliance — that needs a documented jurisdiction and administrator-configured rules.

**Q: How do you prevent race conditions?**
> An `asyncio.Lock` on the scheduler — a cycle triggered while one is running is skipped, and force-cycle returns HTTP 409. This does mean the backend must run as a single worker, since the lock, the WebSocket hub, and the E-stop flag are all process-memory state. Scaling out properly needs a database-backed lock and a shared broker like Redis.

**Q: What is the hardest part?**
> Honestly: making the decision *explainable* rather than just correct. Computing a good setpoint is an afternoon of maths. Storing the alternatives with their scores and rejection reasons, keeping the tie-breaking deterministic so the same inputs always give the same answer, and enforcing that reliability constraints are checked *before* scoring rather than as a penalty — that's the design work.

**Q: What would you do with another month?**
> Five things, in order of risk reduction: (1) fix the security findings — remove demo credentials from source, add auth to the ML/forecast routes, kill the hard-coded admin email; (2) make the ML model path configurable and ship the artifacts; (3) wire battery/VNM/load-shift configs into the cycle so those services actually run; (4) add a retention job — we're writing 259,000 telemetry rows a day with no purge; (5) add CI.

**Q: What are you most proud of?**
> The honesty of the documentation. `docs/security.md` lists 18 verified findings in our own code, and `limitations-and-roadmap.md` tracks 13 defects with file and line references. It's easy to build a demo that looks complete. Auditing your own work and writing down exactly where it falls short is harder.

**Q: What's the biggest technical weakness?**
> `is_ready()` returns `true` even when only dummy models are loaded. That means nothing in the system can detect that forecasting is degraded. A health check that lies is worse than no health check.

---

## 21. Project facts sheet

| Fact | Value |
|---|---|
| **Full name** | SURYA — Smart Unified Renewable Yield Automation |
| **Built for** | Agnitia Hackathon 2026 |
| **Team** | `rasesh13` (200 commits — simulator, Android, styling), `Kunal-669` (94 — architecture, DB, optimisers), `daksh nagar` (22 — ML, telemetry sync, NWP) |
| **Total commits** | 316 |
| **Repo** | `github.com/rasesh13/Agnitia-hack-it` |
| **License** | **None** — no LICENSE file. Prior README said "Proprietary and Confidential." Ask the owner before reuse. |
| **Backend** | FastAPI, Python 3.11+, SQLAlchemy 2 async, Alembic, Pydantic v2, PyJWT, Argon2, ReportLab |
| **Database** | PostgreSQL (asyncpg) prod / SQLite (aiosqlite) dev — **14 tables**, 2 migrations |
| **Web console** | React 18, TypeScript strict, Vite 5, Tailwind 3, framer-motion, GSAP, Lenis — **11 tabs**, 717.5 kB bundle (203.9 kB gzip), **no router** |
| **3D simulator** | React 19, three.js, @react-three/fiber, drei — **12 campuses**, 19 tests passing |
| **Android** | React 19 + Capacitor 8, `in.surya.ops`, minSdk 24, targetSdk 36 |
| **ML** | LightGBM + XGBoost quantile regression (P10/P50/P90), 18 grid model files + regional per region |
| **Weather** | Open-Meteo (backend + simulator), wttr.in (simulator primary) |
| **Auth** | HS256 JWT, 120 min, `token_version` revocation, Argon2id (64 MiB), Google OIDC |
| **Optimiser** | `score = 0.6·cost + 0.4·carbon`, 5 candidate strategies, deterministic tie-breakers |
| **Battery limits** | SoC 10–95%, reserve floor 20%, 200 kW max charge/discharge, η=0.92, health floor 70% |
| **Grid** | 1,000 kW import / 500 kW export cap, 0.82 kg CO₂e/kWh, ToD ₹6.00 / ₹8.50 / ₹12.00 |
| **Decision cadence** | Every 10 s (scheduler), every ~24 s (ML stream), on demand (force-cycle) |
| **Telemetry cadence** | Every 3 s |
| **Tests** | 133 backend (27 files) + 19 simulator; **no frontend tests** |
| **Lint** | 140 ruff findings, 4 ESLint findings |
| **CI/CD** | **None** |
| **Docs** | 29 markdown files, ~4,000 lines — unusually thorough, includes a 18-item security audit and a 13-item defect registry |
| **Deployment** | Render (backend + Postgres), Vercel (console), Docker Compose + nginx (self-hosted) |

---

## Appendix: one-page mental model

If you remember nothing else, remember this chain:

```
REAL WEATHER  ──►  PHYSICS MODEL  ──►  PLAUSIBLE POWER VALUES  ──►  DIGITAL TWIN
(Open-Meteo)       (solar/wind)         (every 3 s)                  (database)
                                                                          │
                                                                          ▼
                                                                   FORECAST 4h
                                                                (diurnal + persistence)
                                                                          │
                                                                          ▼
                                                              RELIABILITY GUARD
                                                        (can we serve every load?)
                                                          │                   │
                                                     no (shortfall)      yes
                                                          │                   │
                                                          ▼                   ▼
                                                   SHED non-critical   BUILD 5 CANDIDATES
                                                   → essential         score = 0.6·cost + 0.4·carbon
                                                   → critical                        │
                                                                                     ▼
                                                                          PICK LOWEST SCORE
                                                                       (deterministic tie-breakers)
                                                                                     │
                                                                                     ▼
                                                              STORE decision + ALL alternatives
                                                                                     │
                                                                                     ▼
                                                              BROADCAST  ──►  WEB + MOBILE
                                                              (WebSocket)      (3D view separate)
```

**The one thing that makes this project interesting:** every arrow in that chain leaves a permanent, inspectable record — *including the paths not taken.*

---

*Document generated from the source code and the 29 in-repo documentation files, cross-checked against the actual file tree. Where the repo's own docs disagree with the code, this document follows the code and says so.*
