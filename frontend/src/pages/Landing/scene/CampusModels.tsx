import React, { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { CAMPUS_ASSETS } from '../data/suryaStoryData';
import { StorySceneState } from './storyState';

interface CampusModelsProps {
  storyRef: React.MutableRefObject<StorySceneState>;
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
  shortfallActive: boolean;
  isMobile: boolean;
}

interface AssetWrapperProps {
  id: string;
  position: [number, number, number];
  ringRadius: number;
  activeSection: number;
  hoveredId: string | null;
  focusedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  children: React.ReactNode;
}

const AssetNode: React.FC<AssetWrapperProps> = ({
  id,
  position,
  ringRadius,
  activeSection,
  hoveredId,
  focusedId,
  onHover,
  onSelect,
  children,
}) => {
  const isHovered = hoveredId === id;
  const isFocused = focusedId === id;
  const interactive = activeSection === 1 || activeSection === 3;
  const asset = useMemo(() => CAMPUS_ASSETS.find((a) => a.id === id), [id]);

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(id);
  };

  const handleOut = () => {
    if (!interactive) return;
    document.body.style.cursor = 'default';
    onHover(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    onSelect(id);
  };

  const highlightColor = asset?.flowColor ?? '#0891b2';

  return (
    <group
      position={position}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {children}

      {/* Crisp Architectural Selection Ring */}
      {(isHovered || isFocused) && (
        <group position={[0, 0.08, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[ringRadius * 0.9, ringRadius * 1.05, 48]} />
            <meshBasicMaterial
              color={highlightColor}
              transparent
              opacity={isFocused ? 0.92 : 0.72}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[ringRadius * 0.78, ringRadius * 0.88, 48]} />
            <meshBasicMaterial
              color={highlightColor}
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Compact Claymorphic 3D Tooltip ONLY while hovering in Chapter 2 */}
      {activeSection === 1 && isHovered && asset && (
        <Html position={[0, 6.4, 0]} center distanceFactor={30} zIndexRange={[5, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-2xl bg-[#f8fbff] px-3.5 py-2 text-left shadow-[0_14px_26px_-8px_rgba(15,35,68,0.22),inset_0_3px_6px_rgba(255,255,255,0.95),inset_0_-4px_8px_rgba(148,169,198,0.25)]">
            <div className="font-mono text-[10px] font-semibold text-amber-700">
              {asset.capacityLabel} {asset.tierLabel ? `· ${asset.tierLabel}` : ''}
            </div>
            <div className="font-display text-xs font-bold text-[#0b1220]">{asset.shortName}</div>
          </div>
        </Html>
      )}
    </group>
  );
};

/**
 * Daylight Architectural Ground Plane, Coordinate Grid, Road Network, and Instanced Trees
 */
const ArchitecturalCampusBase: React.FC<{ isMobile: boolean; isNight: boolean }> = ({
  isMobile,
  isNight,
}) => {
  const treePositions = useMemo(() => {
    const base: Array<[number, number, number, number]> = [
      [-17, 0, -2, 1.0],
      [-17, 0, 3, 0.85],
      [-3, 0, -10.5, 1.1],
      [1.5, 0, -10.5, 0.9],
      [14.5, 0, -6.5, 1.0],
      [15.2, 0, -1.5, 0.95],
      [6.5, 0, 9.5, 1.0],
      [10.2, 0, 10.2, 0.85],
      [-6.5, 0, 12.2, 0.9],
      [-18.2, 0, -11.0, 1.05],
      [2.5, 0, -11.2, 0.95],
      [-12.5, 0, 1.8, 0.82],
    ];
    return isMobile ? base.slice(0, 7) : base;
  }, [isMobile]);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    treePositions.forEach(([x, y, z, sc], idx) => {
      if (trunkRef.current) {
        dummy.position.set(x, y + 0.45 * sc, z);
        dummy.scale.set(0.14 * sc, 0.9 * sc, 0.14 * sc);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(idx, dummy.matrix);
      }
      if (crownRef.current) {
        dummy.position.set(x, y + 1.38 * sc, z);
        dummy.scale.set(0.72 * sc, 0.86 * sc, 0.72 * sc);
        dummy.updateMatrix();
        crownRef.current.setMatrixAt(idx, dummy.matrix);
      }
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, [treePositions]);

  return (
    <group>
      {/* Outer Architectural Plinth */}
      <mesh position={[0, -0.34, 0]} receiveShadow>
        <cylinderGeometry args={[28.6, 29.4, 0.68, 64]} />
        <meshStandardMaterial
          color={isNight ? '#0f172a' : '#dce4ef'}
          roughness={0.85}
          metalness={0.05}
        />
      </mesh>

      {/* Main Campus Terrace Slab */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <cylinderGeometry args={[26.2, 26.2, 0.06, 64]} />
        <meshStandardMaterial
          color={isNight ? '#16233b' : '#edf2f7'}
          roughness={0.88}
          metalness={0.04}
        />
      </mesh>

      {/* Subtle Coordinate Grid */}
      <gridHelper
        args={[52, 34, isNight ? '#334155' : '#cbd5e1', isNight ? '#1e293b' : '#e2e8f0']}
        position={[0, 0.015, 0]}
      />

      {/* Outer Precision Survey Ring */}
      <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[26.6, 26.82, 72]} />
        <meshBasicMaterial
          color={isNight ? '#38bdf8' : '#0891b2'}
          transparent
          opacity={isNight ? 0.35 : 0.28}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Campus Avenue Roads */}
      <mesh position={[0, 0.02, 2.2]} receiveShadow>
        <boxGeometry args={[35, 0.04, 2.15]} />
        <meshStandardMaterial color={isNight ? '#1e293b' : '#cbd5e1'} roughness={0.86} />
      </mesh>
      <mesh position={[0.2, 0.02, 0]} receiveShadow>
        <boxGeometry args={[2.05, 0.04, 27]} />
        <meshStandardMaterial color={isNight ? '#1e293b' : '#cbd5e1'} roughness={0.86} />
      </mesh>
      <mesh position={[0.2, 0.032, 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.85, 2.32, 36]} />
        <meshBasicMaterial color="#0891b2" transparent opacity={0.42} side={THREE.DoubleSide} />
      </mesh>

      {/* Stylized Instanced Campus Trees */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treePositions.length]} castShadow>
        <cylinderGeometry args={[1, 1.3, 1, 7]} />
        <meshStandardMaterial color={isNight ? '#5c4033' : '#7c5c43'} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, treePositions.length]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color={isNight ? '#14533b' : '#15803d'} roughness={0.84} />
      </instancedMesh>
    </group>
  );
};

/**
 * Engineering Block (Essential Tier 2) + Rooftop Solar Array 1 (180 kW)
 */
const EngineeringAndSolarOne: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
  shortfallActive: boolean;
}> = ({
  storyRef,
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
  shortfallActive,
}) => {
  const solarMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const hvacMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const twinWireRef = useRef<THREE.MeshBasicMaterial>(null);

  const panelRows = useMemo(() => {
    const pts: Array<[number, number]> = [];
    for (let x = -3.0; x <= 3.0; x += 1.5) {
      for (let z = -1.35; z <= 1.35; z += 1.35) {
        pts.push([x, z]);
      }
    }
    return pts;
  }, []);

  useFrame(() => {
    const state = storyRef.current;
    const progress = state.scrollProgress;
    const awake = THREE.MathUtils.smoothstep(progress, 0.02, 0.14);
    const weatherMul =
      state.weatherScenario === 'night'
        ? 0.04
        : state.weatherScenario === 'storm'
        ? 0.18
        : state.weatherScenario === 'monsoon'
        ? 0.35
        : 1.0;

    if (solarMatRef.current) {
      solarMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        solarMatRef.current.emissiveIntensity,
        0.08 + awake * 0.55 * weatherMul,
        0.08,
      );
    }

    if (hvacMatRef.current) {
      const throttled = state.shortfallActive || shortfallActive;
      hvacMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        hvacMatRef.current.emissiveIntensity,
        throttled ? 0.15 : 0.48,
        0.08,
      );
    }

    if (twinWireRef.current) {
      const twinOn = state.activeSection === 2 ? 0.36 : 0.0;
      twinWireRef.current.opacity = THREE.MathUtils.lerp(twinWireRef.current.opacity, twinOn, 0.08);
    }
  });

  return (
    <group position={[-7.5, 0, -3.5]}>
      {/* Engineering Block (Essential Tier 2) */}
      <AssetNode
        id="eng-block"
        position={[0, 0, 0]}
        ringRadius={5.8}
        activeSection={activeSection}
        hoveredId={hoveredAssetId}
        focusedId={focusedAssetId}
        onHover={onHoverAsset}
        onSelect={onSelectAsset}
      >
        {/* Main Architectural Wing */}
        <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 3.7, 4.4]} />
          <meshStandardMaterial color="#f8fbff" roughness={0.74} metalness={0.03} />
        </mesh>
        {/* L-wing */}
        <mesh position={[2.8, 1.5, 2.8]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 3.0, 2.4]} />
          <meshStandardMaterial color="#edf3fa" roughness={0.74} metalness={0.03} />
        </mesh>
        {/* Architectural Glazing Bands */}
        {[0.95, 2.05, 3.05].map((y) => (
          <mesh key={y} position={[0, y, 2.22]}>
            <boxGeometry args={[7.6, 0.42, 0.06]} />
            <meshStandardMaterial
              color="#0284c7"
              emissive="#0ea5e9"
              emissiveIntensity={0.28}
              metalness={0.65}
              roughness={0.2}
            />
          </mesh>
        ))}
        {/* Roof Parapet */}
        <mesh position={[0, 3.78, 0]} castShadow>
          <boxGeometry args={[8.7, 0.22, 4.7]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.18} />
        </mesh>
        {/* Rooftop HVAC Units (Essential Tier 2 indicator) */}
        <mesh position={[2.8, 3.25, 2.8]} castShadow>
          <boxGeometry args={[1.6, 0.55, 1.2]} />
          <meshStandardMaterial
            ref={hvacMatRef}
            color="#0284c7"
            emissive="#0891b2"
            emissiveIntensity={0.45}
            roughness={0.35}
          />
        </mesh>
        {/* Digital Twin Hologram Wireframe Shell */}
        <mesh position={[0, 1.9, 0]}>
          <boxGeometry args={[8.65, 3.9, 4.65]} />
          <meshBasicMaterial
            ref={twinWireRef}
            color="#0891b2"
            wireframe
            transparent
            opacity={0}
          />
        </mesh>
      </AssetNode>

      {/* Solar Array 1 (180 kW) mounted on Engineering Rooftop */}
      <AssetNode
        id="solar-1"
        position={[-0.2, 3.92, -0.15]}
        ringRadius={4.3}
        activeSection={activeSection}
        hoveredId={hoveredAssetId}
        focusedId={focusedAssetId}
        onHover={onHoverAsset}
        onSelect={onSelectAsset}
      >
        {panelRows.map(([px, pz], idx) => (
          <mesh key={idx} position={[px, 0.22, pz]} rotation={[-0.26, 0, 0]} castShadow>
            <boxGeometry args={[1.22, 0.07, 0.92]} />
            <meshStandardMaterial
              ref={idx === 0 ? solarMatRef : undefined}
              color="#1e3a8a"
              emissive="#d97706"
              emissiveIntensity={0.32}
              metalness={0.75}
              roughness={0.22}
            />
          </mesh>
        ))}
      </AssetNode>
    </group>
  );
};

/**
 * Solar Array 2 (120 kW) — South Bifacial Canopy Array
 */
const SolarCanopyArrayTwo: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
}> = ({
  storyRef,
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
}) => {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    if (!matRef.current) return;
    const s = storyRef.current;
    const awake = THREE.MathUtils.smoothstep(s.scrollProgress, 0.03, 0.16);
    const weatherMul =
      s.weatherScenario === 'night'
        ? 0.04
        : s.weatherScenario === 'storm'
        ? 0.18
        : s.weatherScenario === 'monsoon'
        ? 0.36
        : 1.0;
    matRef.current.emissiveIntensity = THREE.MathUtils.lerp(
      matRef.current.emissiveIntensity,
      0.06 + awake * 0.48 * weatherMul,
      0.08,
    );
  });

  return (
    <AssetNode
      id="solar-2"
      position={[-11.5, 0, 7.5]}
      ringRadius={3.9}
      activeSection={activeSection}
      hoveredId={hoveredAssetId}
      focusedId={focusedAssetId}
      onHover={onHoverAsset}
      onSelect={onSelectAsset}
    >
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[6.4, 0.12, 4.4]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
      </mesh>
      {[-2.2, 0, 2.2].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.09, 0.11, 1.44, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.65} roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.45, 0]} rotation={[-0.28, 0, 0]} castShadow>
            <boxGeometry args={[1.95, 0.09, 3.6]} />
            <meshStandardMaterial
              ref={px === 0 ? matRef : undefined}
              color="#1e40af"
              emissive="#f59e0b"
              emissiveIntensity={0.3}
              metalness={0.78}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}
    </AssetNode>
  );
};

/**
 * Bow-Bladed Darrieus Vertical-Axis Wind Turbine (120 kW)
 */
const WindTurbineArray: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
}> = ({
  storyRef,
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
}) => {
  const rotorRef = useRef<THREE.Group>(null);
  const accentRotorRef = useRef<THREE.Group>(null);

  const bladeCurves = useMemo(
    () =>
      [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((phase) => {
        const dir = new THREE.Vector3(Math.cos(phase), 0, Math.sin(phase));
        return new THREE.CatmullRomCurve3(
          [
            dir.clone().multiplyScalar(0.32).setY(0.35),
            dir.clone().multiplyScalar(1.9).setY(1.8),
            dir.clone().multiplyScalar(2.45).setY(3.8),
            dir.clone().multiplyScalar(1.9).setY(5.8),
            dir.clone().multiplyScalar(0.32).setY(7.2),
          ],
          false,
          'centripetal',
        );
      }),
    [],
  );

  useFrame((_, delta) => {
    const s = storyRef.current;
    if (s.reducedMotion) return;
    const awake = THREE.MathUtils.smoothstep(s.scrollProgress, 0.015, 0.12);
    const weatherSpeed =
      s.weatherScenario === 'storm'
        ? 4.6
        : s.weatherScenario === 'monsoon'
        ? 3.1
        : s.weatherScenario === 'winter'
        ? 1.4
        : 2.1;
    const forecastBoost = s.activeSection === 4 ? 1.55 : 1.0;
    const overspeedHazard = s.activeHazard === 'windOverspeed' ? 3.4 : 1.0;
    const speed = (0.35 + awake * weatherSpeed * forecastBoost) * overspeedHazard;

    if (rotorRef.current) {
      rotorRef.current.rotation.y += delta * speed;
    }
    if (accentRotorRef.current) {
      accentRotorRef.current.rotation.y -= delta * speed * 1.15;
    }
  });

  const renderDarrieusUnit = (
    ref: React.RefObject<THREE.Group>,
    pos: [number, number, number],
    scale: number,
  ) => (
    <group position={pos} scale={scale}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.95, 1.15, 0.5, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.25} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.28, 2.2, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.25} />
      </mesh>
      <group ref={ref} position={[0, 2.1, 0]}>
        <mesh position={[0, 3.8, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 7.6, 12]} />
          <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.25} />
        </mesh>
        {[0.3, 7.25].map((y) => (
          <mesh key={y} position={[0, y, 0]} castShadow>
            <cylinderGeometry args={[0.48, 0.48, 0.22, 16]} />
            <meshStandardMaterial
              color="#0891b2"
              emissive="#06b6d4"
              emissiveIntensity={0.35}
              metalness={0.6}
              roughness={0.25}
            />
          </mesh>
        ))}
        {bladeCurves.map((curve, idx) => (
          <mesh key={idx} castShadow>
            <tubeGeometry args={[curve, 32, 0.17, 6, false]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#0891b2"
              emissiveIntensity={0.12}
              metalness={0.35}
              roughness={0.24}
            />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 9.75, 0]}>
        <sphereGeometry args={[0.2, 10, 10]} />
        <meshStandardMaterial color="#d97706" emissive="#f59e0b" emissiveIntensity={1.25} />
      </mesh>
    </group>
  );

  return (
    <AssetNode
      id="wind-1"
      position={[-14.5, 0, -7.5]}
      ringRadius={4.2}
      activeSection={activeSection}
      hoveredId={hoveredAssetId}
      focusedId={focusedAssetId}
      onHover={onHoverAsset}
      onSelect={onSelectAsset}
    >
      {renderDarrieusUnit(rotorRef, [0, 0, 0], 1.0)}
      {renderDarrieusUnit(accentRotorRef, [3.8, 0, -2.2], 0.72)}
    </AssetNode>
  );
};

/**
 * Administration Block (Critical Tier 1) with Reliability Shield Dome
 */
const AdministrationBlock: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
  shortfallActive: boolean;
}> = ({
  storyRef,
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
  shortfallActive,
}) => {
  const shieldRef = useRef<THREE.Mesh>(null);
  const shieldWireRef = useRef<THREE.Mesh>(null);
  const twinWireRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const s = storyRef.current;
    const isShortfall = s.shortfallActive || shortfallActive;
    const shieldNeeded = s.activeSection === 3 || isShortfall || s.activeSection === 4;
    const targetOpacity =
      isShortfall
        ? 0.25 + Math.sin(clock.elapsedTime * 3) * 0.05
        : s.activeSection === 3
        ? 0.16
        : 0.0;

    if (shieldRef.current) {
      const mat = shieldRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, 0.1);
      shieldRef.current.visible = mat.opacity > 0.01 || shieldNeeded;
    }
    if (shieldWireRef.current) {
      const mat = shieldWireRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity * 1.9, 0.1);
      shieldWireRef.current.rotation.y += 0.004;
      shieldWireRef.current.visible = mat.opacity > 0.01 || shieldNeeded;
    }
    if (twinWireRef.current) {
      const twinOn = s.activeSection === 2 ? 0.36 : 0.0;
      twinWireRef.current.opacity = THREE.MathUtils.lerp(twinWireRef.current.opacity, twinOn, 0.08);
    }
  });

  return (
    <AssetNode
      id="admin-block"
      position={[6.8, 0, -3.8]}
      ringRadius={5.2}
      activeSection={activeSection}
      hoveredId={hoveredAssetId}
      focusedId={focusedAssetId}
      onHover={onHoverAsset}
      onSelect={onSelectAsset}
    >
      {/* Stepped Podium */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.2, 0.7, 5.4]} />
        <meshStandardMaterial color="#dce4f1" roughness={0.75} metalness={0.02} />
      </mesh>
      {/* Central Tiered Tower */}
      <mesh position={[0, 2.7, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[5.8, 4.1, 4.0]} />
        <meshStandardMaterial color="#f8fbff" roughness={0.72} metalness={0.03} />
      </mesh>
      {/* Upper Crown */}
      <mesh position={[0, 5.15, -0.2]} castShadow>
        <boxGeometry args={[3.6, 0.9, 2.6]} />
        <meshStandardMaterial color="#d4dfed" roughness={0.7} metalness={0.04} />
      </mesh>
      {/* Glazed Atrium Curtain Wall */}
      <mesh position={[0, 2.75, 1.85]}>
        <boxGeometry args={[3.2, 3.8, 0.12]} />
        <meshStandardMaterial
          color="#059669"
          emissive="#10b981"
          emissiveIntensity={0.32}
          metalness={0.65}
          roughness={0.18}
        />
      </mesh>
      {/* Horizontal Louvres */}
      {[1.5, 2.6, 3.7].map((y) => (
        <mesh key={y} position={[0, y, 1.93]}>
          <boxGeometry args={[5.4, 0.14, 0.14]} />
          <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.22} />
        </mesh>
      ))}
      {/* Digital Twin Wireframe */}
      <mesh position={[0, 2.9, -0.1]}>
        <boxGeometry args={[6.1, 4.9, 4.4]} />
        <meshBasicMaterial ref={twinWireRef} color="#059669" wireframe transparent opacity={0} />
      </mesh>
      {/* Critical Load Protection Shield Dome */}
      <mesh ref={shieldRef} position={[0, 2.2, 0]} visible={false}>
        <sphereGeometry args={[4.75, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <meshBasicMaterial
          color="#10b981"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={shieldWireRef} position={[0, 2.2, 0]} visible={false}>
        <icosahedronGeometry args={[4.82, 1]} />
        <meshBasicMaterial
          color="#059669"
          wireframe
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </AssetNode>
  );
};

/**
 * Hostel Block (Non-Critical Tier 3)
 */
const HostelBlock: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
}> = ({
  storyRef,
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
}) => {
  const windowMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const twinWireRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    const s = storyRef.current;
    const isShortfall = s.shortfallActive;
    if (windowMatRef.current) {
      windowMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        windowMatRef.current.emissiveIntensity,
        isShortfall ? 0.06 : s.weatherScenario === 'night' ? 0.9 : 0.35,
        0.08,
      );
    }
    if (twinWireRef.current) {
      twinWireRef.current.opacity = THREE.MathUtils.lerp(
        twinWireRef.current.opacity,
        s.activeSection === 2 ? 0.36 : 0,
        0.08,
      );
    }
  });

  return (
    <AssetNode
      id="hostel-block"
      position={[12.0, 0, 5.2]}
      ringRadius={4.8}
      activeSection={activeSection}
      hoveredId={hoveredAssetId}
      focusedId={focusedAssetId}
      onHover={onHoverAsset}
      onSelect={onSelectAsset}
    >
      {/* 6-storey residential mass */}
      <mesh position={[0, 2.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 5.6, 3.2]} />
        <meshStandardMaterial color="#f8fbff" roughness={0.74} metalness={0.02} />
      </mesh>
      {/* Vertical Architectural Core */}
      <mesh position={[-1.9, 3.0, 1.65]} castShadow>
        <boxGeometry args={[1.1, 6.0, 0.4]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
      </mesh>
      {/* Window Strips */}
      {[1.0, 1.9, 2.8, 3.7, 4.6].map((y) => (
        <mesh key={y} position={[0.45, y, 1.63]}>
          <boxGeometry args={[4.6, 0.36, 0.06]} />
          <meshStandardMaterial
            ref={y === 1.0 ? windowMatRef : undefined}
            color="#f59e0b"
            emissive="#d97706"
            emissiveIntensity={0.32}
            roughness={0.3}
          />
        </mesh>
      ))}
      {/* Rooftop Water Heating Collectors */}
      {[-1.5, 0.4, 2.0].map((x) => (
        <mesh key={x} position={[x, 5.75, 0]} rotation={[-0.22, 0, 0]}>
          <boxGeometry args={[1.2, 0.12, 1.6]} />
          <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 2.9, 0]}>
        <boxGeometry args={[6.65, 5.85, 3.45]} />
        <meshBasicMaterial ref={twinWireRef} color="#0891b2" wireframe transparent opacity={0} />
      </mesh>
    </AssetNode>
  );
};

/**
 * Battery Units 1 & 2 (125 kW each = 250 kW combined) with live animated SoC bars & Reserve Floor indicator
 */
const BatteryUnitsCompound: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
}> = ({
  storyRef,
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
}) => {
  const socBar1Ref = useRef<THREE.Mesh>(null);
  const socBar2Ref = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const s = storyRef.current;
    let targetSoc = 0.74;
    if (s.activeSection === 0) targetSoc = 0.45 + s.sectionProgress * 0.3;
    else if (s.shortfallActive) targetSoc = 0.22;
    else if (s.activeSection === 4) targetSoc = 0.86;

    const applyBar = (mesh: THREE.Mesh | null) => {
      if (!mesh) return;
      mesh.scale.y = THREE.MathUtils.lerp(mesh.scale.y, targetSoc, 0.07);
      mesh.position.y = 0.45 + mesh.scale.y * 0.75;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const colorHex = targetSoc <= 0.26 ? '#d97706' : '#2563eb';
      mat.color.set(colorHex);
      mat.emissive.set(colorHex);
    };

    applyBar(socBar1Ref.current);
    applyBar(socBar2Ref.current);
  });

  const renderBessUnit = (
    id: string,
    pos: [number, number, number],
    barRef: React.RefObject<THREE.Mesh>,
  ) => (
    <AssetNode
      id={id}
      position={pos}
      ringRadius={2.9}
      activeSection={activeSection}
      hoveredId={hoveredAssetId}
      focusedId={focusedAssetId}
      onHover={onHoverAsset}
      onSelect={onSelectAsset}
    >
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[3.9, 0.12, 2.7]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 1.85, 2.1]} />
        <meshStandardMaterial color="#ffffff" metalness={0.22} roughness={0.35} />
      </mesh>
      {[-0.9, 0, 0.9].map((vx) => (
        <mesh key={vx} position={[vx, 2.02, 0]}>
          <boxGeometry args={[0.55, 0.14, 1.3]} />
          <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 1.07]}>
        <boxGeometry args={[0.52, 1.55, 0.04]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} />
      </mesh>
      <mesh ref={barRef} position={[0, 0.9, 1.1]} scale={[1, 0.74, 1]}>
        <boxGeometry args={[0.38, 1.45, 0.04]} />
        <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.85} />
      </mesh>
      <mesh position={[0, 0.72, 1.13]}>
        <boxGeometry args={[0.62, 0.04, 0.04]} />
        <meshBasicMaterial color="#d97706" />
      </mesh>
      {activeSection === 2 && (
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[3.65, 2.08, 2.32]} />
          <meshBasicMaterial color="#2563eb" wireframe transparent opacity={0.4} />
        </mesh>
      )}
    </AssetNode>
  );

  return (
    <group>
      {renderBessUnit('battery-1', [-2.2, 0, 10.5], socBar1Ref)}
      {renderBessUnit('battery-2', [2.6, 0, 10.5], socBar2Ref)}
    </group>
  );
};

/**
 * MPPKVVCL 11kV Grid Interconnection Substation & Transmission Pylon
 */
const GridSubstationFeeder: React.FC<{
  activeSection: number;
  hoveredAssetId: string | null;
  focusedAssetId: string | null;
  onHoverAsset: (id: string | null) => void;
  onSelectAsset: (id: string) => void;
  isNight: boolean;
}> = ({
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
  isNight,
}) => {
  const pylonColor = isNight ? '#cbd5e1' : '#334155';
  const conductorColor = isNight ? '#94a3b8' : '#475569';

  return (
    <AssetNode
      id="grid-feeder"
      position={[-14.0, 0, 11.2]}
      ringRadius={4.0}
      activeSection={activeSection}
      hoveredId={hoveredAssetId}
      focusedId={focusedAssetId}
      onHover={onHoverAsset}
      onSelect={onSelectAsset}
    >
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[5.8, 0.16, 4.6]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
      </mesh>
      {[-1.3, 1.1].map((tx) => (
        <group key={tx} position={[tx, 0, -0.5]}>
          <mesh position={[0, 0.95, 0]} castShadow>
            <boxGeometry args={[1.5, 1.6, 1.3]} />
            <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} />
          </mesh>
          {[-0.4, 0, 0.4].map((bx) => (
            <mesh key={bx} position={[bx, 2.0, 0]}>
              <cylinderGeometry args={[0.07, 0.1, 0.55, 8]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      {[-2.1, 2.1].map((gx) => (
        <mesh key={gx} position={[gx, 1.8, 1.4]} castShadow>
          <boxGeometry args={[0.18, 3.5, 0.18]} />
          <meshStandardMaterial color="#64748b" metalness={0.65} />
        </mesh>
      ))}
      <mesh position={[0, 3.4, 1.4]}>
        <boxGeometry args={[4.6, 0.18, 0.18]} />
        <meshStandardMaterial color="#64748b" metalness={0.65} />
      </mesh>
      <group position={[-4.2, 0, 2.8]}>
        <Line
          points={[
            [-1.3, 0, 0],
            [-0.45, 5.2, 0],
            [0, 8.2, 0],
            [0.45, 5.2, 0],
            [1.3, 0, 0],
          ]}
          color={pylonColor}
          lineWidth={1.6}
        />
        <Line points={[[-1.6, 5.8, 0], [1.6, 5.8, 0]]} color={pylonColor} lineWidth={1.3} />
        <Line points={[[-1.2, 7.1, 0], [1.2, 7.1, 0]]} color={pylonColor} lineWidth={1.3} />
        <Line points={[[1.6, 5.8, 0], [4.2, 3.4, -1.4]]} color={conductorColor} lineWidth={0.95} />
        <Line points={[[-1.6, 5.8, 0], [2.1, 3.4, -1.4]]} color={conductorColor} lineWidth={0.95} />
      </group>
    </AssetNode>
  );
};

export const CampusModels: React.FC<CampusModelsProps> = ({
  storyRef,
  activeSection,
  hoveredAssetId,
  focusedAssetId,
  onHoverAsset,
  onSelectAsset,
  shortfallActive,
  isMobile,
}) => {
  const isNight = storyRef.current.weatherScenario === 'night';

  return (
    <group>
      <ArchitecturalCampusBase isMobile={isMobile} isNight={isNight} />

      <EngineeringAndSolarOne
        storyRef={storyRef}
        activeSection={activeSection}
        hoveredAssetId={hoveredAssetId}
        focusedAssetId={focusedAssetId}
        onHoverAsset={onHoverAsset}
        onSelectAsset={onSelectAsset}
        shortfallActive={shortfallActive}
      />

      <SolarCanopyArrayTwo
        storyRef={storyRef}
        activeSection={activeSection}
        hoveredAssetId={hoveredAssetId}
        focusedAssetId={focusedAssetId}
        onHoverAsset={onHoverAsset}
        onSelectAsset={onSelectAsset}
      />

      <WindTurbineArray
        storyRef={storyRef}
        activeSection={activeSection}
        hoveredAssetId={hoveredAssetId}
        focusedAssetId={focusedAssetId}
        onHoverAsset={onHoverAsset}
        onSelectAsset={onSelectAsset}
      />

      <AdministrationBlock
        storyRef={storyRef}
        activeSection={activeSection}
        hoveredAssetId={hoveredAssetId}
        focusedAssetId={focusedAssetId}
        onHoverAsset={onHoverAsset}
        onSelectAsset={onSelectAsset}
        shortfallActive={shortfallActive}
      />

      <HostelBlock
        storyRef={storyRef}
        activeSection={activeSection}
        hoveredAssetId={hoveredAssetId}
        focusedAssetId={focusedAssetId}
        onHoverAsset={onHoverAsset}
        onSelectAsset={onSelectAsset}
      />

      <BatteryUnitsCompound
        storyRef={storyRef}
        activeSection={activeSection}
        hoveredAssetId={hoveredAssetId}
        focusedAssetId={focusedAssetId}
        onHoverAsset={onHoverAsset}
        onSelectAsset={onSelectAsset}
      />

      <GridSubstationFeeder
        activeSection={activeSection}
        hoveredAssetId={hoveredAssetId}
        focusedAssetId={focusedAssetId}
        onHoverAsset={onHoverAsset}
        onSelectAsset={onSelectAsset}
        isNight={isNight}
      />
    </group>
  );
};
