# Training & Reproducibility Guide

## 1. Environment Setup
Python `>=3.11` (tested on Python `3.14.6` on Windows 11, 16-core CPU) with dependencies from [`requirements.txt`](file:///e:/Github/Codeverse-neural/requirements.txt) plus `pyarrow`, `openpyxl`, and `optuna`:

```powershell
uv venv .venv
uv pip install --python .venv\Scripts\python.exe -r requirements.txt pyarrow openpyxl optuna
```

## 2. Dataset Paths
Ensure the Agnitia dataset directory is accessible at:
- `D:\codes\datasets for agnitia hack it\`
- `D:\codes\model files for agnitia hack it\processed\hourly_energy_2021_2025.parquet`

To re-extract the National SCADA parquet from the raw 718 MB zip archive:
```powershell
.venv\Scripts\python.exe training\step1_fast_extract.py
```

## 3. Running Experiments & Training
All controlled experiments are logged to [`EXPERIMENT_LOG.csv`](file:///e:/Github/Codeverse-neural/EXPERIMENT_LOG.csv) and use strict chronological `train / val / test` splits with zero future leakage:

- **National Grid (`solar_mw`, `wind_mw`, `demand_mw`)**:
  - Trains Optuna-tuned LightGBM and XGBoost quantile regressors (`P10`, `P50`, `P90`) predicting the residual over 24h persistence (`y - y_lag24`) with multi-scale `>=24h` lags and Conformalized Quantile Regression (CQR) calibration.
- **Regional NWP (5 Indian Regions)**:
  - Preserves the exact 21-column feature schema expected by [`AgnitiaMLForecaster.predict_realtime_point()`](file:///e:/Github/Codeverse-neural/backend/services/agnitia_ml_forecaster.py) and calibrates `[P10, P90]` intervals with CQR.
- **Site & Turbine SCADA (`Plant_1`, `Plant_2`, `Turbine_Data.csv`)**:
  - Engineers irradiance-temperature derating, ramp/lag, air-density, yaw-misalignment, and turbulence-intensity features, tuned with Optuna and calibrated with CQR.

## 4. Production Artifact Locations
Trained checkpoints and verified evaluation reports are stored in:
- [`models/`](file:///e:/Github/Codeverse-neural/models) — National Grid checkpoints (`14.55 MB`) and [`evaluation_metrics.json`](file:///e:/Github/Codeverse-neural/models/evaluation_metrics.json)
- [`models/regional/`](file:///e:/Github/Codeverse-neural/models/regional) — 5-region checkpoints (`36.85 MB`) and [`regional_evaluation_metrics.json`](file:///e:/Github/Codeverse-neural/models/regional/regional_evaluation_metrics.json)
- [`models/site_models/`](file:///e:/Github/Codeverse-neural/models/site_models) — Plant 1, Plant 2, and Wind Turbine checkpoints (`32.77 MB`) and [`site_evaluation_metrics.json`](file:///e:/Github/Codeverse-neural/models/site_models/site_evaluation_metrics.json)

## 5. Verification Tests
```powershell
.venv\Scripts\python.exe -m pytest tests/backend/test_regional_validation.py tests/backend/test_ml_zero_to_real_sync.py tests/backend/test_forecast_engine.py tests/backend/test_routes_api.py -v
```
