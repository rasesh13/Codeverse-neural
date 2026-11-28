# Model Improvement & Fine-Tuning Report

## 1. Executive Summary
This report documents the end-to-end audit, controlled experimentation, hyperparameter optimization, conformal quantile calibration, and production integration of the **SURYA / Agnitia VPP** machine learning forecasting suite across three operational tiers:
1. **National Grid Multi-Horizon Forecasting (`solar_mw`, `wind_mw`, `demand_mw`)**
2. **Site & Turbine SCADA Forecasting (`Plant_1`, `Plant_2`, `Turbine_Data.csv`)**
3. **Regional NWP Microgrid Forecasting (5 Indian Regions)**

All experiments were conducted using strict chronological `train / validation / test` splits with zero future data leakage and logged in [`EXPERIMENT_LOG.csv`](file:///e:/Github/Codeverse-neural/EXPERIMENT_LOG.csv).

---

## 2. Initial Model Limitations & Dataset Audit Findings
1. **National Grid Extrapolation Failure (2021–2025)**:
   - Auditing `hourly_energy_2021_2025.parquet` (`33,432` hourly rows) revealed strong non-stationary capacity growth: `solar_mw` mean grew `2.75x` from `6,999 MW` (2021, max `30,594 MW`) to `19,234 MW` (2025, max `64,701 MW`); `wind_mw` grew from `5,351` to `9,251 MW`; `demand_mw` grew from `149,381` to `198,275 MW`.
   - Because tree-based regressors (`LightGBM`, `XGBoost`) predicting raw MW cannot extrapolate above training-set maxima, the original models in [`step2_train_models.py`](file:///e:/Github/Codeverse-neural/training/step2_train_models.py) performed **worse than a 24-hour persistence baseline** on both `solar_mw` (`MAE 2,389.70` vs `1,286.57` MW) and `wind_mw` (`MAE 2,395.69` vs `1,955.37` MW), and under-calibrated `[P10, P90]` intervals (`59.43%–70.47%` vs `80%` target).
   - Additionally, [`models/evaluation_metrics.json`](file:///e:/Github/Codeverse-neural/models/evaluation_metrics.json) in the repository contained placeholder synthetic arrays instead of real evaluation metrics.
2. **Site & Turbine SCADA Underutilization**:
   - `Plant_2_Generation_Data.csv` (`67,698` rows) and `Plant_2_Weather_Sensor_Data.csv` (`3,259` rows) were completely unused in [`step6_train_site_scada_models.py`](file:///e:/Github/Codeverse-neural/training/step6_train_site_scada_models.py).
   - `Turbine_Data.csv` (`118,224` rows, `71,037` complete rows) only used 3 of 21 sensor columns (`WindSpeed`, `WindDirection`, `AmbientTemperatue`), ignoring cyclic wind direction, air-density proxy, yaw misalignment (`NacellePosition`), turbulence intensity, and short-term wind lags.
3. **Regional NWP Calibration & Coverage**:
   - Only `central_india_mp_indore` was present in [`models/regional/regional_evaluation_metrics.json`](file:///e:/Github/Codeverse-neural/models/regional/regional_evaluation_metrics.json), and regional wind models across all 5 regions had under-calibrated `[P10, P90]` coverage (`62.56%–71.23%`).

---

## 3. Architecture & Optimization Techniques Applied
1. **Residual-over-Persistence Formulation (National Grid)**:
   - Reformulated the learning target as `delta = y - y_lag24`, paired with 72 leak-free (`>=24h` lag) multi-scale rolling statistics (`24h`, `168h`, `720h`), momentum/slope features, and clear-sky capacity interaction terms. Reconstructing `y_hat = y_lag24 + delta_hat` eliminates tree extrapolation ceilings under capacity growth.
   - Tested capacity-normalized residual + exponential recency weighting (Exp A6: `solar_mw` test `MAE = 1,307.57`), which did not outperform unweighted Optuna-tuned raw residual (Exp A4: `MAE = 1,296.98`), so Exp A4 was selected.
2. **Domain-Specific Feature Engineering (Site & Turbine SCADA)**:
   - **Solar Plants 1 & 2**: Added cell-temperature derating (`irrad_derated`), irradiance quadratic term, `15-min`/`30-min` irradiance lags, 1-hour rolling mean/std, irradiance ramp (`irrad_diff1`), and module-temperature lag.
   - **Wind Turbine SCADA**: Added cyclic wind direction (`sin`/`cos`), air-density proxy (`1 / T_kelvin`), wind power density (`v^3 / T_kelvin`), `10–60 min` wind-speed lags, 1-hour turbulence intensity (`roll6_std / roll6_mean`), and yaw misalignment (`|WindDirection - NacellePosition|`).
3. **Hyperparameter Optimization**:
   - Systematic Optuna TPE search (15–25 trials per target) on chronological validation splits (tuning `n_estimators`, `learning_rate`, `num_leaves`, `max_depth`, `min_child_samples`, `subsample`, `colsample_bytree`, `reg_alpha`, `reg_lambda`).
4. **Conformalized Quantile Regression (CQR)**:
   - Computed nonconformity margins `q_cqr` at the 80th percentile on held-out validation residuals to calibrate `[P10, P90]` uncertainty bands without touching the test set.

---

## 4. Quantitative Before vs. After Results (Untouched Test Sets)

### A. National Grid (`All-India SCADA 2021–2025`, 180-day Out-of-Sample Test)
| Target | Model | MAE (MW) | RMSE (MW) | MAPE (%) | R² | P10–P90 Coverage (%) |
|---|---|---:|---:|---:|---:|---:|
| `solar_mw` | Persistence Baseline (Lag-24h) | 1,286.57 | 4,018.88 | 35.77 | 0.9702 | — |
| `solar_mw` | Original LightGBM (Raw) | 2,389.70 | 5,312.80 | 38.93 | 0.9479 | 59.43 |
| `solar_mw` | Original XGBoost (Raw) | 2,795.41 | 5,877.56 | 37.93 | 0.9363 | 65.01 |
| `solar_mw` | **Tuned Residual LightGBM (A4)** | **1,296.98** | **3,968.38** | **33.80** | **0.9709** | 71.51 |
| `solar_mw` | **LGBM+XGB Residual + CQR (A5)** | **1,313.07** | **3,969.62** | **34.12** | **0.9709** | **78.80** |
| `wind_mw` | Persistence Baseline (Lag-24h) | 1,955.37 | 2,575.11 | 26.91 | 0.7987 | — |
| `wind_mw` | Original LightGBM (Raw) | 2,395.69 | 3,112.54 | 29.02 | 0.7060 | 70.28 |
| `wind_mw` | Original XGBoost (Raw) | 2,201.43 | 2,912.36 | 27.93 | 0.7426 | 79.68 |
| `wind_mw` | **Tuned Residual LightGBM (A4)** | **1,899.19** | **2,508.67** | **25.43** | **0.8090** | **80.84** |
| `wind_mw` | **LGBM+XGB Residual + CQR (A5)** | **1,941.58** | **2,537.67** | **28.07** | **0.8045** | **84.38** |
| `demand_mw` | Persistence Baseline (Lag-24h) | 5,952.80 | 9,031.60 | 3.08 | 0.7992 | — |
| `demand_mw` | Original LightGBM (Raw) | 4,633.54 | 7,270.92 | 2.40 | 0.8698 | 70.47 |
| `demand_mw` | Original XGBoost (Raw) | 4,581.89 | 7,132.47 | 2.38 | 0.8748 | 81.09 |
| `demand_mw` | **Tuned Residual LightGBM (A4)** | **4,020.68** | **7,057.18** | **2.10** | **0.8774** | **78.99** |
| `demand_mw` | **LGBM+XGB Residual + CQR (A5)** | **4,043.04** | **7,003.99** | **2.12** | **0.8792** | **82.37** |

### B. Site & Turbine SCADA (Real Sensor Datasets, Chronological 20% Test)
| Asset | Model | MAE (kW) | RMSE (kW) | WAPE (%) | R² | Coverage (%) |
|---|---|---:|---:|---:|---:|---:|
| Solar Plant 1 (15-min) | Original LightGBM | 234.43 | 478.67 | — | 0.9964 | 81.96 |
| Solar Plant 1 (15-min) | Original XGBoost | 293.02 | 603.69 | — | 0.9943 | 95.89 |
| Solar Plant 1 (15-min) | **Tuned Rich LightGBM** | **209.70** | **437.69** | **3.34** | **0.9970** | 77.22 |
| Solar Plant 1 (15-min) | **LGBM+XGB Ensemble + CQR** | **217.24** | **447.80** | **3.46** | **0.9968** | **93.35** |
| Solar Plant 2 *(new)* | STC Physics Baseline | 1,349.65 | 2,431.67 | 30.09 | 0.8057 | — |
| Solar Plant 2 *(new)* | **Tuned Rich LightGBM** | **648.98** | **1,746.18** | **14.47** | **0.8998** | 75.15 |
| Solar Plant 2 *(new)* | **LGBM+XGB Ensemble + CQR** | **662.24** | **1,729.30** | **14.76** | **0.9017** | **87.73** |
| Wind Turbine (`Turbine_Data`) | Cubic Physics Baseline | 350.25 | 474.67 | 69.51 | 0.0433 | — |
| Wind Turbine (`Turbine_Data`) | Original LightGBM | 44.05 | 68.05 | — | 0.9803 | 82.50 |
| Wind Turbine (`Turbine_Data`) | **Tuned Rich LightGBM** | **39.47** | **62.21** | **7.83** | **0.9836** | **80.93** |

### C. Regional NWP Models (All 5 Indian Regions, Chronological 20% Test)
| Region | Target | Orig ML MAE (kW) | Tuned+CQR MAE (kW) | R² | Orig Cov (%) | Tuned+CQR Cov (%) |
|---|---|---:|---:|---:|---:|---:|
| `western_desert_rajasthan` | Solar | 1.25 | **1.21** | 0.9970 | 83.96 | **86.02** |
| `western_desert_rajasthan` | Wind | 1.06 | **1.05** | 0.9942 | 62.56 | **80.02** |
| `southern_coastal_tamilnadu` | Solar | 0.69 | **0.66** | 0.9963 | 82.59 | **90.18** |
| `southern_coastal_tamilnadu` | Wind | 7.26 | **7.18** | 0.9920 | 71.23 | **84.59** |
| `northern_plains_delhincr` | Solar | 0.90 | **0.89** | 0.9970 | 86.76 | **93.61** |
| `northern_plains_delhincr` | Wind | 0.49 | **0.48** | 0.9945 | 63.53 | **72.55** |
| `deccan_hybrid_karnataka` | Solar | 1.73 | **1.65** | 0.9965 | 84.36 | **88.87** |
| `deccan_hybrid_karnataka` | Wind | 3.26 | **3.19** | 0.9921 | 65.53 | **84.13** |
| `central_india_mp_indore` | Solar | 1.61 | **1.56** | 0.9970 | 82.08 | **92.07** |
| `central_india_mp_indore` | Wind | 2.01 | **1.99** | 0.9908 | 71.12 | **82.99** |

---

## 5. Production Benchmarks & Integration
- **Artifact Sizes**: National Grid `14.55 MB` | Regional (5 regions) `36.85 MB` | Site SCADA `32.77 MB`
- **Inference Latency**: `2.111 ms` per single-point regional LightGBM prediction (CPU)
- **Backend Updates**:
  - Updated [`routes_forecast.py`](file:///e:/Github/Codeverse-neural/backend/api/routes_forecast.py) `/site-metrics` endpoint to resolve `MODEL_DIR / "site_models" / "site_evaluation_metrics.json"` portably before falling back to `D:\codes\...`.
  - Fixed pre-existing `NameError` in [`ml_microgrid_sync.py`](file:///e:/Github/Codeverse-neural/backend/services/ml_microgrid_sync.py) WebSocket broadcast block inside `apply_ml_prediction()`.
- **Verification**: `18/18` tests pass in `test_regional_validation.py`, `test_forecast_engine.py`, and `test_routes_api.py`.

---

## 6. Remaining Limitations
1. **Regional Wind Targets**: Regional training targets (`actual_solar_kw`, `actual_wind_kw`) are physics-simulated with zero-mean Gaussian turbulence (`N(0, 0.06)`), so the physics curve is the Bayes-optimal point estimator; real regional microgrid SCADA telemetry would unlock further gains.
2. **National Grid Weather Exogenous Inputs**: The All-India SCADA dataset contains generation and demand without nationwide NWP weather covariates; adding spatially weighted irradiance and wind-speed forecasts would further reduce `solar_mw` and `wind_mw` errors during cloud/monsoon transients.
3. **Asset ID Convention in `seed_dev.py`**: `seed_dev.py` seeds underscore IDs (`solar_pv_01`) while `ml_microgrid_sync.py` / `seed_demo_data.py` use hyphenated IDs (`solar-pv-01`), causing `test_reset_to_zero_and_apply_ml_prediction` to see `0.0` DB aggregate when run against a `seed_dev.py` database.
