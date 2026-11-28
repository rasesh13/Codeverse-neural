import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import '@fontsource-variable/outfit';
import './landing.css';
import './landing-motion.css';
import { LandingTopNav } from './components/LandingTopNav';
import { StoryChaptersPart1 } from './components/StoryChaptersPart1';
import { StoryChaptersPart2 } from './components/StoryChaptersPart2';
import { STORY_SECTIONS } from './data/suryaStoryData';
import {
  HazardScenarioId,
  INITIAL_STORY_STATE,
  StorySceneState,
  WeatherScenarioId,
} from './scene/storyState';

gsap.registerPlugin(ScrollTrigger);

const LazyCampusScrollCanvas = React.lazy(() => import('./scene/CampusScrollCanvas'));

export interface LandingPageProps {
  onLaunchConsole?: () => void;
  onLogin?: () => void;
  onSignup?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchConsole,
  onLogin,
  onSignup,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const storyRef = useRef<StorySceneState>({ ...INITIAL_STORY_STATE });

  const [activeSection, setActiveSection] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoveredAssetId, setHoveredAssetId] = useState<string | null>(null);
  const [focusedAssetId, setFocusedAssetId] = useState<string | null>(null);
  const [weatherScenario, setWeatherScenario] = useState<WeatherScenarioId>('clear');
  const [shortfallActive, setShortfallActive] = useState(false);
  const [activeCandidateIndex, setActiveCandidateIndex] = useState(0);
  const [activeHazard, setActiveHazard] = useState<HazardScenarioId | null>(null);
  const [orbitEnabled, setOrbitEnabled] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  // Track viewport size & reduced motion preferences cleanly
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => {
      setReducedMotion(mq.matches);
      storyRef.current.reducedMotion = mq.matches;
    };
    storyRef.current.reducedMotion = mq.matches;

    window.addEventListener('resize', onResize);
    mq.addEventListener('change', onMotion);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMotion);
    };
  }, []);

  // Sync interactive UI state into the shared 3D animation ref without re-mounting WebGL
  useEffect(() => {
    storyRef.current.hoveredAssetId = hoveredAssetId;
    storyRef.current.focusedAssetId = focusedAssetId;
    storyRef.current.weatherScenario = weatherScenario;
    storyRef.current.shortfallActive = shortfallActive;
    storyRef.current.activeCandidateIndex = activeCandidateIndex;
    storyRef.current.activeHazard = activeHazard;
    storyRef.current.orbitEnabled = orbitEnabled;
  }, [
    hoveredAssetId,
    focusedAssetId,
    weatherScenario,
    shortfallActive,
    activeCandidateIndex,
    activeHazard,
    orbitEnabled,
  ]);

  // Lenis smooth scroll + GSAP ScrollTrigger choreography (preserves normal scrolling, zero scroll-jacking)
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;

    let lenis: Lenis | null = null;
    let tickerFn: ((t: number) => void) | null = null;

    if (!reducedMotion && !isMobile) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.1,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      tickerFn = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      // Master timeline progress across the whole scrollytelling container
      ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          storyRef.current.scrollProgress = self.progress;
          setScrollProgress((prev) =>
            Math.abs(prev - self.progress) > 0.008 ? self.progress : prev,
          );
        },
      });

      // Individual section activation & local progress
      const sections = root.querySelectorAll<HTMLElement>('[data-story-section]');
      sections.forEach((el) => {
        const idx = Number(el.dataset.storySection || 0);
        ScrollTrigger.create({
          trigger: el,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => {
            storyRef.current.activeSection = idx;
            setActiveSection(idx);
            if (idx !== 1) setFocusedAssetId(null);
            if (idx !== 3) setOrbitEnabled(false);
          },
          onEnterBack: () => {
            storyRef.current.activeSection = idx;
            setActiveSection(idx);
            if (idx !== 1) setFocusedAssetId(null);
            if (idx !== 3) setOrbitEnabled(false);
          },
          onUpdate: (self) => {
            if (storyRef.current.activeSection === idx) {
              storyRef.current.sectionProgress = self.progress;
            }
          },
        });
      });
    }, root);

    return () => {
      ctx.revert();
      if (tickerFn) gsap.ticker.remove(tickerFn);
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
    };
  }, [isMobile, reducedMotion]);

  const handleJumpToSection = useCallback(
    (sectionId: string) => {
      const target = document.getElementById(sectionId);
      if (!target) return;
      const idx = STORY_SECTIONS.findIndex((s) => s.id === sectionId);
      if (idx >= 0) {
        storyRef.current.activeSection = idx;
        setActiveSection(idx);
      }
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: 0 });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion],
  );

  const handleSelectAsset = useCallback((id: string | null) => {
    setFocusedAssetId((prev) => (id && prev === id ? null : id));
  }, []);

  const handleTriggerHazard = useCallback((hazard: HazardScenarioId | null) => {
    setActiveHazard(hazard);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={containerRef}
        className="landing-root min-h-[100dvh] bg-[#edf2f8] text-[#0b1220] selection:bg-amber-200 selection:text-[#0b1220]"
      >
        {/* Lazy-Loaded Persistent 3D Campus Canvas */}
        <Suspense
          fallback={
            <div className="fixed inset-0 z-0 bg-[#edf2f8] surya-arch-grid">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_45%,rgba(217,119,6,0.08),transparent_55%)]" />
            </div>
          }
        >
          <LazyCampusScrollCanvas
            storyRef={storyRef}
            activeSection={activeSection}
            hoveredAssetId={hoveredAssetId}
            focusedAssetId={focusedAssetId}
            onHoverAsset={setHoveredAssetId}
            onSelectAsset={(id) => handleSelectAsset(id)}
            weatherScenario={weatherScenario}
            shortfallActive={shortfallActive}
            activeCandidateIndex={activeCandidateIndex}
            activeHazard={activeHazard}
            orbitEnabled={orbitEnabled}
            isMobile={isMobile}
          />
        </Suspense>

        {/* Atmospheric Section Scrims are scoped cleanly per chapter band to separate 3D geometry from copy */}

        {/* Section-Aware Header & Vertical Progress Spine */}
        <LandingTopNav
          activeSection={activeSection}
          scrollProgress={scrollProgress}
          onJumpToSection={handleJumpToSection}
          onLaunchConsole={onLaunchConsole}
          onLogin={onLogin}
        />

        {/* Compact 5-Chapter 3D Narrative Overlay */}
        <main className="relative z-10 pointer-events-none">
          <StoryChaptersPart1
            activeSection={activeSection}
            hoveredAssetId={hoveredAssetId}
            focusedAssetId={focusedAssetId}
            onSelectAsset={handleSelectAsset}
            onHoverAsset={setHoveredAssetId}
            onJumpToSection={handleJumpToSection}
            onLaunchConsole={onLaunchConsole}
            onWeatherChange={setWeatherScenario}
            weatherScenario={weatherScenario}
            activeCandidateIndex={activeCandidateIndex}
            onSelectCandidate={setActiveCandidateIndex}
          />

          <StoryChaptersPart2
            shortfallActive={shortfallActive}
            onToggleShortfall={setShortfallActive}
            weatherScenario={weatherScenario}
            onWeatherChange={setWeatherScenario}
            activeHazard={activeHazard}
            onTriggerHazard={handleTriggerHazard}
            orbitEnabled={orbitEnabled}
            onToggleOrbit={setOrbitEnabled}
            onJumpToSection={handleJumpToSection}
            onLaunchConsole={onLaunchConsole}
            onLogin={onLogin}
            onSignup={onSignup}
          />
        </main>
      </div>
    </MotionConfig>
  );
};
