import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { SuryaMark } from '@/components/SuryaMark';
import { GoogleSignInButton } from '../components/GoogleSignInButton';

interface LoginProps {
  onNavigateSignup: () => void;
  onNavigateLanding?: () => void;
  onSuccess?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onNavigateSignup, onNavigateLanding, onSuccess }) => {
  const { login, loginWithGoogle, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGoBack = () => {
    if (onNavigateLanding) {
      onNavigateLanding();
    } else {
      window.history.back();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    clearError();
    setIsSubmitting(true);
    try {
      await login(email, password);
      if (onSuccess) {
        onSuccess();
      }
    } catch {
      // Error handled in AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#e4ebf5] text-[#0f172a] flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto grid w-full max-w-[1120px] grid-cols-1 gap-8 lg:grid-cols-12 items-center">
        {/* Left Daylight Editorial Neumorphic Showcase */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between surya-neu-surface p-7 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <SuryaMark size={38} className="rounded-xl shadow-[-3px_-3px_7px_rgba(255,255,255,0.9),3px_3px_7px_rgba(162,177,198,0.5)]" />
              <div>
                <div className="font-display text-lg font-bold tracking-tight text-[#0f172a]">SURYA</div>
                <div className="text-xs text-slate-500">Smart Unified Renewable Yield Automation</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoBack}
              className="surya-neu-pill-light inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Overview</span>
            </button>
          </div>

          <div className="overflow-hidden rounded-[1.5rem] shadow-[-6px_-6px_14px_rgba(255,255,255,0.92),6px_6px_14px_rgba(162,177,198,0.55),0_0_0_3px_#e4ebf5,0_0_0_4px_rgba(255,255,255,0.68)]">
            <img
              src="/landing/solar_canopy.jpg"
              alt="Sunlit campus solar canopy infrastructure"
              className="h-64 w-full object-cover"
            />
          </div>

          <div className="space-y-4">
            <h1 className="font-editorial text-2xl font-bold leading-snug text-[#0f172a]">
              Campus microgrid decisions with a reason behind every dispatch.
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Monitor live digital twin assets, inspect 48-hour P10–P90 weather forecasts, and track
              cost-and-carbon optimisation cycles across university feeders.
            </p>

            <div className="grid grid-cols-2 gap-3.5 pt-1">
              <div className="surya-neu-recessed px-4 py-3">
                <div className="text-[11px] font-medium text-slate-500">Generation Mix</div>
                <div className="mt-0.5 font-display text-base font-bold text-[#0f172a]">
                  300 kW Solar · 120 kW Wind
                </div>
              </div>
              <div className="surya-neu-recessed px-4 py-3">
                <div className="text-[11px] font-medium text-slate-500">Storage &amp; Guard</div>
                <div className="mt-0.5 font-display text-base font-bold text-[#059669]">
                  250 kW · 20% Reserve
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Neumorphic Auth Card */}
        <div className="lg:col-span-6 mx-auto w-full max-w-md surya-neu-surface p-7 sm:p-9 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <SuryaMark size={44} className="rounded-xl shadow-[-3px_-3px_7px_rgba(255,255,255,0.9),3px_3px_7px_rgba(162,177,198,0.5)] lg:hidden" />
              <div>
                <h2 className="font-editorial text-2xl font-bold tracking-tight text-[#0f172a]">
                  Sign in to Console
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Access SURYA Operations Platform
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoBack}
              aria-label="Return to landing overview"
              className="surya-neu-pill-light inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold lg:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Back</span>
            </button>
          </div>

          {error && (
            <div className="surya-neu-recessed flex items-start gap-2.5 bg-rose-50/70 px-4 py-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 flex-shrink-0 text-rose-600 mt-0.5" strokeWidth={1.5} />
              <div className="flex-1">{error}</div>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                Email Address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500">
                  <Mail className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@surya-campus.in"
                  className="surya-neu-input w-full py-3 pl-11 pr-4 text-sm placeholder-slate-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500">
                  <Lock className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="surya-neu-input w-full py-3 pl-11 pr-11 text-sm placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 hover:text-[#0f172a]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="surya-neu-pill-dark group flex w-full items-center justify-between py-2 pl-6 pr-2 text-sm font-semibold disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Authenticating...' : 'Sign In to Console'}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0f172a] shadow-sm transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                )}
              </span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={async () => {
                setEmail('admin@vitbhopal.ac.in');
                setPassword('SuryaAdmin2026!');
                clearError();
                setIsSubmitting(true);
                try {
                  await login('admin@vitbhopal.ac.in', 'SuryaAdmin2026!');
                  if (onSuccess) onSuccess();
                } catch {
                  // Handled in AuthContext
                } finally {
                  setIsSubmitting(false);
                }
              }}
              className="surya-clay-pill-light flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold text-sky-700 hover:text-sky-900 border border-sky-200/80 bg-sky-50/60"
            >
              <span>⚡ Quick Demo Sign In (Campus Admin)</span>
            </button>
          </form>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-400">
              <span className="h-px flex-1 bg-slate-400/35" />
              <span>or continue with</span>
              <span className="h-px flex-1 bg-slate-400/35" />
            </div>
            <GoogleSignInButton
              onCredential={async (idToken) => {
                clearError();
                try {
                  await loginWithGoogle(idToken);
                  if (onSuccess) onSuccess();
                } catch {
                  // Error is shown by the auth context.
                }
              }}
            />
          </div>

          <div className="pt-1 text-center text-xs text-slate-600">
            <span>Need an account? </span>
            <button
              type="button"
              onClick={onNavigateSignup}
              className="font-semibold text-[#0891b2] hover:text-[#0f172a] hover:underline"
            >
              Create account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
