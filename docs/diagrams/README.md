# SURYA Architecture Diagrams Index

All diagrams in this directory are authored in **Mermaid** (`.mmd`) and rendered to **SVG** and **PNG** in [`docs/images/diagrams/`](../images/diagrams/) using `@mermaid-js/mermaid-cli`.

## Status Legend (Used Across Diagrams)

- **Solid line (`-->`)**: Implemented and invoked at runtime.
- **Dashed line (`-.->`)**: Implemented in code, but not wired at runtime (or `postMessage` unconsumed).
- **Dotted / labelled fallback**: Planned capability or placeholder fallback (e.g., `DummyQuantileModel` when `D:\codes\model files for surya` is absent).

## Diagram Catalog

| # | Diagram | Source (`.mmd`) | Rendered Exports | Primary Source Files |
| :--- | :--- | :--- | :--- | :--- |
| 1 | System Context | [`system-context.mmd`](system-context.mmd) | [SVG](../images/diagrams/system-context.svg) · [PNG](../images/diagrams/system-context.png) | `backend/main.py`, `frontend/src/App.tsx`, `simulator/src/App.jsx`, `mobile/src/App.tsx` |
| 2 | Container Architecture | [`container-architecture.mmd`](container-architecture.mmd) | [SVG](../images/diagrams/container-architecture.svg) · [PNG](../images/diagrams/container-architecture.png) | `backend/main.py`, `backend/ws/routes_ws.py`, `frontend/src/pages/DigitalTwin.tsx`, `mobile/src/lib/api.ts` |
| 3 | Backend Internals | [`backend-internals.mmd`](backend-internals.mmd) | [SVG](../images/diagrams/backend-internals.svg) · [PNG](../images/diagrams/backend-internals.png) | `backend/api/*.py`, `backend/services/*.py`, `backend/adapters/*.py`, `backend/db/repositories/*.py` |
| 4 | Live Data Flow (Simulated) | [`live-data-flow.mmd`](live-data-flow.mmd) | [SVG](../images/diagrams/live-data-flow.svg) · [PNG](../images/diagrams/live-data-flow.png) | `backend/services/ml_microgrid_sync.py`, `backend/services/surya_ml_forecaster.py`, `backend/ws/websocket_manager.py` |
| 5 | Dispatch Decision Flowchart | [`dispatch-decision-flowchart.mmd`](dispatch-decision-flowchart.mmd) | [SVG](../images/diagrams/dispatch-decision-flowchart.svg) · [PNG](../images/diagrams/dispatch-decision-flowchart.png) | `backend/services/scheduler.py`, `backend/services/decision_manager.py`, `backend/services/dispatch_optimizer.py`, `backend/services/reliability_guard.py` |
| 6 | Email/Password Login Sequence | [`seq-email-login.mmd`](seq-email-login.mmd) | [SVG](../images/diagrams/seq-email-login.svg) · [PNG](../images/diagrams/seq-email-login.png) | `backend/api/routes_auth.py`, `backend/services/auth_crypto.py`, `frontend/src/pages/Login.tsx` |
| 7 | Google Sign-In & Role Sequence | [`seq-google-signin.mmd`](seq-google-signin.mmd) | [SVG](../images/diagrams/seq-google-signin.svg) · [PNG](../images/diagrams/seq-google-signin.png) | `backend/api/routes_auth.py`, `backend/services/google_identity.py`, `frontend/src/components/GoogleSignInButton.tsx` |
| 8 | 10s Decision Cycle Sequence | [`seq-decision-cycle.mmd`](seq-decision-cycle.mmd) | [SVG](../images/diagrams/seq-decision-cycle.svg) · [PNG](../images/diagrams/seq-decision-cycle.png) | `backend/services/scheduler.py`, `backend/services/decision_manager.py`, `backend/ws/websocket_manager.py` |
| 9 | Emergency Stop Sequence | [`seq-emergency-stop.mmd`](seq-emergency-stop.mmd) | [SVG](../images/diagrams/seq-emergency-stop.svg) · [PNG](../images/diagrams/seq-emergency-stop.png) | `backend/api/routes_control.py`, `backend/services/scheduler.py`, `backend/services/ml_microgrid_sync.py` |
| 10 | Report Export Sequence | [`seq-report-export.mmd`](seq-report-export.mmd) | [SVG](../images/diagrams/seq-report-export.svg) · [PNG](../images/diagrams/seq-report-export.png) | `backend/api/routes_export.py`, `backend/services/export_service.py`, `frontend/src/pages/Reports.tsx` |
| 11 | Database ER Diagram (14 Tables) | [`er-diagram.mmd`](er-diagram.mmd) | [SVG](../images/diagrams/er-diagram.svg) · [PNG](../images/diagrams/er-diagram.png) | `backend/models/*.py`, `backend/db/migrations/versions/*.py` |
| 12 | ML Training & Inference Pipeline | [`ml-pipeline.mmd`](ml-pipeline.mmd) | [SVG](../images/diagrams/ml-pipeline.svg) · [PNG](../images/diagrams/ml-pipeline.png) | `training/*.py`, `backend/services/surya_ml_forecaster.py`, `backend/api/routes_forecast.py` |
| 13 | Deployment Topologies | [`deployment.mmd`](deployment.mmd) | [SVG](../images/diagrams/deployment.svg) · [PNG](../images/diagrams/deployment.png) | `render.yaml`, `vercel.json`, `docker-compose.yml`, `nginx/nginx.conf`, `backend/Dockerfile`, `frontend/Dockerfile` |
| 14 | Auth & RBAC Matrix | [`auth-rbac-matrix.mmd`](auth-rbac-matrix.mmd) | [SVG](../images/diagrams/auth-rbac-matrix.svg) · [PNG](../images/diagrams/auth-rbac-matrix.png) | `backend/api/deps.py`, `backend/api/routes_*.py`, `backend/ws/routes_ws.py` |

## Regenerating Diagrams

Run the regeneration script from the repository root (requires Node.js and `@mermaid-js/mermaid-cli`):

```bash
bash scripts/generate-diagrams.sh
```

Or on Windows PowerShell:

```powershell
foreach ($mmd in Get-ChildItem docs/diagrams/*.mmd) {
  $name = $mmd.BaseName
  mmdc -i $mmd.FullName -o "docs/images/diagrams/$name.svg" -b transparent
  mmdc -i $mmd.FullName -o "docs/images/diagrams/$name.png" -b white -s 2
}
```
