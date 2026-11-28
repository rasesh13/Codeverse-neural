import React, { Component, ReactNode, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { CAMPUS_ASSETS, STORY_SECTIONS } from '../data/suryaStoryData';
import { CampusModels } from './CampusModels';
import {
  AtmosphereAndWeatherFX,
  DecisionBrainCore3D,
  EnergyFlowNetwork,
  HazardDrillFX,
} from './EnergyFlowsAndFX';
import { HazardScenarioId, StorySceneState, WeatherScenarioId } from './storyState';

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Fallback rendered cleanly if WebGL context cannot initialize
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface CameraChoreographyProps {
  storyRef: React.MutableRefObject<StorySceneState>;
  isMobile: boolean;
  orbitEnabled: boolean;
  focusedAssetId: string | null;
}

const CameraChoreography: React.FC<CameraChoreographyProps> = ({
  storyRef,
  isMobile,
  orbitEnabled,
  focusedAssetId,
}) => {
  const { camera } = useThree();
  const posCurve = useMemo(() => {
    const pts = STORY_SECTIONS.map((sec) => {
      const c = isMobile ? sec.cameraMobile : sec.cameraDesktop;
      return new THREE.Vector3(...c.pos);
    });
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
  }, [isMobile]);

  const targetCurve = useMemo(() => {
    const pts = STORY_SECTIONS.map((sec) => {
      const c = isMobile ? sec.cameraMobile : sec.cameraDesktop;
      return new THREE.Vector3(...c.target);
    });
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
  }, [isMobile]);

  const currentLook = useRef(new THREE.Vector3(-10, 2.2, 2));
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const first = isMobile ? STORY_SECTIONS[0].cameraMobile : STORY_SECTIONS[0].cameraDesktop;
    camera.position.set(...first.pos);
    currentLook.current.set(...first.target);
    camera.lookAt(currentLook.current);
  }, [camera, isMobile]);

  useFrame((_, delta) => {
    if (orbitEnabled) return;

    const s = storyRef.current;
    const t = THREE.MathUtils.clamp(s.scrollProgress, 0, 1);

    if (focusedAssetId && s.activeSection === 1) {
      const asset = CAMPUS_ASSETS.find((a) => a.id === focusedAssetId);
      if (asset) {
        desiredTarget.set(...asset.position);
        desiredPos.set(
          asset.position[0] + asset.cameraOffset[0],
          asset.position[1] + asset.cameraOffset[1],
          asset.position[2] + asset.cameraOffset[2],
        );
      } else {
        posCurve.getPointAt(t, desiredPos);
        targetCurve.getPointAt(t, desiredTarget);
      }
    } else {
      posCurve.getPointAt(t, desiredPos);
      targetCurve.getPointAt(t, desiredTarget);
    }

    const damping = s.reducedMotion ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 4.8);
    camera.position.lerp(desiredPos, damping);
    currentLook.current.lerp(desiredTarget, damping);
    camera.lookAt(currentLook.current);
  });

  return null;
};

export interface CampusScrollCanvasProps {
  storyRef: React.MutableRefObject<StorySceneState>;
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
  weatherScenario: WeatherScenarioId;
  shortfallActive: boolean;
  activeCandidateIndex: number;
  activeHazard: HazardScenarioId | null;
  orbitEnabled: boolean;
  isMobile: boolean;
}

const CampusScrollCanvas: React.FC<CampusScrollCanvasProps> = ({
  storyRef,
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
  weatherScenario,
  shortfallActive,
  activeCandidateIndex,
  activeHazard,
  orbitEnabled,
  isMobile,
}) => {
  const bgHex =
    weatherScenario === 'night'
      ? '#0b1220'
      : weatherScenario === 'storm'
        ? '#cbd5e1'
        : weatherScenario === 'monsoon'
          ? '#dbe3ee'
          : weatherScenario === 'winter'
            ? '#e6eef7'
            : '#edf2f8';

  const fallback = (
    <div className="fixed inset-0 z-0 bg-[#edf2f8] surya-arch-grid">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_45%,rgba(217,119,6,0.08),transparent_55%)]" />
    </div>
  );

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <div
        className={`fixed inset-0 z-0 ${activeSection === 1 || (activeSection === 3 && orbitEnabled)
          ? 'pointer-events-auto'
          : 'pointer-events-none'
          }`}
      >
        <Canvas
          shadows={!isMobile}
          dpr={isMobile ? [1, 1.35] : [1, 1.85]}
          camera={{ position: [34, 27, 46], fov: isMobile ? 50 : 42, near: 0.2, far: 220 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={[bgHex]} />
          <fog attach="fog" args={[bgHex, 42, 128]} />

          <CameraChoreography
            storyRef={storyRef}
            isMobile={isMobile}
            orbitEnabled={orbitEnabled && activeSection === 3}
            focusedAssetId={focusedAssetId}
          />

          {orbitEnabled && activeSection === 3 && (
            <OrbitControls
              enableDamping
              dampingFactor={0.08}
              minDistance={12}
              maxDistance={68}
              maxPolarAngle={Math.PI / 2.08}
              target={[0, 2.5, 0]}
            />
          )}

          <AtmosphereAndWeatherFX
            storyRef={storyRef}
            weatherScenario={weatherScenario}
            isMobile={isMobile}
          />

          <CampusModels
            storyRef={storyRef}
            activeSection={activeSection}
            hoveredAssetId={hoveredAssetId}
            focusedAssetId={focusedAssetId}
            onHoverAsset={onHoverAsset}
            onSelectAsset={onSelectAsset}
            shortfallActive={shortfallActive}
            isMobile={isMobile}
          />

          <EnergyFlowNetwork storyRef={storyRef} isMobile={isMobile} />

          <DecisionBrainCore3D
            storyRef={storyRef}
            activeCandidateIndex={activeCandidateIndex}
            activeSection={activeSection}
          />

          <HazardDrillFX activeHazard={activeHazard} />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
};

export default CampusScrollCanvas;
