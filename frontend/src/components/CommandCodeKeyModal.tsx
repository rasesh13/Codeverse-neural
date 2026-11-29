import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { apiAI, getCommandCodeApiKey, setCommandCodeApiKey } from '../services/api';

interface CommandCodeKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandCodeKeyModal: React.FC<CommandCodeKeyModalProps> = ({ isOpen, onClose }) => {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [hasExistingKey, setHasExistingKey] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const stored = getCommandCodeApiKey();
    setApiKeyInput(stored ?? '');
    setHasExistingKey(Boolean(stored));
    setStatusFeedback(null);
    setShowKey(false);
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveWithoutTest = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = apiKeyInput.trim();
    if (!cleaned) {
      setStatusFeedback({ ok: false, message: 'Enter your Command Code API key before saving.' });
      return;
    }
    setCommandCodeApiKey(cleaned);
    setHasExistingKey(true);
    setStatusFeedback({
      ok: true,
      message: 'Saved for SURYA AI and Executive PDF exports.',
    });
  };

  const handleVerifyAndSave = async () => {
    const cleaned = apiKeyInput.trim();
    if (!cleaned) {
      setStatusFeedback({ ok: false, message: 'Enter a Command Code API key to verify.' });
      return;
    }
    setIsVerifying(true);
    setStatusFeedback(null);
    try {
      const res = await apiAI.verifyKey(cleaned);
      setCommandCodeApiKey(cleaned);
      setHasExistingKey(true);
      setStatusFeedback({
        ok: true,
        message: `Connected (${res.model} via ${res.provider}).`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Key verification failed.';
      setStatusFeedback({ ok: false, message: msg });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleClearKey = () => {
    setCommandCodeApiKey(null);
    setApiKeyInput('');
    setHasExistingKey(false);
    setStatusFeedback({ ok: true, message: 'Key cleared from this browser.' });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0f172a]/25 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cmd-key-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="surya-pop surya-neu-surface surya-ai-scroll max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto p-6 text-[#0f172a] space-y-5">
        {/* Header matching site topbar identity */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="surya-neu-flat flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#0891b2]">
              <KeyRound className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 id="cmd-key-modal-title" className="font-display text-base font-bold text-[#0f172a]">
                Command Code API Key
              </h2>
              <p className="font-mono text-[11px] font-medium text-[#64748b]">
                deepseek/deepseek-v4.1-flash
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close API key settings"
            className="surya-neu-pill-light flex h-9 w-9 shrink-0 items-center justify-center text-[#64748b] hover:text-[#0f172a]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Locked Provider Recessed Channel */}
        <div className="surya-neu-recessed flex items-center justify-between px-4 py-2.5 text-xs">
          <span className="font-medium text-[#475569]">Provider (Locked)</span>
          <a
            href="https://commandcode.ai/docs/provider"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-[#0891b2] hover:text-[#0f172a]"
          >
            <span>Command Code</span>
            <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
          </a>
        </div>

        <form onSubmit={handleSaveWithoutTest} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="cmd-api-key-input" className="block text-xs font-semibold text-[#334155]">
              API Key
            </label>
            <div className="relative">
              <input
                id="cmd-api-key-input"
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Paste your Command Code API key..."
                autoComplete="off"
                className="surya-neu-input w-full py-2.5 pl-3.5 pr-10 font-mono text-xs text-[#0f172a] placeholder-[#94a3b8]"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#64748b] hover:text-[#0f172a]"
              >
                {showKey ? (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            </div>
            <p className="text-[11px] text-[#64748b]">
              Saved in this browser for SURYA AI and PDF Executive Summaries.
            </p>
          </div>

          {statusFeedback && (
            <div
              className={`flex items-start gap-2 rounded-xl border-l-2 px-3 py-2 text-xs ${
                statusFeedback.ok
                  ? 'border-l-[#059669] bg-[#ecfdf5]/80 text-[#065f46]'
                  : 'border-l-[#e11d48] bg-[#fff1f2]/85 text-[#9f1239]'
              }`}
            >
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                  statusFeedback.ok ? 'text-[#059669]' : 'text-[#e11d48]'
                }`}
                strokeWidth={1.75}
              />
              <span className="font-medium">{statusFeedback.message}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <div>
              {hasExistingKey && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#e11d48] transition-colors hover:bg-[#fff1f2]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="surya-neu-pill-light px-4 py-2 text-xs font-semibold text-[#0f172a]"
              >
                Save
              </button>
              <button
                type="button"
                onClick={handleVerifyAndSave}
                disabled={isVerifying}
                className="surya-neu-pill-dark inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#ffffff] disabled:opacity-60"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                    <span>Testing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Test &amp; Save</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
