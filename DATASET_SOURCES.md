# Dataset Sources & Provenance

This document catalogs every dataset audited and used across the SURYA / Agnitia VPP machine learning pipelines.

## 1. All-India National Grid SCADA (2021–2025)
- **Source Location**: `D:\codes\datasets for agnitia hack it\Electricity Demand, Solar and Wind Generation Data.zip`
- **Processed Artifact**: `D:\codes\model files for agnitia hack it\processed\hourly_energy_2021_2025.parquet`
- **Extraction Script**: [`training/step1_fast_extract.py`](file:///e:/Github/Codeverse-neural/training/step1_fast_extract.py)
- **Records**: `33,432` hourly observations (`2021-09-01 00:00:00` to `2025-06-24 23:00:00`)
- **Targets**: `solar_mw` (`0–64,701.2` MW), `wind_mw` (`0–38,701.0` MW), `demand_mw` (`0–248,688.2` MW)
- **Audit Findings & Preprocessing**:
  - Zero duplicate timestamps, zero missing values after hourly reindexing.
  - Strong non-stationary capacity growth (`solar_mw` mean grew `2.75x` from `6,999 MW` in 2021 to `19,234 MW` in 2025).
  - Night-time `solar_mw` baseline meter noise (`~240 MW`) clamped to `0.0` for hours `< 5` or `> 19`.
  - `12` isolated zero-outage hours in `wind_mw` and `demand_mw` (2021–2022) forward/backward-filled in lag feature history only (test ground truth left untouched).
- **License / Provenance**: Provided via the Agnitia Hackathon dataset bundle (`D:\codes\datasets for agnitia hack it`).

---

## 2. Regional NWP Weather Archives (2024)
- **Source Location**: `D:\codes\datasets for agnitia hack it\regional_weather\*.parquet` and [`datasets/regional_weather/vit_bhopal_weather_2024.csv`](file:///e:/Github/Codeverse-neural/datasets/regional_weather/vit_bhopal_weather_2024.csv)
- **Origin**: Open-Meteo Historical Weather Archive API (`https://archive-api.open-meteo.com/v1/archive`, CC BY 4.0)
- **Records**: `8,784` hourly rows per region (`2024-01-01` to `2024-12-31`, leap year), 0 nulls, 0 duplicates
- **Regions Covered**:
  1. `central_india_mp_indore` (VIT Bhopal University & MP Microgrid)
  2. `western_desert_rajasthan` (Rajasthan / Thar Basin)
  3. `southern_coastal_tamilnadu` (Muppandal Wind Corridor)
  4. `northern_plains_delhincr` (Delhi NCR / Haryana)
  5. `deccan_hybrid_karnataka` (Pavagada Solar-Wind Park)
  6. `gujarat_kutch_hybrid` (available in raw parquet folder)
- **Features**: `temp_c`, `relative_humidity_2m`, `dni_wm2`, `dhi_wm2`, `ghi_wm2`, `wind_speed_mps`, `wind_direction_10m`, `cloud_pct`

---

## 3. Site & Turbine SCADA Datasets
- **Source Location**: `D:\codes\datasets for agnitia hack it\site_scada\`
- **Solar Plant 1**:
  - `Plant_1_Generation_Data.csv` (`68,778` rows, 22 inverters, 15-min intervals, `2020-05-15` to `2020-06-17`)
  - `Plant_1_Weather_Sensor_Data.csv` (`3,182` rows, 0 nulls)
  - Joined plant-level intervals: `3,157` rows
- **Solar Plant 2** *(newly integrated; previously unused)*:
  - `Plant_2_Generation_Data.csv` (`67,698` rows, 22 inverters, 15-min intervals, `2020-05-15` to `2020-06-17`)
  - `Plant_2_Weather_Sensor_Data.csv` (`3,259` rows, 0 nulls)
  - Joined plant-level intervals: `3,259` rows
- **Commercial Wind Turbine SCADA**:
  - `Turbine_Data.csv` (`118,224` rows, 22 sensor columns, 10-min intervals, `2017-12-31` to `2020-03-30`)
  - `71,037` valid rows after dropping missing `ActivePower`, `WindSpeed`, `WindDirection`, and `AmbientTemperatue`.
- **License / Provenance**: Provided via the Agnitia Hackathon dataset bundle (`D:\codes\datasets for agnitia hack it\site_scada`).
