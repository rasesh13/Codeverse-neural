import { HazardScenarioId, WeatherScenarioId } from '../scene/storyState';

export interface StorySectionMeta {
  id: string;
  num: string;
  shortLabel: string;
  cameraDesktop: {
    pos: [number, number, number];
    target: [number, number, number];
  };
  cameraMobile: {
    pos: [number, number, number];
    target: [number, number, number];
  };
}

export const STORY_SECTIONS: StorySectionMeta[] = [
  {
    id: 'hero',
    num: '01',
    shortLabel: 'Overview',
    cameraDesktop: { pos: [34, 27, 46], target: [-10, 2.2, 2] },
    cameraMobile: { pos: [48, 36, 56], target: [0, 1.5, 0] },
  },
  {
    id: 'campus',
    num: '02',
    shortLabel: 'Campus',
    cameraDesktop: { pos: [0, 27, 41], target: [0, 1.5, 1] },
    cameraMobile: { pos: [0, 36, 50], target: [0, 1.5, 0] },
  },
  {
    id: 'intelligence',
    num: '03',
    shortLabel: 'Forecast & Brain',
    cameraDesktop: { pos: [17, 17, 23], target: [-7.5, 8.6, 0] },
    cameraMobile: { pos: [0, 19, 28], target: [0, 9.8, 0] },
  },
  {
    id: 'sandbox',
    num: '04',
    shortLabel: '3D Sandbox',
    cameraDesktop: { pos: [24, 19, 30], target: [0, 2.2, 0] },
    cameraMobile: { pos: [34, 25, 38], target: [0, 2.2, 0] },
  },
  {
    id: 'get-started',
    num: '05',
    shortLabel: 'Get Started',
    cameraDesktop: { pos: [34, 29, 44], target: [-9, 2.5, 2] },
    cameraMobile: { pos: [48, 38, 54], target: [0, 2.5, 0] },
  },
];

export type CampusAssetCategory = 'solar' | 'wind' | 'battery' | 'building' | 'grid';

export interface CampusAssetSpec {
  id: string;
  backendId: string;
  name: string;
  shortName: string;
  category: CampusAssetCategory;
  capacityLabel: string;
  tierLabel?: 'Critical' | 'Essential' | 'Non-Critical';
  flowColor: string;
  position: [number, number, number];
  cameraOffset: [number, number, number];
  summary: string;
  imageSrc: string;
  imageAlt: string;
  modelledPowerKw: string;
}

export const CAMPUS_ASSETS: CampusAssetSpec[] = [
  {
    id: 'solar-1',
    backendId: 'solar-pv-01',
    name: 'Solar Array 1 — Engineering Rooftop',
    shortName: 'Solar Array 1',
    category: 'solar',
    capacityLabel: '180 kW',
    flowColor: '#d97706',
    position: [-8.5, 5.2, -3.5],
    cameraOffset: [10, 6.5, 11],
    summary: 'Primary rooftop PV deck supplying daytime baseload and LFP battery charging.',
    imageSrc: '/landing/wind_solar_rooftop.jpg',
    imageAlt: 'University rooftop solar photovoltaic array beside vertical-axis turbines',
    modelledPowerKw: '142.4 kW',
  },
  {
    id: 'solar-2',
    backendId: 'solar-pv-02',
    name: 'Solar Array 2 — South Canopy',
    shortName: 'Solar Array 2',
    category: 'solar',
    capacityLabel: '120 kW',
    flowColor: '#f59e0b',
    position: [-11.5, 2.4, 7.5],
    cameraOffset: [9.5, 5.5, 10],
    summary: 'Bifacial south-campus solar canopy bringing total solar capacity to 300 kW.',
    imageSrc: '/landing/solar_canopy.jpg',
    imageAlt: 'Sunlit campus solar canopy structure over clean mobility hub',
    modelledPowerKw: '94.8 kW',
  },
  {
    id: 'wind-1',
    backendId: 'wind-wt-01',
    name: 'Vertical-Axis Wind Turbine',
    shortName: 'Wind Turbine',
    category: 'wind',
    capacityLabel: '120 kW',
    flowColor: '#0891b2',
    position: [-14.5, 7.5, -7.5],
    cameraOffset: [12, 6, 12],
    summary: 'Darrieus vertical-axis wind installation harvesting multi-directional campus airflow.',
    imageSrc: '/landing/wind_solar_rooftop.jpg',
    imageAlt: 'Vertical-axis wind turbines mounted across sunlit campus skyline',
    modelledPowerKw: '38.6 kW',
  },
  {
    id: 'battery-1',
    backendId: 'bess-unit-01',
    name: 'Battery Unit 1 — Primary LFP',
    shortName: 'Battery Unit 1',
    category: 'battery',
    capacityLabel: '125 kW',
    flowColor: '#2563eb',
    position: [-2.2, 1.8, 10.5],
    cameraOffset: [8, 4.8, 9],
    summary: 'Containerized LFP storage guarded by a hard 20% emergency reserve floor.',
    imageSrc: '/landing/bess_daylight.jpg',
    imageAlt: 'Modular white daylight battery storage enclosure on campus concrete pad',
    modelledPowerKw: '-46.0 kW',
  },
  {
    id: 'battery-2',
    backendId: 'bess-unit-02',
    name: 'Battery Unit 2 — Auxiliary LFP',
    shortName: 'Battery Unit 2',
    category: 'battery',
    capacityLabel: '125 kW',
    flowColor: '#3b82f6',
    position: [2.6, 1.8, 10.5],
    cameraOffset: [8, 4.8, 9],
    summary: 'Second storage unit providing 250 kW combined peak-shaving and backup power.',
    imageSrc: '/landing/bess_daylight.jpg',
    imageAlt: 'Secondary battery storage enclosure for peak tariff buffering',
    modelledPowerKw: '-42.0 kW',
  },
  {
    id: 'eng-block',
    backendId: 'bldg-eng',
    name: 'Engineering Block',
    shortName: 'Engineering Block',
    category: 'building',
    capacityLabel: '110 kW Peak',
    tierLabel: 'Essential',
    flowColor: '#059669',
    position: [-7.5, 3.0, -3.5],
    cameraOffset: [12, 7.5, 13],
    summary: 'Laboratories and HVAC wings classified as Essential (curtailed only after Hostel).',
    imageSrc: '/landing/solar_canopy.jpg',
    imageAlt: 'Modern engineering and academic campus buildings under clear sky',
    modelledPowerKw: '74.2 kW',
  },
  {
    id: 'admin-block',
    backendId: 'bldg-admin',
    name: 'Administration Block',
    shortName: 'Admin Block',
    category: 'building',
    capacityLabel: '75 kW Peak',
    tierLabel: 'Critical',
    flowColor: '#059669',
    position: [6.8, 3.8, -3.8],
    cameraOffset: [11.5, 7.5, 12.5],
    summary: 'Campus core computing and administration loads locked against supply curtailment.',
    imageSrc: '/landing/campus_ops_tablet.jpg',
    imageAlt: 'Campus operations engineer monitoring live clean energy telemetry on tablet',
    modelledPowerKw: '46.8 kW',
  },
  {
    id: 'hostel-block',
    backendId: 'bldg-hostel',
    name: 'Hostel Block',
    shortName: 'Hostel Block',
    category: 'building',
    capacityLabel: '65 kW Peak',
    tierLabel: 'Non-Critical',
    flowColor: '#0d9488',
    position: [12.0, 3.4, 5.2],
    cameraOffset: [11, 7, 12],
    summary: 'Student residence loads with shiftable water heating shed first in shortfalls.',
    imageSrc: '/landing/solar_canopy.jpg',
    imageAlt: 'Residential and campus buildings supplied by solar microgrid',
    modelledPowerKw: '34.6 kW',
  },
  {
    id: 'grid-feeder',
    backendId: 'grid-mpmkvvcl-01',
    name: 'MPPKVVCL Grid Feeder',
    shortName: 'MPPKVVCL Feeder',
    category: 'grid',
    capacityLabel: '350 kW PCC',
    flowColor: '#475569',
    position: [-14.0, 2.5, 11.2],
    cameraOffset: [10, 6.5, 11],
    summary: '11 kV bi-directional utility interconnection balancing residual deficits or export.',
    imageSrc: '/landing/bess_daylight.jpg',
    imageAlt: 'Campus electrical substation and battery storage compound',
    modelledPowerKw: '-32.2 kW',
  },
];

export interface CandidateStrategyDemo {
  id: string;
  name: string;
  score: number;
  selected: boolean;
  reason: string;
}

export const CANDIDATE_STRATEGIES: CandidateStrategyDemo[] = [
  {
    id: 'cand-02-cost-min',
    name: 'Cost Minimization',
    score: 0.104,
    selected: true,
    reason: 'Wins (0.104) under 60% cost + 40% carbon weights while locking the 20% BESS reserve.',
  },
  {
    id: 'cand-03-carbon-min',
    name: 'Carbon Minimization',
    score: 0.162,
    selected: false,
    reason: 'Rejected: slightly higher net tariff expense than Cost Minimization.',
  },
  {
    id: 'cand-01-self-cons',
    name: 'Self Consumption',
    score: 0.268,
    selected: false,
    reason: 'Rejected: leaves higher peak-tariff import on the MPPKVVCL feeder.',
  },
  {
    id: 'cand-04-conservative-res',
    name: 'Conservative Reserve',
    score: 0.832,
    selected: false,
    reason: 'Rejected: holds battery idle at 0 kW and imports full peak deficit from grid.',
  },
  {
    id: 'cand-05-grid-export',
    name: 'Grid Export Support',
    score: 0.898,
    selected: false,
    reason: 'Rejected: no surplus available to export during deficit window.',
  },
];

export interface ForecastPointDemo {
  hour: number;
  label: string;
  p10: number;
  p50: number;
  p90: number;
}

export function buildDemoForecastSeries(target: 'solar' | 'wind' | 'demand'): ForecastPointDemo[] {
  const points: ForecastPointDemo[] = [];
  for (let h = 0; h <= 48; h += 2) {
    const tod = (8 + h) % 24;
    let p50 = 0;
    let spread = 0.15;

    if (target === 'solar') {
      const sunAngle = Math.sin(Math.max(0, Math.min(Math.PI, ((tod - 6) / 12) * Math.PI)));
      const cloudDip = h >= 18 && h <= 28 ? 0.62 : 1.0;
      p50 = tod >= 6 && tod <= 18 ? 245 * Math.pow(sunAngle, 1.15) * cloudDip : 0;
      spread = h > 20 ? 0.24 : 0.14;
    } else if (target === 'wind') {
      p50 = 38 + 26 * Math.sin((h / 48) * Math.PI * 2.4 + 0.4) + 14 * Math.cos(h * 0.45);
      p50 = Math.max(12, Math.min(112, p50));
      spread = 0.22;
    } else {
      const daytime = tod >= 9 && tod <= 18 ? 1 : tod >= 18 && tod <= 23 ? 0.78 : 0.48;
      p50 = 105 + 95 * daytime + 14 * Math.sin(h * 0.5);
      spread = 0.11;
    }

    points.push({
      hour: h,
      label: h === 0 ? 'Now' : `+${h}h`,
      p10: Math.max(0, Math.round(p50 * (1 - spread))),
      p50: Math.round(p50),
      p90: Math.round(p50 * (1 + spread)),
    });
  }
  return points;
}

export const WEATHER_PRESETS: Array<{
  id: WeatherScenarioId;
  label: string;
  summary: string;
  irradiance: string;
  wind: string;
}> = [
  { id: 'clear', label: 'Clear', summary: 'High solar irradiance', irradiance: '850 W/m²', wind: '9 km/h' },
  { id: 'monsoon', label: 'Monsoon', summary: 'Dense clouds & rain', irradiance: '115 W/m²', wind: '23 km/h' },
  { id: 'storm', label: 'Storm', summary: 'Squall winds & low PV', irradiance: '40 W/m²', wind: '42 km/h' },
  { id: 'winter', label: 'Winter', summary: 'Crisp low-demand sun', irradiance: '370 W/m²', wind: '6 km/h' },
  { id: 'night', label: 'Night', summary: 'Zero PV irradiance', irradiance: '0 W/m²', wind: '8 km/h' },
];

export const HAZARD_DRILLS: Array<{
  id: HazardScenarioId;
  label: string;
  asset: string;
  outcome: string;
}> = [
  { id: 'overload', label: 'Overload', asset: 'MPPKVVCL Substation', outcome: 'Feeder trips on overcurrent protection' },
  { id: 'batteryThermal', label: 'Battery thermal', asset: 'BESS Compound', outcome: 'Contactor opens; storage isolated' },
  { id: 'solarDcFire', label: 'Solar DC fault', asset: 'Solar PV Feeder', outcome: 'PV combiner string isolated' },
  { id: 'windOverspeed', label: 'Wind overspeed', asset: 'Wind Turbine', outcome: 'Mechanical brake engages safely' },
  { id: 'lightningStrike', label: 'Lightning', asset: 'Campus Feeder', outcome: 'Surge arrester isolates line transient' },
];
