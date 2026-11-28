import React from 'react';
import {
  ArrowUpRight,
  CloudLightning,
  MousePointerClick,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { SuryaMark } from '@/components/SuryaMark';
import { HAZARD_DRILLS, WEATHER_PRESETS } from '../data/suryaStoryData';
import { HazardScenarioId, WeatherScenarioId } from '../scene/storyState';

interface Part2Props {
  shortfallActive: boolean;
  onToggleShortfall: (active: boolean) => void;
  weatherScenario: WeatherScenarioId;
  onWeatherChange: (scenario: WeatherScenarioId) => void;
  activeHazard: HazardScenarioId | null;
  onTriggerHazard: (hazard: HazardScenarioId | null) => void;
  orbitEnabled: boolean;
  onToggleOrbit: (enabled: boolean) => void;
  onJumpToSection: (id: string) => void;
  onLaunchConsole?: () => void;
  onLogin?: () => void;
  onSignup?: () => void;
}

export const StoryChaptersPart2: React.FC<Part2Props> = ({
  shortfallActive,
  onToggleShortfall,
  weatherScenario,
  onWeatherChange,
  activeHazard,
  onTriggerHazard,
  orbitEnabled,
  onToggleOrbit,
  onJumpToSection,
  onLaunchConsole,
  onLogin,
  onSignup,
}) => {
  return (
    <>
      {/* ===================================================================== */}
      {/* CHAPTER 04 — RELIABILITY GUARD & LIVE 3D SANDBOX                      */}
      {/* ===================================================================== */}
      <section
        id="sandbox"
        data-story-section="3"
        className="relative flex min-h-[104dvh] flex-col justify-between px-4 py-16 sm:px-8 lg:px-14 pointer-events-none"
      >
        {/* Top Neumorphic Control Bar */}
        <div className="surya-neu-bar mx-auto w-full max-w-[1320px] px-6 py-4 pointer-events-auto">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-1">
              <h2 className="font-editorial text-2xl font-bold leading-tight text-[#0f172a] sm:text-3xl">
                Reliability First. Test Faults Live in 3D.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Critical Administration loads stay shield-protected, batteries keep a locked 20%
                reserve floor, and non-critical Hostel loads shed first during shortfalls.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onToggleShortfall(!shortfallActive)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold ${
                  shortfallActive ? 'surya-neu-btn-rose' : 'surya-neu-btn-dark'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{shortfallActive ? 'Restore Normal Load' : 'Test Shortfall Shield'}</span>
              </button>

              <button
                onClick={() => onToggleOrbit(!orbitEnabled)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold ${
                  orbitEnabled ? 'surya-neu-btn-cyan' : 'surya-neu-btn-light'
                }`}
              >
                <MousePointerClick className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{orbitEnabled ? 'Lock Camera to Scroll' : 'Free Orbit 3D'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Open Center Interactive 3D Sandbox Viewport */}
        <div className="min-h-[300px] sm:min-h-[350px]" aria-hidden="true" />

        {/* Bottom Tactile Soft-UI Simulator Console + BESS Photo */}
        <div className="mx-auto w-full max-w-[1320px] pointer-events-auto">
          <div className="surya-neu-card grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-12 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  {WEATHER_PRESETS.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => onWeatherChange(w.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                        weatherScenario === w.id ? 'surya-neu-btn-dark' : 'surya-neu-btn-light'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
                <span className="surya-neu-well px-3.5 py-1 font-mono text-[11px] text-slate-600">
                  {WEATHER_PRESETS.find((w) => w.id === weatherScenario)?.irradiance} ·{' '}
                  {WEATHER_PRESETS.find((w) => w.id === weatherScenario)?.wind}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {HAZARD_DRILLS.map((h) => {
                  const active = activeHazard === h.id;
                  return (
                    <button
                      key={h.id}
                      onClick={() => onTriggerHazard(active ? null : h.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                        active ? 'surya-neu-btn-rose' : 'surya-neu-btn-light'
                      }`}
                    >
                      <CloudLightning
                        className={`h-3 w-3 ${active ? 'text-white' : 'text-rose-500'}`}
                        strokeWidth={1.5}
                      />
                      <span>{h.label}</span>
                    </button>
                  );
                })}

                {activeHazard && (
                  <button
                    onClick={() => onTriggerHazard(null)}
                    className="surya-neu-btn-light inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold"
                  >
                    <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              {activeHazard && (
                <p className="surya-neu-well px-4 py-2.5 text-xs text-rose-900 font-medium">
                  <strong>{HAZARD_DRILLS.find((h) => h.id === activeHazard)?.asset}:</strong>{' '}
                  {HAZARD_DRILLS.find((h) => h.id === activeHazard)?.outcome}
                </p>
              )}
            </div>

            {/* Compact LFP Reserve Protection Card */}
            <div className="lg:col-span-4 surya-neu-tile flex items-center gap-3.5 p-3.5">
              <img
                src="/landing/bess_daylight.jpg"
                alt="Modular campus LFP battery energy storage unit"
                loading="lazy"
                className="surya-neu-photo h-24 w-28 shrink-0 object-cover"
              />
              <div className="space-y-1.5">
                <div className="font-display text-xs font-bold text-[#0f172a]">
                  Protected Battery Reserve
                </div>
                <p className="text-[11px] leading-snug text-slate-600">
                  Economic dispatch cycles between 20% and 95% SoC, keeping 10%–20% locked for
                  critical loads.
                </p>
                <div className="surya-neu-well flex h-2.5 w-full overflow-hidden p-0.5">
                  <div className="rounded-l-full bg-rose-400" style={{ width: '10%' }} />
                  <div className="bg-amber-400" style={{ width: '10%' }} />
                  <div className="rounded-r-full bg-[#2563eb]" style={{ width: '75%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* CHAPTER 05 — EXPERIENCE SURYA & GET STARTED (Neumorphic Finale)       */}
      {/* ===================================================================== */}
      <section
        id="get-started"
        data-story-section="4"
        className="relative flex min-h-[82dvh] flex-col justify-between px-4 pt-16 pb-10 sm:px-8 lg:px-14 pointer-events-none"
      >
        <div className="pointer-events-none absolute inset-0 z-0 scrim-band-light" />

        <div className="relative z-10 mx-auto w-full max-w-[1320px] space-y-8 pointer-events-auto my-auto">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl space-y-2">
              <h2 className="font-editorial text-3xl font-bold leading-tight text-[#0f172a] sm:text-5xl">
                Build a Smarter Energy Future.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Explore the live console, test the standalone 3D simulator, or monitor operations with
                the SURYA Ops Android companion.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                onClick={onLaunchConsole}
                className="surya-neu-btn-dark group inline-flex items-center gap-3 rounded-full py-2 pl-5 pr-2 text-sm font-semibold"
              >
                <span>Open SURYA Console</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0f172a] shadow-sm transition-transform duration-300 surya-ease group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                </span>
              </button>

              {onSignup && (
                <button
                  onClick={onSignup}
                  className="surya-neu-btn-light inline-flex items-center rounded-full px-5 py-3 text-sm font-semibold"
                >
                  Create Account
                </button>
              )}

              {onLogin && (
                <button
                  onClick={onLogin}
                  className="surya-neu-btn-light inline-flex items-center rounded-full px-4 py-3 text-sm font-semibold text-slate-700"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>

          {/* 2-Up Extruded Soft-UI Photographic Cards */}
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
            <div className="surya-neu-card overflow-hidden p-4 space-y-4">
              <img
                src="/landing/campus_ops_tablet.jpg"
                alt="Campus operations engineers reviewing live renewable energy curves on a tablet"
                loading="lazy"
                className="surya-neu-photo h-52 w-full object-cover"
              />
              <div className="px-2 pb-1 space-y-2">
                <h3 className="font-display text-lg font-bold text-[#0f172a]">
                  Web Console &amp; Android Companion
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Inspect real-time modelled telemetry, 48-hour forecast bands, candidate audit logs,
                  CSV/PDF reports, and on-device mobile alerts across Viewer, Operator, and Admin
                  roles.
                </p>
              </div>
            </div>

            <div className="surya-neu-card overflow-hidden p-4 space-y-4">
              <img
                src="/landing/wind_solar_rooftop.jpg"
                alt="Campus rooftop solar arrays and vertical-axis wind turbines"
                loading="lazy"
                className="surya-neu-photo h-52 w-full object-cover"
              />
              <div className="px-2 pb-1 space-y-2">
                <h3 className="font-display text-lg font-bold text-[#0f172a]">
                  Engineering Prototype Disclosure
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  No physical metering hardware is connected; telemetry is modelled from weather,
                  physics, forecasting, and noise. Forecasting falls back to dummy ML models unless
                  artifacts are mounted, the 3D simulator runs independently of backend telemetry, and
                  no VNM regulatory compliance or hardware actuation is claimed.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Neumorphic Footer Strip */}
        <footer className="relative z-10 mx-auto mt-10 w-full max-w-[1320px] pt-4 pointer-events-auto">
          <div className="surya-neu-bar flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <SuryaMark size={26} className="rounded-lg shadow-[-2px_-2px_5px_rgba(255,255,255,0.9),2px_2px_5px_rgba(162,177,198,0.45)]" />
              <span className="font-display text-sm font-bold text-[#0f172a]">
                SURYA — Smart Unified Renewable Yield Automation
              </span>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-600">
              <button onClick={() => onJumpToSection('campus')} className="hover:text-[#0f172a]">
                Campus
              </button>
              <button onClick={() => onJumpToSection('intelligence')} className="hover:text-[#0f172a]">
                Forecast &amp; Brain
              </button>
              <button onClick={() => onJumpToSection('sandbox')} className="hover:text-[#0f172a]">
                3D Sandbox
              </button>
              <button onClick={onLaunchConsole} className="text-[#0891b2] hover:text-[#0e7490]">
                Open Console
              </button>
            </nav>
          </div>
        </footer>
      </section>
    </>
  );
};
