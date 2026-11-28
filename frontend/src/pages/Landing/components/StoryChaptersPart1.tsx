import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Cpu,
  RotateCcw,
  Sun,
  Wind,
  XCircle,
} from 'lucide-react';
import {
  buildDemoForecastSeries,
  CAMPUS_ASSETS,
  CANDIDATE_STRATEGIES,
  CampusAssetSpec,
} from '../data/suryaStoryData';
import { WeatherScenarioId } from '../scene/storyState';

interface Part1Props {
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onSelectAsset: (id: string | null) => void;
  onHoverAsset: (id: string | null) => void;
  onJumpToSection: (id: string) => void;
  onLaunchConsole?: () => void;
  onWeatherChange: (scenario: WeatherScenarioId) => void;
  weatherScenario: WeatherScenarioId;
  activeCandidateIndex: number;
  onSelectCandidate: (index: number) => void;
}

const SURYA_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

export const StoryChaptersPart1: React.FC<Part1Props> = ({
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onSelectAsset,
  onHoverAsset,
  onJumpToSection,
  onLaunchConsole,
  onWeatherChange,
  weatherScenario,
  activeCandidateIndex,
  onSelectCandidate,
}) => {
  const [intelligenceTab, setIntelligenceTab] = useState<'forecast' | 'decision'>('forecast');
  const [forecastTarget, setForecastTarget] = useState<'solar' | 'wind' | 'demand'>('solar');
  const forecastData = useMemo(() => buildDemoForecastSeries(forecastTarget), [forecastTarget]);

  const inspectedAsset: CampusAssetSpec = useMemo(
    () =>
      CAMPUS_ASSETS.find((a) => a.id === (focusedAssetId || hoveredAssetId)) ?? CAMPUS_ASSETS[0],
    [focusedAssetId, hoveredAssetId],
  );

  // SVG Forecast Geometry
  const svgW = 500;
  const svgH = 180;
  const pad = { top: 14, right: 14, bottom: 22, left: 34 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;
  const maxY = forecastTarget === 'solar' ? 300 : forecastTarget === 'wind' ? 140 : 260;

  const points = useMemo(() => {
    const getX = (i: number) => pad.left + (i / (forecastData.length - 1)) * plotW;
    const getY = (val: number) => pad.top + plotH - (Math.min(val, maxY) / maxY) * plotH;
    const p10Pts = forecastData.map((d, i) => `${getX(i).toFixed(1)},${getY(d.p10).toFixed(1)}`);
    const p50Pts = forecastData.map((d, i) => `${getX(i).toFixed(1)},${getY(d.p50).toFixed(1)}`);
    const p90Pts = forecastData.map((d, i) => `${getX(i).toFixed(1)},${getY(d.p90).toFixed(1)}`);
    const bandPolygon = [
      ...forecastData.map((d, i) => `${getX(i).toFixed(1)},${getY(d.p90).toFixed(1)}`),
      ...forecastData
        .slice()
        .reverse()
        .map((d, idx) => {
          const origIdx = forecastData.length - 1 - idx;
          return `${getX(origIdx).toFixed(1)},${getY(d.p10).toFixed(1)}`;
        }),
    ].join(' ');
    return {
      p10Line: `M ${p10Pts.join(' L ')}`,
      p50Line: `M ${p50Pts.join(' L ')}`,
      p90Line: `M ${p90Pts.join(' L ')}`,
      bandPolygon,
    };
  }, [forecastData, maxY, pad.left, pad.top, plotH, plotW]);

  return (
    <>
      {/* ===================================================================== */}
      {/* CHAPTER 01 — NEUMORPHIC ARCHITECTURAL HERO                            */}
      {/* ===================================================================== */}
      <section
        id="hero"
        data-story-section="0"
        className="relative flex min-h-[92dvh] flex-col justify-between px-4 pt-24 pb-8 sm:px-8 lg:px-14 pointer-events-none"
      >
        <div className="pointer-events-none absolute inset-0 z-0 scrim-left-light" />

        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-1 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: SURYA_EASE }}
            className="max-w-lg space-y-5 pointer-events-auto"
          >
            <h1 className="font-editorial text-4xl font-bold leading-[1.04] text-[#0f172a] sm:text-5xl lg:text-6xl">
              The Future of Campus Energy Is Intelligent.
            </h1>

            <p className="text-base leading-relaxed text-slate-600">
              SURYA transforms campus microgrids through weather forecasting, explainable
              optimisation, and reliability-first protection.
            </p>

            <div className="surya-neu-well border-l-4 border-l-[#0891b2] px-4 py-3 text-sm leading-relaxed text-slate-700">
              “Most campus energy tools are a rear-view mirror. SURYA is a decision engine with a
              reason for every decision.”
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                onClick={() => onJumpToSection('campus')}
                className="surya-neu-btn-dark group inline-flex items-center gap-3 rounded-full py-2 pl-5 pr-2 text-sm font-semibold"
              >
                <span>Explore Campus</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0f172a] shadow-sm transition-transform duration-300 surya-ease group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                </span>
              </button>

              {onLaunchConsole && (
                <button
                  onClick={onLaunchConsole}
                  className="surya-neu-btn-light inline-flex items-center rounded-full px-5 py-3 text-sm font-semibold"
                >
                  Open Console
                </button>
              )}
            </div>

            {/* Extruded Soft-UI Reference Microgrid Plaque */}
            <div className="surya-neu-card flex items-center gap-4 p-3.5 max-w-md">
              <img
                src="/landing/solar_canopy.jpg"
                alt="Prestige University campus solar canopy under clear daylight"
                className="surya-neu-photo h-16 w-24 shrink-0 object-cover"
              />
              <div className="pr-1">
                <div className="font-display text-xs font-bold text-[#0f172a]">
                  Prestige University Reference Microgrid
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                  300 kW solar, 120 kW wind, and 250 kW battery storage orchestrated in 3D.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Tactile Soft-UI Scroll Pill */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] items-center pt-4 pointer-events-auto">
          <button
            onClick={() => onJumpToSection('campus')}
            className="surya-neu-btn-light group flex items-center gap-3 rounded-full px-4 py-2 text-left focus-visible:outline-none"
          >
            <div className="scroll-cue-track">
              <div className="scroll-cue-dot" />
            </div>
            <span className="text-xs font-semibold text-[#0f172a]">
              Scroll to explore the 3D campus
            </span>
          </button>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* CHAPTER 02 — CONNECTED CAMPUS & POWER BALANCE (Interactive 3D Stage)  */}
      {/* ===================================================================== */}
      <section
        id="campus"
        data-story-section="1"
        className="relative flex min-h-[104dvh] flex-col justify-between px-4 py-16 sm:px-8 lg:px-14 pointer-events-none"
      >
        {/* Neumorphic Header Dock + Generation Balance Well */}
        <div className="surya-neu-bar mx-auto w-full max-w-[1320px] px-6 py-4 pointer-events-auto">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-1">
              <h2 className="font-editorial text-2xl font-bold leading-tight text-[#0f172a] sm:text-3xl">
                Nine Connected Assets. One Intelligent Microgrid.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Hover or click any building, turbine, solar array, battery unit, or utility feeder in the 3D view.
              </p>
            </div>

            <div className="surya-neu-well flex flex-wrap items-center gap-4 px-5 py-2.5 font-mono text-xs">
              <span>
                <strong className="text-[#d97706]">300 kW</strong> Solar
              </span>
              <span className="h-4 w-px bg-slate-400/40" />
              <span>
                <strong className="text-[#0891b2]">120 kW</strong> Wind
              </span>
              <span className="h-4 w-px bg-slate-400/40" />
              <span>
                <strong className="text-[#2563eb]">250 kW</strong> Battery
              </span>
            </div>
          </div>
        </div>

        {/* Open 3D Campus Viewport */}
        <div className="min-h-[300px] sm:min-h-[350px]" aria-hidden="true" />

        {/* Unified Neumorphic Asset Explorer Console */}
        <div className="mx-auto w-full max-w-[1320px] pointer-events-auto">
          <div className="surya-neu-card grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-12 items-center">
            {/* 9 Tactile Asset Buttons */}
            <div className="lg:col-span-6 space-y-3.5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {CAMPUS_ASSETS.map((asset) => {
                  const selected =
                    focusedAssetId === asset.id ||
                    (!focusedAssetId && hoveredAssetId === asset.id);
                  return (
                    <button
                      key={asset.id}
                      onMouseEnter={() => onHoverAsset(asset.id)}
                      onMouseLeave={() => onHoverAsset(null)}
                      onClick={() => onSelectAsset(focusedAssetId === asset.id ? null : asset.id)}
                      className={`px-3.5 py-2.5 text-left rounded-[1.2rem] transition-all ${
                        selected
                          ? 'surya-neu-btn-dark text-white'
                          : 'surya-neu-tile text-[#0f172a]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[10px] opacity-85">
                        <span
                          className="h-2 w-2 rounded-full shrink-0 shadow-sm"
                          style={{ backgroundColor: asset.flowColor }}
                        />
                        <span className="truncate">{asset.capacityLabel}</span>
                      </div>
                      <div className="mt-0.5 truncate text-xs font-bold">{asset.shortName}</div>
                    </button>
                  );
                })}
              </div>

              {/* Recessed Power Balance Instrument Readout */}
              <div className="surya-neu-well flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0f172a]">
                  <Activity className="h-3.5 w-3.5 text-[#0891b2]" strokeWidth={1.5} />
                  Balance (demo):
                </span>
                <span className="text-slate-600">
                  <strong className="text-[#d97706]">237.2</strong> Solar +{' '}
                  <strong className="text-[#0891b2]">38.6</strong> Wind −{' '}
                  <strong className="text-[#2563eb]">88.0</strong> BESS −{' '}
                  <strong className="text-[#475569]">32.2</strong> Grid ={' '}
                  <strong className="text-[#059669]">155.6 kW Demand</strong>
                </span>
              </div>
            </div>

            {/* Inspected Asset Photo + Readout */}
            <div className="lg:col-span-6 grid grid-cols-1 gap-4 sm:grid-cols-12 items-center lg:pl-2">
              <div className="sm:col-span-5">
                <img
                  src={inspectedAsset.imageSrc}
                  alt={inspectedAsset.imageAlt}
                  loading="lazy"
                  className="surya-neu-photo h-36 w-full object-cover"
                />
              </div>

              <div className="sm:col-span-7 surya-neu-tile p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {inspectedAsset.backendId} · {inspectedAsset.capacityLabel}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0f172a]">
                      {inspectedAsset.name}
                    </h3>
                  </div>

                  {focusedAssetId ? (
                    <button
                      onClick={() => onSelectAsset(null)}
                      className="surya-neu-btn-light inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold"
                    >
                      <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
                      <span>Reset</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => onSelectAsset(inspectedAsset.id)}
                      className="surya-neu-btn-dark shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold"
                    >
                      Focus
                    </button>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-slate-600">{inspectedAsset.summary}</p>

                <div className="flex items-center justify-between font-mono text-[11px] pt-1">
                  <span className="text-slate-500">
                    Output:{' '}
                    <strong className="text-[#d97706]">{inspectedAsset.modelledPowerKw}</strong>
                  </span>
                  <span className="text-[#059669] font-semibold">
                    {activeSection === 1
                      ? inspectedAsset.tierLabel ?? 'Microgrid Asset'
                      : 'Reference site'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* CHAPTER 03 — FORECASTING & 10-SECOND DECISION ENGINE                  */}
      {/* ===================================================================== */}
      <section
        id="intelligence"
        data-story-section="2"
        className="relative flex min-h-[96dvh] items-center px-4 py-16 sm:px-8 lg:px-14 pointer-events-none"
      >
        <div className="pointer-events-none absolute inset-0 z-0 scrim-left-light" />

        <div className="relative z-10 mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5 pointer-events-auto">
            <div className="space-y-2.5">
              <h2 className="font-editorial text-3xl font-bold leading-tight text-[#0f172a] sm:text-4xl lg:text-[2.65rem]">
                Predict Energy. Explain Every Dispatch Decision.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                SURYA pairs 48-hour quantile forecasting with an optimisation loop running every 10
                seconds — scoring cost, carbon, and battery reserve rules transparently.
              </p>
            </div>

            {/* Extruded Soft-UI Instrument Plaque */}
            <div className="surya-neu-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                {/* Segmented Mode Rocker Switch */}
                <div className="surya-neu-well inline-flex items-center gap-1 rounded-full p-1">
                  <button
                    onClick={() => setIntelligenceTab('forecast')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                      intelligenceTab === 'forecast'
                        ? 'surya-neu-btn-dark'
                        : 'text-slate-600 hover:text-[#0f172a]'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>48h Forecast (P10–P90)</span>
                  </button>
                  <button
                    onClick={() => setIntelligenceTab('decision')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                      intelligenceTab === 'decision'
                        ? 'surya-neu-btn-dark'
                        : 'text-slate-600 hover:text-[#0f172a]'
                    }`}
                  >
                    <Cpu className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>10s Optimizer</span>
                  </button>
                </div>

                {intelligenceTab === 'forecast' && (
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    {[
                      { id: 'clear' as WeatherScenarioId, label: 'Sun' },
                      { id: 'monsoon' as WeatherScenarioId, label: 'Rain' },
                      { id: 'storm' as WeatherScenarioId, label: 'Storm' },
                    ].map((w) => (
                      <button
                        key={w.id}
                        onClick={() => onWeatherChange(w.id)}
                        className={`rounded-full px-3 py-1 font-semibold ${
                          weatherScenario === w.id
                            ? 'surya-neu-btn-cyan'
                            : 'surya-neu-btn-light text-slate-600'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {intelligenceTab === 'forecast' ? (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2.5">
                    {[
                      { id: 'solar' as const, label: 'Solar (300 kW)', icon: Sun },
                      { id: 'wind' as const, label: 'Wind (120 kW)', icon: Wind },
                      { id: 'demand' as const, label: 'Demand (250 kW)', icon: Building2 },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const active = forecastTarget === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setForecastTarget(tab.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold ${
                            active
                              ? 'surya-neu-btn-amber'
                              : 'surya-neu-btn-light text-slate-600'
                          }`}
                        >
                          <Icon className="h-3 w-3" strokeWidth={1.5} />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Debossed Soft-UI Chart Bezel */}
                  <div className="surya-neu-well p-3.5">
                    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto overflow-visible">
                      <defs>
                        <linearGradient id="suryaForecastBandNeu" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#d97706" stopOpacity="0.30" />
                          <stop offset="100%" stopColor="#0891b2" stopOpacity="0.10" />
                        </linearGradient>
                      </defs>

                      {[0.25, 0.5, 0.75, 1].map((frac) => {
                        const y = pad.top + plotH * (1 - frac);
                        return (
                          <g key={frac}>
                            <line
                              x1={pad.left}
                              y1={y}
                              x2={svgW - pad.right}
                              y2={y}
                              stroke="rgba(15,23,42,0.09)"
                              strokeDasharray="3 4"
                            />
                            <text
                              x={pad.left - 6}
                              y={y + 3}
                              textAnchor="end"
                              fill="#475569"
                              fontSize="9"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {Math.round(maxY * frac)}
                            </text>
                          </g>
                        );
                      })}

                      <polygon points={points.bandPolygon} fill="url(#suryaForecastBandNeu)" />
                      <path d={points.p90Line} fill="none" stroke="#059669" strokeWidth="1.5" strokeDasharray="4 3" />
                      <path d={points.p10Line} fill="none" stroke="#0891b2" strokeWidth="1.5" strokeDasharray="4 3" />
                      <path d={points.p50Line} fill="none" stroke="#d97706" strokeWidth="2.8" strokeLinecap="round" />

                      {[0, 6, 12, 18, 24].map((idx) => {
                        const item = forecastData[idx];
                        if (!item) return null;
                        const x = pad.left + (idx / (forecastData.length - 1)) * plotW;
                        return (
                          <text
                            key={idx}
                            x={x}
                            y={svgH - 4}
                            textAnchor="middle"
                            fill="#475569"
                            fontSize="9"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {item.label}
                          </text>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] px-1">
                    <span className="text-[#0891b2] font-semibold">P10 Conservative</span>
                    <span className="text-[#d97706] font-bold">P50 Median</span>
                    <span className="text-[#059669] font-semibold">P90 Optimistic</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="surya-neu-well px-4 py-3 text-center font-mono text-xs font-bold text-[#0f172a]">
                    score = 0.6 × normalised cost + 0.4 × normalised carbon
                  </div>

                  <div className="space-y-3">
                    {CANDIDATE_STRATEGIES.map((cand, idx) => {
                      const isWinner = cand.selected;
                      const isActive = idx === activeCandidateIndex;
                      return (
                        <button
                          key={cand.id}
                          onClick={() => onSelectCandidate(idx)}
                          className={`w-full px-4 py-3 text-left transition-all ${
                            isWinner
                              ? 'surya-neu-card-emerald'
                              : isActive
                              ? 'surya-neu-btn-dark rounded-[1.2rem]'
                              : 'surya-neu-tile'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="inline-flex items-center gap-1.5">
                              {isWinner ? (
                                <CheckCircle2 className="h-4 w-4 text-[#059669]" strokeWidth={1.5} />
                              ) : (
                                <XCircle className="h-4 w-4 opacity-60" strokeWidth={1.5} />
                              )}
                              <span>{cand.name}</span>
                            </span>
                            <span className="font-mono">{cand.score.toFixed(3)}</span>
                          </div>
                          <p
                            className={`mt-1 text-[11px] ${
                              isActive && !isWinner ? 'text-slate-300' : 'text-slate-600'
                            }`}
                          >
                            {cand.reason}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-6" />
        </div>
      </section>
    </>
  );
};
