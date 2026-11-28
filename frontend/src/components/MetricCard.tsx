import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: {
    value: string;
    isPositive: boolean;
    label?: string;
  };
  badge?: React.ReactNode;
}

const ACCENT_RGB: Record<string, string> = {
  emerald: '5, 150, 105',
  green: '22, 163, 74',
  teal: '13, 148, 136',
  cyan: '8, 145, 178',
  sky: '2, 132, 199',
  blue: '37, 99, 235',
  indigo: '79, 70, 229',
  violet: '124, 58, 237',
  purple: '147, 51, 234',
  pink: '219, 39, 119',
  rose: '225, 29, 72',
  red: '220, 38, 38',
  orange: '234, 88, 12',
  amber: '217, 119, 6',
  yellow: '202, 138, 4',
  slate: '100, 116, 139',
};

const accentFor = (iconColor: string) => {
  const name = iconColor.match(/text-([a-z]+)-\d+/)?.[1] ?? 'emerald';
  return ACCENT_RGB[name] ?? ACCENT_RGB.emerald;
};

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  unit,
  subtitle,
  icon: Icon,
  iconColor = 'text-[#059669]',
  iconBg = 'bg-[#ecfdf5]',
  trend,
  badge,
}) => {
  const accent = accentFor(iconColor);
  return (
    <div
      className="surya-clay-surface group relative flex flex-col justify-between overflow-hidden p-5 sm:p-6 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 shadow-md hover:shadow-lg"
      style={{ '--accent': accent } as React.CSSProperties}
    >
      {/* Subtle pastel clay glow */}
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(var(--accent),0.12),transparent_70%)]" />

      {/* Header */}
      <div className="relative flex items-start justify-between gap-3">
        <span className="pt-1 text-xs font-semibold uppercase tracking-[0.06em] text-slate-600">
          {title}
        </span>
        <div
          className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border-0 ${iconBg} shadow-[inset_0_3px_6px_rgba(255,255,255,0.92),inset_0_-3px_6px_rgba(148,169,198,0.2),0_6px_14px_-6px_rgba(15,35,68,0.12)]`}
        >
          <Icon className={`h-5 w-5 ${iconColor}`} strokeWidth={1.5} />
        </div>
      </div>

      {/* Main Value */}
      <div className="relative mt-4 flex items-baseline gap-2">
        <span className="font-display text-[2.45rem] font-bold leading-none tracking-tight text-[#0b1220] tabular-nums">
          {value}
        </span>
        {unit && <span className="text-base font-semibold text-slate-500">{unit}</span>}
      </div>

      {/* Footer / Trend */}
      {(subtitle || trend || badge) && (
        <div className="relative mt-4 flex items-center justify-between gap-2 border-t border-slate-900/[0.06] pt-3">
          {subtitle && <span className="truncate text-xs text-slate-500">{subtitle}</span>}
          {trend && (
            <span
              className={`text-xs font-semibold ${
                trend.isPositive ? 'text-[#047857]' : 'text-[#b45309]'
              }`}
            >
              {trend.value} {trend.label}
            </span>
          )}
          {badge && <div>{badge}</div>}
        </div>
      )}
    </div>
  );
};
