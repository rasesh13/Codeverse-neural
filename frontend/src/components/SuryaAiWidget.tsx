import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Eye,
  KeyRound,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AIChatHistoryTurn,
  AIPageContextPayload,
  apiAI,
  getCommandCodeApiKey,
} from '../services/api';
import { MarkdownMessage } from './MarkdownMessage';
import { SuryaMark } from './SuryaMark';

export const AI_QUICK_PROMPT_TAGS: readonly string[] = [
  'Why did the battery discharge at 3 PM?',
  'How much did we save this week versus last?',
  'Which building shed load most often?',
  'Is anything stale right now?',
];

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

interface SuryaAiWidgetProps {
  viewState: 'landing' | 'login' | 'signup' | 'console';
  activeTabLabel?: string;
  activeAlerts?: string[];
  onOpenKeyModal: () => void;
}

function captureCurrentPageContext(
  viewState: 'landing' | 'login' | 'signup' | 'console',
  activeTabLabel?: string,
  activeAlerts?: string[],
): AIPageContextPayload {
  if (typeof document === 'undefined') {
    return { view_state: viewState, active_tab: activeTabLabel };
  }

  const rootEl =
    document.querySelector('main') || document.getElementById('root') || document.body;

  const headings = Array.from(rootEl.querySelectorAll('h1, h2, h3'))
    .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
    .filter((t) => t.length > 0 && t.length <= 120)
    .slice(0, 10);

  const clone = rootEl.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll('script, style, svg, iframe, input[type="password"], [data-surya-ai-widget]')
    .forEach((node) => node.remove());

  const visibleText = (clone.textContent || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3600);

  return {
    view_state: viewState,
    active_tab: activeTabLabel || (viewState === 'landing' ? 'Landing Page' : viewState),
    url_path: window.location.pathname + window.location.search + window.location.hash,
    headings,
    visible_metrics_summary: visibleText,
    active_alerts: activeAlerts?.slice(0, 6) ?? [],
  };
}

export const SuryaAiWidget: React.FC<SuryaAiWidgetProps> = ({
  viewState,
  activeTabLabel,
  activeAlerts,
  onOpenKeyModal,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [hasKey, setHasKey] = useState<boolean>(() => Boolean(getCommandCodeApiKey()));
  const [serverKeyAvailable, setServerKeyAvailable] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [tagFade, setTagFade] = useState({ left: false, right: true });
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);

  const syncKeyState = useCallback(() => {
    setHasKey(Boolean(getCommandCodeApiKey()));
  }, []);

  useEffect(() => {
    window.addEventListener('surya-cmd-key-changed', syncKeyState);
    return () => window.removeEventListener('surya-cmd-key-changed', syncKeyState);
  }, [syncKeyState]);

  useEffect(() => {
    if (!isOpen) return;
    apiAI
      .getStatus()
      .then((res) => {
        setServerKeyAvailable(Boolean(res.server_key_configured));
        if (res.key_configured) setHasKey(true);
      })
      .catch(() => {
        // Offline or unreachable backend will be surfaced when messaging
      });

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const updateTagFade = useCallback(() => {
    const el = tagsRef.current;
    if (!el) return;
    setTagFade({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    if (!isOpen || messages.length === 0) return;
    updateTagFade();
    window.addEventListener('resize', updateTagFade);
    return () => window.removeEventListener('resize', updateTagFade);
  }, [isOpen, messages.length, updateTagFade]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, isOpen]);

  const viewingLabel =
    viewState === 'console'
      ? activeTabLabel || 'Operations Console'
      : viewState === 'landing'
      ? '3D Campus'
      : viewState === 'login'
      ? 'Sign In'
      : 'Create Account';

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const pageContext = captureCurrentPageContext(viewState, viewingLabel, activeAlerts);
      const history: AIChatHistoryTurn[] = messages
        .filter((m) => !m.isError)
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await apiAI.chat({
        message: trimmed,
        siteId: 1,
        pageContext,
        history,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
        },
      ]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach Command Code AI right now.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: msg,
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const isReady = hasKey || serverKeyAvailable;

  return (
    <div
      data-surya-ai-widget="true"
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 text-[#0f172a] sm:bottom-5 sm:right-5"
    >
      {/* Floating Soft-UI Panel matched to SURYA Design System */}
      {isOpen && (
        <section
          aria-label="SURYA AI Copilot"
          className="surya-pop surya-neu-surface flex h-auto max-h-[min(calc(100dvh-7.5rem),590px)] w-[calc(100vw-2rem)] flex-col overflow-hidden text-[#0f172a] sm:w-[428px]"
        >
          {/* Header matching SURYA top navigation identity */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/60 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <SuryaMark
                size={32}
                className="shrink-0 rounded-xl shadow-[-3px_-3px_7px_rgba(255,255,255,0.9),3px_3px_7px_rgba(162,177,198,0.5)]"
              />
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-2">
                  <h2 className="font-display truncate text-sm font-bold tracking-tight text-[#0f172a]">
                    SURYA AI
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isReady
                        ? 'bg-[#ecfdf5] text-[#059669]'
                        : 'bg-[#fffbeb] text-[#b45309]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isReady ? 'bg-[#10b981]' : 'bg-[#f59e0b]'
                      }`}
                    />
                    <span>{isReady ? 'Live' : 'Key'}</span>
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#64748b]">
                  {viewingLabel} · deepseek-v4.1-flash
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onOpenKeyModal}
                title={isReady ? 'Command Code API Key active' : 'Add Command Code API Key'}
                aria-label="Command Code API Key"
                className="surya-neu-pill-light relative flex h-8 w-8 items-center justify-center text-[#334155] hover:text-[#0f172a]"
              >
                <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span
                  className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${
                    isReady ? 'bg-[#10b981]' : 'bg-[#f59e0b]'
                  }`}
                />
              </button>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  title="New conversation"
                  aria-label="New conversation"
                  className="surya-neu-pill-light flex h-8 w-8 items-center justify-center text-[#64748b] hover:text-[#0f172a]"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI assistant"
                className="surya-neu-pill-light flex h-8 w-8 items-center justify-center text-[#64748b] hover:text-[#0f172a]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Recessed Command Code Key Strip (never shrinks vertically) */}
          {!isReady && (
            <div className="surya-neu-recessed mx-4 mt-3 flex shrink-0 items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-xs">
              <span className="font-medium text-[#334155]">Command Code key required</span>
              <button
                type="button"
                onClick={onOpenKeyModal}
                className="surya-neu-pill-dark shrink-0 px-3 py-1 text-[11px] font-bold text-[#ffffff]"
              >
                Add Key
              </button>
            </div>
          )}

          {/* Main Scrollable Chat Viewport */}
          <div className="surya-ai-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="space-y-3">
                {/* Active Page Context Recessed Summary Pill */}
                <div className="surya-neu-recessed flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs">
                  <span className="inline-flex min-w-0 items-center gap-2 text-[#475569]">
                    <Eye className="h-3.5 w-3.5 shrink-0 text-[#0891b2]" strokeWidth={1.75} />
                    <span className="truncate">
                      Viewing <strong className="font-semibold text-[#0f172a]">{viewingLabel}</strong>
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() =>
                      void sendQuestion(
                        `Explain what is visible on "${viewingLabel}" right now and summarize how SURYA works.`,
                      )
                    }
                    className="shrink-0 font-bold text-[#0891b2] transition-colors hover:text-[#0f172a] disabled:opacity-50"
                  >
                    Explain page →
                  </button>
                </div>

                {/* Required Quick Prompt Tags in Website's Extruded Flat Card Style */}
                <div className="space-y-2 pt-0.5">
                  <div className="px-1 text-[10.5px] font-bold uppercase tracking-wider text-[#64748b]">
                    Quick Prompts
                  </div>
                  {AI_QUICK_PROMPT_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      disabled={isSending}
                      onClick={() => void sendQuestion(tag)}
                      className="surya-neu-flat group flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold text-[#0f172a] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:shadow-[inset_3px_3px_6px_rgba(162,177,198,0.48),inset_-3px_-3px_6px_rgba(255,255,255,0.9)] disabled:opacity-50"
                    >
                      <span className="leading-snug">{tag}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-[#64748b] transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0891b2]"
                        strokeWidth={1.75}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[85%] min-w-0 break-words rounded-[1.25rem] rounded-br-sm bg-gradient-to-br from-[#1e293b] to-[#0f172a] px-4 py-2.5 text-[12.5px] leading-relaxed text-[#ffffff] shadow-[-3px_-3px_8px_rgba(255,255,255,0.75),4px_4px_12px_rgba(15,23,42,0.28),inset_1px_1px_2px_rgba(255,255,255,0.16)] [overflow-wrap:anywhere]">
                        {msg.content}
                      </div>
                    ) : (
                      <div
                        className={`max-w-[96%] min-w-0 rounded-[1.25rem] rounded-bl-sm px-4 py-3 ${
                          msg.isError
                            ? 'border border-l-2 border-white/60 border-l-[#e11d48] bg-[#fff1f2]/90 text-xs text-[#881337] shadow-[-4px_-4px_10px_rgba(255,255,255,0.85),4px_4px_10px_rgba(162,177,198,0.42)]'
                            : 'surya-neu-flat text-[#0f172a]'
                        }`}
                      >
                        {msg.isError && (
                          <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#be123c]">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                            <span>Connection issue</span>
                          </div>
                        )}
                        {msg.isError ? (
                          <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                            {msg.content}
                          </div>
                        ) : (
                          <MarkdownMessage content={msg.content} />
                        )}
                        {msg.isError && msg.content.toLowerCase().includes('key') && (
                          <button
                            type="button"
                            onClick={onOpenKeyModal}
                            className="mt-2 block text-[11px] font-bold text-[#0891b2] hover:underline"
                          >
                            Open Command Code Key Setup →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {isSending && (
                  <div className="flex justify-start">
                    <div className="surya-neu-flat inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-medium text-[#475569]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0891b2]" strokeWidth={1.75} />
                      <span>Thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={scrollEndRef} />
              </>
            )}
          </div>

          {/* Debossed Navigation-Style Prompt Tag Bar (shrink-0 prevents flex compression) */}
          {messages.length > 0 && (
            <div className="shrink-0 px-4 pt-1 pb-2">
              <div className="relative">
                {tagFade.left && (
                  <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 rounded-l-full bg-gradient-to-r from-[#dfe7f2] via-[#dfe7f2]/85 to-transparent" />
                )}
                {tagFade.right && (
                  <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-11 rounded-r-full bg-gradient-to-l from-[#dfe7f2] via-[#dfe7f2]/85 to-transparent" />
                )}
                <div
                  ref={tagsRef}
                  onScroll={updateTagFade}
                  className="surya-tabs surya-neu-recessed flex items-center gap-1.5 overflow-x-auto rounded-full p-1.5"
                >
                  {AI_QUICK_PROMPT_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      disabled={isSending}
                      onClick={() => void sendQuestion(tag)}
                      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-white/65 bg-gradient-to-br from-[#ecf1f9] to-[#dce4f1] px-3 py-1.5 text-[11px] font-semibold leading-none text-[#334155] shadow-[-2px_-2px_5px_rgba(255,255,255,0.85),2px_2px_5px_rgba(162,177,198,0.42)] transition-all hover:text-[#0f172a] active:shadow-[inset_2px_2px_4px_rgba(162,177,198,0.48),inset_-2px_-2px_4px_rgba(255,255,255,0.9)] disabled:opacity-50"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Debossed Soft-UI Capsule Composer (shrink-0 prevents vertical clipping) */}
          <form onSubmit={handleSubmit} className="shrink-0 px-4 pb-4 pt-1">
            <div className="surya-neu-recessed flex items-center gap-2 rounded-full p-1.5 pl-4 focus-within:ring-2 focus-within:ring-[#0891b2]/35">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about this page..."
                className="surya-ai-input h-8 min-w-0 flex-1 bg-transparent text-[13px] leading-normal text-[#0f172a] placeholder-[#64748b] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label="Send message"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all ${
                  input.trim() && !isSending
                    ? 'surya-neu-pill-dark text-[#ffffff]'
                    : 'cursor-not-allowed bg-[#cfd8e6] text-[#64748b]'
                }`}
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Extruded Neumorphic Pill Trigger matched to Website Action Buttons */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isOpen ? 'Close SURYA AI' : 'Open SURYA AI'}
        aria-expanded={isOpen}
        className={`inline-flex items-center gap-2.5 py-2 pl-2 pr-4 text-xs font-semibold ${
          isOpen ? 'surya-neu-pill-light text-[#0f172a]' : 'surya-neu-pill-dark text-[#ffffff]'
        }`}
      >
        <span
          className={`relative flex h-7 w-7 items-center justify-center rounded-full ${
            isOpen
              ? 'surya-neu-socket text-[#0f172a]'
              : 'bg-gradient-to-tr from-[#059669] to-[#0891b2] text-[#ffffff] shadow-sm'
          }`}
        >
          {isOpen ? (
            <X className="h-3.5 w-3.5" strokeWidth={2} />
          ) : (
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.85} />
          )}
          <span
            className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ${
              isOpen ? 'ring-[#e4ebf5]' : 'ring-[#0f172a]'
            } ${isReady ? 'bg-[#10b981]' : 'bg-[#f59e0b]'}`}
          />
        </span>
        <span className="font-display tracking-tight">{isOpen ? 'Close AI' : 'Ask SURYA AI'}</span>
      </button>
    </div>
  );
};
