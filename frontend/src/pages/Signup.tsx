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
  ShieldCheck,
} from 'lucide-react';
import { SuryaMark } from '@/components/SuryaMark';
import { GoogleSignInButton } from '../components/GoogleSignInButton';

interface SignupProps {
  onNavigateLogin: () => void;
  onNavigateLanding?: () => void;
  onSuccess?: () => void;
}

export const Signup: React.FC<SignupProps> = ({ onNavigateLogin, onNavigateLanding, onSuccess }) => {
  const { signup, loginWithGoogle, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleGoBack = () => {
    if (onNavigateLanding) {
      onNavigateLanding();
    } else {
      window.history.back();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signup(email, password);
      if (onSuccess) {
        onSuccess();
      }
    } catch {
      // Handled in AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayError = localError || error;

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

            {onNavigateLanding && (
              <button
                type="button"
                onClick={handleGoBack}
                className="surya-neu-pill-light inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Overview</span>
              </button>
            )}
          </div>

          <div className="overflow-hidden rounded-[1.5rem] shadow-[-6px_-6px_14px_rgba(255,255,255,0.92),6px_6px_14px_rgba(162,177,198,0.55),0_0_0_3px_#e4ebf5,0_0_0_4px_rgba(255,255,255,0.68)]">
            <img
              src="/landing/campus_ops_tablet.jpg"
              alt="Campus engineers reviewing microgrid telemetry on a sunlit balcony"
              className="h-64 w-full object-cover"
            />
          </div>

          <div className="space-y-4">
            <h1 className="font-editorial text-2xl font-bold leading-snug text-[#0f172a]">
              Provision operations access for your campus energy digital twin.
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Explore live campus power flows, inspect explainable candidate strategies, and export
              sustainability reports across governed Viewer, Operator, and Admin roles.
            </p>

            <div className="surya-neu-recessed flex items-start gap-2.5 px-4 py-3 text-xs text-[#059669]">
              <ShieldCheck className="h-4 w-4 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <span className="text-slate-700">
                <strong className="text-[#0f172a]">Bootstrap Provisioning:</strong> The first
                account created is designated as <strong className="text-[#059669]">System Administrator</strong>.
              </span>
            </div>
          </div>
        </div>

        {/* Right Neumorphic Registration Card */}
        <div className="lg:col-span-6 mx-auto w-full max-w-md surya-neu-surface p-7 sm:p-9 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <SuryaMark size={44} className="rounded-xl shadow-[-3px_-3px_7px_rgba(255,255,255,0.9),3px_3px_7px_rgba(162,177,198,0.5)] lg:hidden" />
              <div>
                <h2 className="font-editorial text-2xl font-bold tracking-tight text-[#0f172a]">
                  Create Account
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Register for SURYA Operations Platform
                </p>
              </div>
            </div>

            {onNavigateLanding && (
              <button
                type="button"
                onClick={handleGoBack}
                className="surya-neu-pill-light inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Back</span>
              </button>
            )}
          </div>

          <div className="surya-neu-recessed flex items-start gap-2.5 px-3.5 py-2.5 text-xs text-slate-700 lg:hidden">
            <ShieldCheck className="h-4 w-4 flex-shrink-0 text-[#059669] mt-0.5" strokeWidth={1.5} />
            <span>
              <strong className="text-[#0f172a]">Bootstrap Provisioning:</strong> First account
              becomes System Administrator.
            </span>
          </div>

          {displayError && (
            <div className="surya-neu-recessed flex items-start gap-2.5 bg-rose-50/70 px-4 py-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 flex-shrink-0 text-rose-600 mt-0.5" strokeWidth={1.5} />
              <div className="flex-1">{displayError}</div>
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
                  placeholder="engineer@campus.edu.in"
                  className="surya-neu-input w-full py-3 pl-11 pr-4 text-sm placeholder-slate-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                Password (min 8 characters)
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500">
                  <Lock className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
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

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                Confirm Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500">
                  <Lock className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="surya-neu-input w-full py-3 pl-11 pr-4 text-sm placeholder-slate-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="surya-neu-pill-dark group flex w-full items-center justify-between py-2 pl-6 pr-2 text-sm font-semibold disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Creating Account...' : 'Register Account'}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0f172a] shadow-sm transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                )}
              </span>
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
            <span>Already have an account? </span>
            <button
              type="button"
              onClick={onNavigateLogin}
              className="font-semibold text-[#0891b2] hover:text-[#0f172a] hover:underline"
            >
              Sign in here
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
