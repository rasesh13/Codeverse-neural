import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConnectionStatus, WebSocketProvider, useWebSocket } from './context/WebSocketContext';
import { ConnectionBanner } from './components/ConnectionBanner';
import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Overview } from './pages/Overview';
import { DigitalTwin } from './pages/DigitalTwin';
import { Optimizer } from './pages/Optimizer';
import { Renewables } from './pages/Renewables';
import { Battery } from './pages/Battery';
import { Grid } from './pages/Grid';
import { Scheduler } from './pages/Scheduler';
import { Alerts } from './pages/Alerts';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Forecast } from './pages/Forecast';
import { ProtectedRoute } from './components/ProtectedRoute';
import {
  Activity,
  BatteryCharging,
  Bell,
  ChevronDown,
  Clock,
  Cpu,
  FileSpreadsheet,
  Globe,
  Home,
  LayoutDashboard,
  LineChart,
  LogOut,
  LucideIcon,
  Menu,
  Settings as SettingsIcon,
  Sun,
  User,
  Zap,
} from 'lucide-react';
import { SuryaMark } from '@/components/SuryaMark';
import { SuryaAiWidget } from './components/SuryaAiWidget';
import { NotificationProvider, useNotifications } from './context/NotificationContext';

export type NavTab =
  | 'overview'
  | 'twin'
  | 'forecast'
  | 'optimizer'
  | 'renewables'
  | 'battery'
  | 'grid'
  | 'scheduler'
  | 'alerts'
  | 'reports'
  | 'settings';

interface AuthenticatedAppProps {
  onReturnToLanding?: () => void;
}

interface NavItem {
  id: NavTab;
  label: string;
  icon: LucideIcon;
}

const ACTIVE_TAB_KEY = 'surya_active_tab';

const STATUS_STYLES: Record<ConnectionStatus, { label: string; dot: string; pill: string }> = {
  connected: { label: 'Live', dot: 'bg-emerald-500', pill: 'bg-[#ecfdf5] text-[#047857]' },
  connecting: { label: 'Connecting', dot: 'bg-amber-500 animate-pulse', pill: 'bg-[#fffbeb] text-[#b45309]' },
  reconnecting: { label: 'Reconnecting', dot: 'bg-amber-500 animate-pulse', pill: 'bg-[#fffbeb] text-[#b45309]' },
  disconnected: { label: 'Offline', dot: 'bg-rose-500', pill: 'bg-[#fff1f2] text-[#be123c]' },
  error: { label: 'Offline', dot: 'bg-rose-500', pill: 'bg-[#fff1f2] text-[#be123c]' },
};

const useIstClock = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(now);
};

const AuthenticatedApp: React.FC<AuthenticatedAppProps> = ({
  onReturnToLanding,
}) => {
  const { user, logout, isAdmin } = useAuth();
  const { connectionStatus, isStale, activeAlerts } = useWebSocket();
  const clock = useIstClock();
  const navItems = useMemo<NavItem[]>(
    () => [
      { id: 'overview', label: 'Mission Control', icon: LayoutDashboard },
      { id: 'forecast', label: 'ML Forecasting', icon: LineChart },
      { id: 'twin', label: 'Digital Twin', icon: Cpu },
      { id: 'optimizer', label: 'Optimizer', icon: Zap },
      { id: 'renewables', label: 'Renewables', icon: Sun },
      { id: 'battery', label: 'Battery BESS', icon: BatteryCharging },
      { id: 'grid', label: 'Grid & Tariffs', icon: Globe },
      { id: 'scheduler', label: 'Scheduler', icon: Activity },
      { id: 'alerts', label: 'Alerts', icon: Bell },
      { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
      ...(isAdmin ? [{ id: 'settings' as NavTab, label: 'Settings', icon: SettingsIcon }] : []),
    ],
    [isAdmin],
  );

  const [activeTab, setActiveTab] = useState<NavTab>(
    () => (localStorage.getItem(ACTIVE_TAB_KEY) as NavTab | null) ?? 'overview',
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const { sendTestNotification, unreadCount } = useNotifications();
  const menuRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [navFade, setNavFade] = useState({ left: false, right: false });

  const current = navItems.find((item) => item.id === activeTab) ?? navItems[0];

  const selectTab = (id: NavTab) => {
    setActiveTab(id);
    localStorage.setItem(ACTIVE_TAB_KEY, id);
    window.scrollTo({ top: 0 });
    setTimeout(() => {
      const btn = navRef.current?.querySelector(`[data-tab-id="${id}"]`);
      if (btn) {
        btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }, 50);
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const updateNavFade = () => {
    const nav = navRef.current;
    if (!nav) return;
    setNavFade({
      left: nav.scrollLeft > 4,
      right: nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4,
    });
  };

  useEffect(() => {
    updateNavFade();
    window.addEventListener('resize', updateNavFade);
    return () => window.removeEventListener('resize', updateNavFade);
  }, [navItems]);

  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [current.id]);

  const status = STATUS_STYLES[connectionStatus];
  const statusLabel = connectionStatus === 'connected' && isStale ? 'Stale' : status.label;
  const alertCount = activeAlerts.length;
  const initials = (user?.email ?? '?').slice(0, 2).toUpperCase();

  return (
    <div className="surya-console flex min-h-[100dvh] flex-col bg-[#e4ebf5] text-[#0f172a]">
      {/* Subtle daylight Soft-UI ambient halo */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-72 bg-[radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.08),transparent_60%)]" />

      {/* Extruded Neumorphic Top Navigation Dock */}
      <header className="sticky top-0 z-40 bg-[#e4ebf5]/90 px-3 pt-3.5 pb-2.5 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="surya-neu-surface mx-auto max-w-[1600px] px-5 py-3.5 sm:px-6 space-y-3.5">
          <div className="flex items-center justify-between gap-4">
            {/* Logo & Platform Identity */}
            <div className="flex items-center gap-3">
              <SuryaMark size={38} className="rounded-xl shadow-[-3px_-3px_7px_rgba(255,255,255,0.9),3px_3px_7px_rgba(162,177,198,0.5)]" />
              <div className="leading-tight">
                <div className="font-display text-lg font-bold tracking-tight text-[#0f172a]">
                  SURYA
                </div>
                <div className="hidden text-[11px] font-medium text-slate-500 sm:block">
                  Operations Platform
                </div>
              </div>
            </div>

            {/* Active Microgrid Site Recessed Pill */}
            <div className="surya-neu-recessed hidden items-center gap-2.5 rounded-full px-4 py-1.5 text-xs xl:flex">
              <span className="relative flex h-2 w-2">
                {connectionStatus === 'connected' && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                )}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${status.dot}`} />
              </span>
              <span className="font-semibold text-[#0f172a]">VIT Bhopal University</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-500">MP Microgrid</span>
            </div>

            {/* Status, Clock, Notifications & User Pill */}
            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
              <div
                className={`hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-[-3px_-3px_7px_rgba(255,255,255,0.85),3px_3px_7px_rgba(162,177,198,0.45)] sm:flex whitespace-nowrap ${status.pill}`}
              >
                <span className={`h-2 w-2 rounded-full flex-shrink-0 ${status.dot}`} />
                <span>{statusLabel}</span>
              </div>

              <div className="hidden items-center gap-1.5 text-xs font-semibold tabular-nums text-[#0f172a] md:flex whitespace-nowrap">
                <Clock className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" strokeWidth={1.5} />
                <span>{clock} IST</span>
              </div>

              <button
                onClick={() => selectTab('alerts')}
                className="surya-neu-pill-light relative flex h-9 w-9 items-center justify-center text-[#0f172a]"
                aria-label={`Alerts${alertCount ? ` (${alertCount} active)` : ''}`}
              >
                <Bell className="h-4 w-4" strokeWidth={1.5} />
                {alertCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#e4ebf5]" />
                )}
              </button>

              <div className="relative z-50" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((value) => !value)}
                  className="surya-neu-pill-light flex items-center gap-2 py-1 pl-1 pr-3"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-[#059669] to-[#0891b2] text-[10px] font-bold text-[#ffffff] shadow-sm">
                    {initials}
                  </span>
                  <span className="hidden max-w-[160px] truncate text-xs font-semibold text-[#0f172a] md:block">
                    {user?.email}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                    strokeWidth={1.5}
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="surya-pop surya-neu-surface absolute right-0 z-50 mt-2.5 w-72 overflow-hidden !bg-[#e6edf6] p-2 shadow-[-8px_-8px_20px_rgba(255,255,255,0.96),12px_12px_26px_rgba(148,163,184,0.65)]"
                  >
                    <div className="surya-neu-recessed mb-2 p-3.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <User className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Signed in as</span>
                      </div>
                      <div className="mt-1 truncate text-sm font-bold text-[#0f172a]">
                        {user?.email}
                      </div>
                      <span
                        className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          user?.role === 'admin'
                            ? 'bg-[#ecfdf5] text-[#047857]'
                            : user?.role === 'operator'
                            ? 'bg-[#ecfeff] text-[#0e7490]'
                            : 'bg-[#dfe7f2] text-[#334155]'
                        }`}
                      >
                        {user?.role}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {onReturnToLanding && (
                        <button
                          role="menuitem"
                          onClick={onReturnToLanding}
                          className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold text-[#0f172a] transition-colors hover:bg-[#dfe7f2]"
                        >
                          <Home className="h-4 w-4 text-[#d97706]" strokeWidth={1.5} />
                          <span>Overview Site</span>
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            selectTab('settings');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold text-[#0f172a] transition-colors hover:bg-[#dfe7f2]"
                        >
                          <SettingsIcon className="h-4 w-4 text-[#0891b2]" strokeWidth={1.5} />
                          <span>Settings</span>
                        </button>
                      )}
                      <button
                        role="menuitem"
                        onClick={logout}
                        className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-semibold text-[#e11d48] transition-colors hover:bg-[#fff1f2]"
                      >
                        <LogOut className="h-4 w-4" strokeWidth={1.5} />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Debossed Soft-UI Navigation Channel Bar */}
          <div className="relative">
            {navFade.left && (
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 rounded-l-full bg-gradient-to-r from-[#dfe7f2] to-transparent" />
            )}
            {navFade.right && (
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 rounded-r-full bg-gradient-to-l from-[#dfe7f2] to-transparent" />
            )}
            <nav
              ref={navRef}
              onScroll={updateNavFade}
              aria-label="Main navigation"
              className="surya-tabs surya-neu-recessed flex gap-1.5 overflow-x-auto rounded-full p-1.5"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = current.id === item.id;
                const badge = item.id === 'alerts' && alertCount > 0 ? alertCount : null;
                return (
                  <button
                    key={item.id}
                    data-tab-id={item.id}
                    onClick={() => selectTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group relative flex flex-shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold tracking-normal transition-all duration-200 ${
                      isActive
                        ? 'surya-neu-pill-dark text-[#ffffff]'
                        : 'text-[#475569] hover:bg-[#ecf1f9]/70 hover:text-[#0f172a]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 flex-shrink-0 transition-colors ${
                        isActive ? 'text-[#ffffff]' : 'text-[#64748b] group-hover:text-[#0f172a]'
                      }`}
                      strokeWidth={1.5}
                    />
                    <span>{item.label}</span>
                    {badge !== null && (
                      <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-[#ffffff]">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Connection / Staleness Banner */}
      <ConnectionBanner />

      {/* Main Content Viewport */}
      <main className="relative z-10 mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-8">
        <div key={current.id} className="surya-page">
          <ProtectedRoute requiredRole={current.id === 'settings' ? 'admin' : 'viewer'}>
            {current.id === 'overview' ? (
              <Overview />
            ) : current.id === 'forecast' ? (
              <Forecast />
            ) : current.id === 'twin' ? (
              <DigitalTwin />
            ) : current.id === 'optimizer' ? (
              <Optimizer />
            ) : current.id === 'renewables' ? (
              <Renewables />
            ) : current.id === 'battery' ? (
              <Battery />
            ) : current.id === 'grid' ? (
              <Grid />
            ) : current.id === 'scheduler' ? (
              <Scheduler />
            ) : current.id === 'alerts' ? (
              <Alerts />
            ) : current.id === 'reports' ? (
              <Reports />
            ) : current.id === 'settings' ? (
              <Settings />
            ) : (
              <Overview />
            )}
          </ProtectedRoute>
        </div>
      </main>

      {/* Bottom-Right SURYA AI Copilot Button & Drawer */}
      <SuryaAiWidget
        viewState="console"
        activeTabLabel={current.label}
        activeAlerts={activeAlerts.map(
          (a) => `[${a.severity}] ${a.metric_name ? `${a.metric_name}: ` : ''}${a.message}`,
        )}
      />

      {/* Mobile Ergonomic Claymorphic Bottom Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 bg-[#edf2f8]/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.6rem)] pt-2 backdrop-blur-xl lg:hidden border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="surya-clay-surface mx-auto flex max-w-md items-center justify-around px-2 py-1 shadow-sm">
          <button
            onClick={() => {
              setMobileMoreOpen(false);
              selectTab('overview');
            }}
            className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${
              activeTab === 'overview' ? 'text-[#0891b2] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <LayoutDashboard className="h-5 w-5" strokeWidth={activeTab === 'overview' ? 2.2 : 1.7} />
            <span className="text-[10px]">Overview</span>
          </button>
          <button
            onClick={() => {
              setMobileMoreOpen(false);
              selectTab('battery');
            }}
            className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${
              activeTab === 'battery' ? 'text-[#0891b2] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BatteryCharging className="h-5 w-5" strokeWidth={activeTab === 'battery' ? 2.2 : 1.7} />
            <span className="text-[10px]">Battery</span>
          </button>
          <button
            onClick={() => {
              setMobileMoreOpen(false);
              selectTab('forecast');
            }}
            className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${
              activeTab === 'forecast' ? 'text-[#0891b2] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <LineChart className="h-5 w-5" strokeWidth={activeTab === 'forecast' ? 2.2 : 1.7} />
            <span className="text-[10px]">Forecast</span>
          </button>
          <button
            onClick={() => {
              setMobileMoreOpen(false);
              selectTab('grid');
            }}
            className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${
              activeTab === 'grid' ? 'text-[#0891b2] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Globe className="h-5 w-5" strokeWidth={activeTab === 'grid' ? 2.2 : 1.7} />
            <span className="text-[10px]">Grid</span>
          </button>
          <button
            onClick={() => {
              setMobileMoreOpen(false);
              selectTab('alerts');
            }}
            className={`relative flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${
              activeTab === 'alerts' ? 'text-[#0891b2] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div className="relative">
              <Bell className="h-5 w-5" strokeWidth={activeTab === 'alerts' ? 2.2 : 1.7} />
              {(alertCount > 0 || unreadCount > 0) && (
                <span className="absolute -top-1 -right-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white shadow-sm">
                  {alertCount || unreadCount}
                </span>
              )}
            </div>
            <span className="text-[10px]">Alerts</span>
          </button>
          <button
            onClick={() => setMobileMoreOpen(!mobileMoreOpen)}
            className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${
              ['twin', 'optimizer', 'renewables', 'scheduler', 'reports', 'settings'].includes(activeTab) || mobileMoreOpen
                ? 'text-[#0891b2] font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Menu className="h-5 w-5" strokeWidth={1.7} />
            <span className="text-[10px]">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Drawer Sheet */}
      {mobileMoreOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40 backdrop-blur-sm lg:hidden animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setMobileMoreOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 surya-clay-surface max-h-[80vh] overflow-y-auto rounded-t-3xl border-t border-slate-200 p-5 shadow-2xl space-y-4">
            <div className="mx-auto h-1 w-12 rounded-full bg-slate-300" />
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
              <div className="font-display text-sm font-bold text-[#0b1220]">Additional Views & Tools</div>
              <button
                onClick={() => setMobileMoreOpen(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'twin' as NavTab, label: 'Digital Twin', icon: Cpu },
                { id: 'optimizer' as NavTab, label: 'Optimizer', icon: Zap },
                { id: 'renewables' as NavTab, label: 'Renewables', icon: Sun },
                { id: 'scheduler' as NavTab, label: 'Scheduler', icon: Activity },
                { id: 'reports' as NavTab, label: 'Reports', icon: FileSpreadsheet },
                ...(isAdmin ? [{ id: 'settings' as NavTab, label: 'Settings', icon: SettingsIcon }] : []),
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      selectTab(item.id);
                      setMobileMoreOpen(false);
                    }}
                    className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-[#0891b2]/10 border-[#0891b2]/30 text-[#0891b2] font-semibold'
                        : 'bg-white/80 border-slate-200/70 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    <span className="text-xs font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-200/60 space-y-2">
              <button
                onClick={() => {
                  sendTestNotification();
                }}
                className="surya-clay-pill-light flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold text-sky-700"
              >
                <Bell className="h-4 w-4" />
                <span>Test Local Notification Sound & Banner</span>
              </button>

              <button
                onClick={() => {
                  logout();
                  setMobileMoreOpen(false);
                }}
                className="flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const CONSOLE_VIEW_KEY = 'surya_view';

const RootApp: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [viewState, setViewStateRaw] = useState<'landing' | 'login' | 'signup' | 'console'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view');
      if (viewParam === 'login' || viewParam === 'signup' || viewParam === 'console') {
        return viewParam;
      }
      if (window.location.hash === '#login') return 'login';
      if (window.location.hash === '#signup') return 'signup';
    }
    return sessionStorage.getItem(CONSOLE_VIEW_KEY) === 'console' ? 'console' : 'landing';
  });

  const setViewState = (next: 'landing' | 'login' | 'signup' | 'console') => {
    if (next === 'console') sessionStorage.setItem(CONSOLE_VIEW_KEY, 'console');
    else sessionStorage.removeItem(CONSOLE_VIEW_KEY);
    setViewStateRaw(next);
  };

  // Prevent recursive SPA nesting if /simulator static bundle is missing or fails to serve
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/simulator')) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#e4ebf5] p-6 text-center text-[#0f172a]">
        <div className="surya-neu-surface max-w-md p-6 space-y-2">
          <div className="font-display text-lg font-bold">3D Simulator Bundle Unavailable</div>
          <p className="text-xs text-slate-600">
            Build the simulator output to <code className="font-mono">public/simulator</code> using{' '}
            <code className="font-mono">npm run build:simulator</code>.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#e4ebf5] text-[#0f172a]">
        <div className="surya-neu-surface flex flex-col items-center px-10 py-8">
          <SuryaMark size={56} className="animate-pulse rounded-2xl shadow-[-4px_-4px_10px_rgba(255,255,255,0.9),4px_4px_10px_rgba(162,177,198,0.5)]" />
          <p className="mt-4 font-display text-sm font-semibold text-[#0f172a]">
            Initializing SURYA System
          </p>
        </div>
      </div>
    );
  }

  if (isAuthenticated && viewState !== 'landing') {
    return (
      <>
        <WebSocketProvider>
          <AuthenticatedApp
            onReturnToLanding={() => setViewState('landing')}
          />
        </WebSocketProvider>
      </>
    );
  }

  return (
    <>
      {viewState === 'login' ? (
        <Login
          onNavigateSignup={() => setViewState('signup')}
          onNavigateLanding={() => setViewState('landing')}
          onSuccess={() => setViewState('console')}
        />
      ) : viewState === 'signup' ? (
        <Signup
          onNavigateLogin={() => setViewState('login')}
          onNavigateLanding={() => setViewState('landing')}
          onSuccess={() => setViewState('console')}
        />
      ) : (
        <LandingPage
          onLaunchConsole={() => {
            if (isAuthenticated) {
              setViewState('console');
            } else {
              setViewState('login');
            }
          }}
          onLogin={() => setViewState('login')}
          onSignup={() => setViewState('signup')}
        />
      )}

      <SuryaAiWidget
        viewState={viewState}
      />
    </>
  );
};

export function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <RootApp />
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
