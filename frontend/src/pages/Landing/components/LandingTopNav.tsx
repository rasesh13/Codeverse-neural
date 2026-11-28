import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Compass } from 'lucide-react';
import { SuryaMark } from '@/components/SuryaMark';
import { STORY_SECTIONS } from '../data/suryaStoryData';

interface LandingTopNavProps {
  activeSection: number;
  scrollProgress: number;
  onJumpToSection: (sectionId: string) => void;
  onLaunchConsole?: () => void;
  onLogin?: () => void;
}

const SURYA_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

export const LandingTopNav: React.FC<LandingTopNavProps> = ({
  activeSection,
  scrollProgress,
  onJumpToSection,
  onLaunchConsole,
  onLogin,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const current = STORY_SECTIONS[activeSection] ?? STORY_SECTIONS[0];

  const quickLinks = [
    { id: 'campus', label: 'Campus' },
    { id: 'intelligence', label: 'Forecast & Brain' },
    { id: 'sandbox', label: '3D Sandbox' },
    { id: 'get-started', label: 'Get Started' },
  ];

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 px-4 pt-3.5 sm:px-6 lg:px-10 pointer-events-none">
        <div className="surya-neu-nav mx-auto flex max-w-[1120px] items-center justify-between gap-3 rounded-full px-3 py-2 sm:px-4 pointer-events-auto">
          {/* Brand Identity */}
          <button
            onClick={() => onJumpToSection('hero')}
            className="flex items-center gap-2.5 rounded-full py-0.5 pl-0.5 pr-2 text-left transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]"
          >
            <SuryaMark size={30} className="shrink-0 rounded-xl shadow-[-3px_-3px_6px_rgba(255,255,255,0.9),3px_3px_6px_rgba(162,177,198,0.5)]" />
            <span className="font-display text-sm font-bold tracking-tight text-[#0f172a] sm:text-base">
              SURYA
            </span>
          </button>

          {/* Center Chapter Links inside Debossed Soft-UI Channel */}
          <nav
            aria-label="Story sections"
            className="surya-neu-well hidden items-center gap-1 rounded-full p-1 lg:flex"
          >
            {quickLinks.map((link) => {
              const isCurrent = current.id === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => onJumpToSection(link.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 surya-ease ${
                    isCurrent
                      ? 'surya-neu-btn-dark'
                      : 'text-slate-600 hover:text-[#0f172a]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {onLogin && (
              <button
                onClick={onLogin}
                className="surya-neu-btn-light hidden rounded-full px-3.5 py-1.5 text-xs font-semibold sm:inline-flex"
              >
                Sign In
              </button>
            )}

            <button
              onClick={onLaunchConsole}
              className="surya-neu-btn-dark group inline-flex items-center gap-2.5 rounded-full py-1.5 pl-4 pr-1.5 text-xs font-semibold"
            >
              <span>Open Console</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#0f172a] shadow-sm transition-transform duration-300 surya-ease group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
            </button>

            <button
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              className="surya-neu-btn-light relative inline-flex h-9 w-9 flex-col items-center justify-center rounded-full lg:hidden"
            >
              <span
                className={`block h-[1.5px] w-4 rounded-full bg-[#0f172a] transition-all duration-300 surya-ease ${
                  drawerOpen ? 'translate-y-[1.5px] rotate-45' : '-translate-y-1'
                }`}
              />
              <span
                className={`block h-[1.5px] w-4 rounded-full bg-[#0f172a] transition-all duration-300 surya-ease ${
                  drawerOpen ? '-translate-y-0 -rotate-45' : 'translate-y-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Recessed Neumorphic Scroll Progress Groove */}
        <div className="mx-auto mt-2 h-[4px] max-w-[1040px] overflow-hidden rounded-full bg-[#dfe7f2] shadow-[inset_2px_2px_4px_rgba(162,177,198,0.5),inset_-2px_-2px_4px_rgba(255,255,255,0.9)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#d97706] via-[#0891b2] to-[#059669] transition-[width] duration-200 surya-ease"
            style={{ width: `${Math.round(scrollProgress * 100)}%` }}
          />
        </div>
      </header>

      {/* Mobile Neumorphic Overlay */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: SURYA_EASE }}
            className="fixed inset-0 z-30 flex flex-col justify-between bg-[#e4ebf5]/96 px-6 pt-24 pb-8 backdrop-blur-2xl lg:hidden"
          >
            <div className="mx-auto w-full max-w-md space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Compass className="h-4 w-4 text-[#0891b2]" strokeWidth={1.5} />
                <span>Sections</span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {STORY_SECTIONS.map((sec, idx) => {
                  const isActive = idx === activeSection;
                  return (
                    <button
                      key={sec.id}
                      onClick={() => {
                        setDrawerOpen(false);
                        onJumpToSection(sec.id);
                      }}
                      className={`flex items-center justify-between rounded-[1.25rem] px-4 py-3 text-left font-display text-sm font-semibold ${
                        isActive ? 'surya-neu-btn-dark' : 'surya-neu-tile text-[#0f172a]'
                      }`}
                    >
                      <span>{sec.shortLabel}</span>
                      <ArrowUpRight className="h-4 w-4 opacity-70" strokeWidth={1.5} />
                    </button>
                  );
                })}
              </div>
            </div>

            {onLogin && (
              <div className="mx-auto w-full max-w-md">
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    onLogin();
                  }}
                  className="surya-neu-btn-light w-full rounded-full py-3.5 text-xs font-semibold"
                >
                  Sign In to SURYA Console
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tactile Soft-UI Progress Beacons */}
      <aside
        aria-label="Section progress navigation"
        className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex pointer-events-auto"
      >
        {STORY_SECTIONS.map((sec, idx) => {
          const isActive = idx === activeSection;
          return (
            <button
              key={sec.id}
              onClick={() => onJumpToSection(sec.id)}
              className="group flex items-center gap-2.5 text-right focus-visible:outline-none"
              aria-label={`Jump to ${sec.shortLabel}`}
            >
              <span
                className={`text-xs font-semibold transition-all duration-200 surya-ease ${
                  isActive
                    ? 'surya-neu-btn-light px-3 py-1 rounded-full'
                    : 'opacity-0 translate-x-1 text-slate-600 group-hover:opacity-100 group-hover:translate-x-0 group-hover:bg-[#ecf1f9] group-hover:shadow-[-4px_-4px_8px_rgba(255,255,255,0.9),4px_4px_8px_rgba(162,177,198,0.45)] group-hover:px-3 group-hover:py-1 group-hover:rounded-full'
                }`}
              >
                {sec.shortLabel}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  isActive
                    ? 'h-3.5 w-3.5 bg-gradient-to-tr from-[#0891b2] to-[#0f172a] shadow-[-3px_-3px_6px_rgba(255,255,255,0.9),3px_3px_6px_rgba(15,23,42,0.35)] ring-2 ring-[#e4ebf5]'
                    : 'h-2.5 w-2.5 bg-[#dfe7f2] shadow-[inset_2px_2px_4px_rgba(162,177,198,0.6),inset_-2px_-2px_4px_rgba(255,255,255,0.95)] group-hover:bg-[#0891b2]'
                }`}
              />
            </button>
          );
        })}
      </aside>
    </>
  );
};
