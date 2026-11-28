export type WeatherScenarioId = 'clear' | 'monsoon' | 'storm' | 'winter' | 'night';
export type HazardScenarioId =
  | 'overload'
  | 'transformerFire'
  | 'batteryThermal'
  | 'solarDcFire'
  | 'windOverspeed'
  | 'lightningStrike';

export interface StorySceneState {
  /** Normalized scroll progress across the entire 11-section narrative [0..1] */
  scrollProgress: number;
  /** Currently dominant section index [0..10] */
  activeSection: number;
  /** Local progress inside the active section [0..1] */
  sectionProgress: number;
  /** Currently hovered asset in Section 03 */
  hoveredAssetId: string | null;
  /** Currently selected/focused asset in Section 03 */
  focusedAssetId: string | null;
  /** Section 05 weather override ('day' | 'cloudy' | 'windy') or Section 10 simulator preset */
  weatherScenario: WeatherScenarioId;
  /** Section 07 shortfall demonstration toggle */
  shortfallActive: boolean;
  /** Section 06 highlighted candidate index */
  activeCandidateIndex: number;
  /** Section 10 active hazard drill */
  activeHazard: HazardScenarioId | null;
  /** Section 10 interactive OrbitControls mode */
  orbitEnabled: boolean;
  /** True when user prefers reduced motion */
  reducedMotion: boolean;
}

export const INITIAL_STORY_STATE: StorySceneState = {
  scrollProgress: 0,
  activeSection: 0,
  sectionProgress: 0,
  hoveredAssetId: null,
  focusedAssetId: null,
  weatherScenario: 'clear',
  shortfallActive: false,
  activeCandidateIndex: 1,
  activeHazard: null,
  orbitEnabled: false,
  reducedMotion: false,
};
