import React from 'react';
import { BatteryCharging, ShieldAlert } from 'lucide-react';

interface BatteryGaugeProps {
  socPercent: number;
  reserveFloor?: number;
  minSoc?: number;
  maxSoc?: number;
  powerKw: number; // positive = discharge, negative = charge
  healthPercent?: number;
  temperatureCelsius?: number;
}

export const BatteryGauge: React.FC<BatteryGaugeProps> = ({
  socPercent,
  reserveFloor = 20,
  minSoc = 10,
  maxSoc = 95,
  powerKw,
  healthPercent = 98,
  temperatureCelsius,
}) => {
  const safeSoc = Math.min(100, Math.max(0, socPercent));
  const isCharging = powerKw < 0;
  const isDischarging = powerKw > 0;
  const isBelowReserve = safeSoc <= reserveFloor;

  const getSocColor = () => {
    if (safeSoc <= minSoc) return 'from-rose-500 to-red-500';
    if (safeSoc <= reserveFloor) return 'from-amber-500 to-orange-500';
    if (safeSoc <= 50) return 'from-amber-400 to-emerald-500';
    return 'from-emerald-500 to-cyan-500';
  };

  return (
    <div className="surya-neu-surface flex flex-col items-center justify-between p-6">
      {/* Header */}
      <div className="flex w-full items-center justify-between border-b border-slate-900/[0.06] pb-3.5">
        <div className="flex items-center gap-2">
          <BatteryCharging className="h-5 w-5 text-[#2563eb]" strokeWidth={1.5} />
          <span className="text-xs font-bold uppercase tracking-wider text-[#0f172a]">
            State of Charge (SoC)
          </span>
        </div>
        {isBelowReserve && (
          <span className="flex items-center gap-1 rounded-full bg-[#fffbeb] px-2.5 py-0.5 text-[10px] font-bold text-[#b45309] shadow-sm">
            <ShieldAlert className="h-3 w-3 text-[#d97706]" strokeWidth={1.5} />
            <span>Below Reserve Floor</span>
          </span>
        )}
      </div>

      {/* Concentric Neumorphic Dial Gauge */}
      <div className="relative my-6 flex h-48 w-48 items-center justify-center rounded-full border border-white/60 bg-[#e4ebf5] p-2.5 shadow-[-8px_-8px_18px_rgba(255,255,255,0.92),8px_8px_18px_rgba(162,177,198,0.54)]">
        {/* Debossed ring moat */}
        <div className="relative flex h-full w-full items-center justify-center rounded-full bg-[#dfe7f2] p-1.5 shadow-[inset_5px_5px_10px_rgba(162,177,198,0.48),inset_-5px_-5px_10px_rgba(255,255,255,0.92)]">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="transparent"
              stroke="rgba(148,163,184,0.22)"
              strokeWidth="9"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="9"
              strokeDasharray={263.89}
              strokeDashoffset={263.89 - (263.89 * safeSoc) / 100}
              strokeLinecap="round"
              className={`transition-all duration-700 ${
                safeSoc <= reserveFloor ? 'text-[#d97706]' : 'text-[#059669]'
              }`}
            />
          </svg>

          {/* Extruded Central Dial Cap */}
          <div className="absolute flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full border border-white/65 bg-gradient-to-br from-[#ecf1f9] to-[#dce4f1] text-center shadow-[-5px_-5px_12px_rgba(255,255,255,0.92),5px_5px_12px_rgba(162,177,198,0.50)]">
            <span className="font-display text-3xl font-bold tracking-tight text-[#0f172a]">
              {safeSoc.toFixed(0)}%
            </span>
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {isCharging ? 'Charging' : isDischarging ? 'Discharging' : 'Standby'}
            </span>
            <span className="mt-1 font-mono text-xs font-bold text-[#2563eb]">
              {Math.abs(powerKw).toFixed(1)} kW
            </span>
          </div>
        </div>
      </div>

      {/* Limits & Reserve Progress Bar */}
      <div className="w-full space-y-3">
        <div className="space-y-2">
          <div className="surya-neu-recessed relative h-3.5 w-full overflow-hidden rounded-full p-0.5">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${getSocColor()} transition-all duration-500`}
              style={{ width: `${safeSoc}%` }}
            />
            <div
              className="pointer-events-none absolute inset-y-0.5 w-0.5 rounded-full bg-[#d97706]"
              style={{ left: `${reserveFloor}%` }}
              aria-hidden="true"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#b45309]">
              <span className="h-2 w-2 rounded-full bg-[#d97706]" />
              <span>Reserve Floor: {reserveFloor}%</span>
            </span>
            <span className="font-mono text-slate-500">Window {minSoc}%–{maxSoc}%</span>
          </div>
        </div>

        {/* Operating Limits Grid */}
        <div className="grid grid-cols-4 gap-2 border-t border-slate-900/[0.06] pt-3 text-center text-xs">
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Min SoC</div>
            <div className="font-semibold text-[#0f172a]">{minSoc}%</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Max SoC</div>
            <div className="font-semibold text-[#0f172a]">{maxSoc}%</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Health</div>
            <div className="font-semibold text-[#059669]">{healthPercent}%</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Temp</div>
            <div className="font-semibold text-[#0f172a]">
              {temperatureCelsius !== undefined ? `${temperatureCelsius.toFixed(1)} °C` : '28.5 °C'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
