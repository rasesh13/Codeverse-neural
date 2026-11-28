import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { CANDIDATE_STRATEGIES } from '../data/suryaStoryData';
import { HazardScenarioId, StorySceneState, WeatherScenarioId } from './storyState';

interface FlowStreamProps {
  points: [number, number, number][];
  color: string;
  orbCount: number;
  baseSpeed: number;
  kind: 'solar' | 'wind' | 'battery' | 'grid' | 'load-admin' | 'load-eng' | 'load-hostel';
  storyRef: React.MutableRefObject<StorySceneState>;
}

const FlowStream: React.FC<FlowStreamProps> = ({
  points,
  color,
  orbCount,
  baseSpeed,
  kind,
  storyRef,
}) => {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        points.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.25,
      ),
    [points],
  );
  const linePoints = useMemo(() => curve.getPoints(36), [curve]);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const phaseRef = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const posVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const s = storyRef.current;
    const awake = THREE.MathUtils.smoothstep(s.scrollProgress, 0.015, 0.1);

    let speedMult = 1.0;
    let scaleMult = awake;

    if (s.activeSection === 2 && kind === 'wind') {
      speedMult = 1.5;
      scaleMult *= 1.2;
    }

    if (s.shortfallActive) {
      if (kind === 'load-hostel') scaleMult = 0.0;
      else if (kind === 'load-eng') scaleMult *= 0.45;
      else if (kind === 'load-admin') scaleMult *= 1.25;
    }

    if (s.weatherScenario === 'night' && kind === 'solar') scaleMult = 0.0;
    if (s.weatherScenario === 'storm' && kind === 'solar') scaleMult *= 0.25;
    if (s.activeHazard === 'solarDcFire' && kind === 'solar') scaleMult = 0.0;
    if (s.activeHazard === 'windOverspeed' && kind === 'wind') scaleMult = 0.0;
    if (s.activeHazard === 'batteryThermal' && kind === 'battery') scaleMult = 0.0;
    if (
      (s.activeHazard === 'overload' ||
        s.activeHazard === 'transformerFire' ||
        s.activeHazard === 'lightningStrike') &&
      kind === 'grid'
    ) {
      scaleMult = 0.0;
    }

    const dt = s.reducedMotion ? 0 : Math.min(delta, 0.05);
    phaseRef.current = (phaseRef.current + dt * baseSpeed * speedMult) % 1;

    for (let i = 0; i < orbCount; i += 1) {
      const t = (phaseRef.current + i / orbCount) % 1;
      curve.getPointAt(t, posVec);
      dummy.position.copy(posVec);
      const pulse = 0.85 + 0.25 * Math.sin((t + i) * Math.PI * 2);
      const finalScale = scaleMult * pulse;
      dummy.scale.setScalar(Math.max(0.001, finalScale));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <Line points={linePoints} color={color} lineWidth={1.85} transparent opacity={0.55} />
      <instancedMesh ref={meshRef} args={[undefined, undefined, orbCount]}>
        <sphereGeometry args={[0.19, 10, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </instancedMesh>
    </group>
  );
};

export const EnergyFlowNetwork: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  isMobile: boolean;
}> = ({ storyRef, isMobile }) => {
  const count = isMobile ? 3 : 5;
  const hub: [number, number, number] = [0.2, 0.6, 2.2];

  return (
    <group>
      {/* Solar Array 1 -> Hub (Deep Amber) */}
      <FlowStream
        points={[[-7.5, 4.1, -3.5], [-5.5, 1.4, -0.5], hub]}
        color="#d97706"
        orbCount={count}
        baseSpeed={0.28}
        kind="solar"
        storyRef={storyRef}
      />
      {/* Solar Array 2 -> Hub (Solar Gold) */}
      <FlowStream
        points={[[-11.5, 1.5, 7.5], [-6.5, 0.8, 5.2], hub]}
        color="#f59e0b"
        orbCount={count}
        baseSpeed={0.25}
        kind="solar"
        storyRef={storyRef}
      />
      {/* Wind Turbine -> Hub (Cyan Teal) */}
      <FlowStream
        points={[[-14.5, 2.2, -7.5], [-10.0, 1.1, -2.5], hub]}
        color="#0891b2"
        orbCount={count}
        baseSpeed={0.32}
        kind="wind"
        storyRef={storyRef}
      />
      {/* Hub <-> Battery Unit 1 & 2 (Cobalt Blue) */}
      <FlowStream
        points={[hub, [-1.0, 0.7, 6.2], [-2.2, 1.0, 10.5]]}
        color="#2563eb"
        orbCount={count}
        baseSpeed={0.26}
        kind="battery"
        storyRef={storyRef}
      />
      <FlowStream
        points={[hub, [1.5, 0.7, 6.4], [2.6, 1.0, 10.5]]}
        color="#3b82f6"
        orbCount={count}
        baseSpeed={0.26}
        kind="battery"
        storyRef={storyRef}
      />
      {/* MPPKVVCL Grid Feeder <-> Hub (Slate Steel for Light Backdrop Contrast) */}
      <FlowStream
        points={[[-14.0, 1.6, 11.2], [-7.8, 0.9, 7.6], hub]}
        color="#475569"
        orbCount={count}
        baseSpeed={0.22}
        kind="grid"
        storyRef={storyRef}
      />
      {/* Protected & Balanced Flows to Buildings (Emerald Green) */}
      <FlowStream
        points={[hub, [3.5, 0.9, -0.8], [6.8, 1.5, -3.8]]}
        color="#059669"
        orbCount={count}
        baseSpeed={0.34}
        kind="load-admin"
        storyRef={storyRef}
      />
      <FlowStream
        points={[hub, [-3.6, 0.9, -1.2], [-7.5, 1.4, -3.5]]}
        color="#10b981"
        orbCount={count}
        baseSpeed={0.29}
        kind="load-eng"
        storyRef={storyRef}
      />
      <FlowStream
        points={[hub, [6.2, 0.9, 3.8], [12.0, 1.6, 5.2]]}
        color="#0d9488"
        orbCount={count}
        baseSpeed={0.27}
        kind="load-hostel"
        storyRef={storyRef}
      />
    </group>
  );
};

/**
 * Section 06 Computational Optimization Brain (Light-Theme Architectural Sculpture + 5 Strategy Nodes)
 */
export const DecisionBrainCore3D: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  activeCandidateIndex: number;
  activeSection: number;
}> = ({ storyRef, activeCandidateIndex, activeSection }) => {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const orbitRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const s = storyRef.current;
    const isBrainSection = s.activeSection === 2;
    const targetScale = isBrainSection ? 1.0 : 0.001;

    if (groupRef.current) {
      const next = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.1);
      groupRef.current.scale.setScalar(next);
      groupRef.current.visible = next > 0.02;
    }

    if (!s.reducedMotion) {
      if (coreRef.current) {
        coreRef.current.rotation.y += delta * 0.65;
        coreRef.current.rotation.x = Math.sin(clock.elapsedTime * 0.5) * 0.2;
      }
      if (ring1Ref.current) ring1Ref.current.rotation.z += delta * 0.45;
      if (ring2Ref.current) ring2Ref.current.rotation.x -= delta * 0.55;
      if (orbitRef.current) orbitRef.current.rotation.y += delta * 0.16;
    }
  });

  return (
    <group ref={groupRef} position={[0, 10.6, 0]} scale={0.001} visible={false}>
      {/* Central Computational Core */}
      <mesh ref={coreRef}>
        <octahedronGeometry args={[1.3, 0]} />
        <meshStandardMaterial
          color="#0891b2"
          emissive="#06b6d4"
          emissiveIntensity={0.45}
          metalness={0.65}
          roughness={0.18}
        />
      </mesh>
      <mesh>
        <octahedronGeometry args={[1.58, 1]} />
        <meshBasicMaterial color="#d97706" wireframe transparent opacity={0.45} />
      </mesh>

      {/* Gyroscopic Weight Rings (0.6 Cost + 0.4 Carbon) */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0.2, 0]}>
        <torusGeometry args={[2.3, 0.05, 10, 64]} />
        <meshBasicMaterial color="#d97706" toneMapped={false} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI / 3, 0.5, 0]}>
        <torusGeometry args={[2.8, 0.04, 10, 64]} />
        <meshBasicMaterial color="#059669" toneMapped={false} />
      </mesh>

      {/* 5 Orbiting Candidate Strategy Nodes */}
      <group ref={orbitRef}>
        {CANDIDATE_STRATEGIES.map((cand, idx) => {
          const angle = (idx / CANDIDATE_STRATEGIES.length) * Math.PI * 2;
          const isWinner = cand.selected;
          const isFocused = idx === activeCandidateIndex;
          const radius = isWinner ? 3.85 : 5.25;
          const yOffset = isWinner ? 0.65 : -0.45;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          const nodeColor = isWinner ? '#059669' : isFocused ? '#d97706' : '#64748b';

          return (
            <group key={cand.id} position={[x, yOffset, z]}>
              <mesh>
                <icosahedronGeometry args={[isWinner ? 0.52 : 0.34, 1]} />
                <meshStandardMaterial
                  color={nodeColor}
                  emissive={nodeColor}
                  emissiveIntensity={isWinner ? 0.55 : isFocused ? 0.4 : 0.12}
                />
              </mesh>
              <Line
                points={[
                  [0, 0, 0],
                  [-x, -yOffset, -z],
                ]}
                color={nodeColor}
                lineWidth={isWinner ? 2 : 1}
                transparent
                opacity={isWinner ? 0.85 : 0.42}
              />
              {activeSection === 2 && (isWinner || isFocused) && (
                <Html position={[0, 0.9, 0]} center distanceFactor={25} zIndexRange={[4, 0]}>
                  <div
                    className={`pointer-events-none whitespace-nowrap rounded-full px-3 py-1 font-mono text-[9px] font-bold shadow-[0_10px_20px_-6px_rgba(15,35,68,0.2),inset_0_2px_4px_rgba(255,255,255,0.95),inset_0_-3px_6px_rgba(148,169,198,0.22)] ${isWinner
                      ? 'bg-[#ecfdf5] text-[#059669]'
                      : 'bg-[#f8fbff] text-[#0b1220]'
                      }`}
                  >
                    {cand.name} · {cand.score.toFixed(3)}
                  </div>
                </Html>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
};

/**
 * Dynamic Daylight Sky Lighting, Clouds, Rain, Lightning, and Microgrid Particles
 */
export const AtmosphereAndWeatherFX: React.FC<{
  storyRef: React.MutableRefObject<StorySceneState>;
  weatherScenario: WeatherScenarioId;
  isMobile: boolean;
}> = ({ storyRef, weatherScenario, isMobile }) => {
  const cloudsRef = useRef<THREE.Group>(null);
  const rainRef = useRef<THREE.Points>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);

  const cloudPositions = useMemo(
    () => [
      [-9, 13.5, -4, 3.2],
      [-5.5, 14.2, -2, 2.7],
      [-12, 13.8, -5.5, 2.5],
      [4, 14.8, 3, 2.9],
      [9, 14.0, -4, 2.4],
    ],
    [],
  );

  const rainCount = isMobile ? 220 : 520;
  const rainBuffer = useMemo(() => {
    const arr = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i += 1) {
      arr[i * 3] = (Math.random() - 0.5) * 44;
      arr[i * 3 + 1] = Math.random() * 20;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    return arr;
  }, [rainCount]);

  const showClouds =
    weatherScenario === 'monsoon' ||
    weatherScenario === 'storm';

  const isRaining = weatherScenario === 'monsoon' || weatherScenario === 'storm';
  const isStorm = weatherScenario === 'storm';
  const isNight = weatherScenario === 'night';

  useFrame(({ clock }, delta) => {
    const s = storyRef.current;
    if (cloudsRef.current && !s.reducedMotion) {
      cloudsRef.current.position.x = Math.sin(clock.elapsedTime * 0.25) * 3.8;
    }
    if (rainRef.current && isRaining && !s.reducedMotion) {
      const attr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i += 1) {
        let y = attr.getY(i) - delta * (isStorm ? 22 : 14);
        if (y < 0) y = 20;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
    if (sunLightRef.current) {
      const targetIntensity =
        isNight
          ? 0.35
          : isStorm
            ? 0.72
            : weatherScenario === 'monsoon'
              ? 0.95
              : s.shortfallActive
                ? 0.92
                : 1.75;
      sunLightRef.current.intensity = THREE.MathUtils.lerp(
        sunLightRef.current.intensity,
        targetIntensity,
        0.06,
      );
    }
  });

  return (
    <group>
      <ambientLight intensity={isNight ? 0.38 : isStorm ? 0.62 : 0.88} color="#ffffff" />
      <hemisphereLight
        args={[isNight ? '#1e3a8a' : '#f8fafc', isNight ? '#091124' : '#cbd5e1', isNight ? 0.4 : 0.85]}
      />
      <directionalLight
        ref={sunLightRef}
        position={[26, 36, 20]}
        intensity={1.65}
        color={weatherScenario === 'winter' ? '#e0f2fe' : '#fffbeb'}
        castShadow={!isMobile}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
      />
      <pointLight position={[-12, 16, -10]} intensity={0.45} color="#bae6fd" distance={50} />

      {/* Atmospheric Drifting Clouds */}
      {showClouds && (
        <group ref={cloudsRef}>
          {cloudPositions.map(([x, y, z, scale], idx) => (
            <mesh key={idx} position={[x, y, z]} scale={[scale * 1.9, scale * 0.55, scale * 1.1]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial
                color={isStorm ? '#94a3b8' : '#ffffff'}
                transparent
                opacity={isStorm ? 0.72 : 0.65}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Monsoon / Storm Rainfall */}
      {isRaining && (
        <points ref={rainRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[rainBuffer, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#2563eb" size={0.14} transparent opacity={0.55} />
        </points>
      )}

      {/* Subtle Ambient Energy Particles */}
      {!storyRef.current.reducedMotion && (
        <Sparkles
          count={isMobile ? 20 : 42}
          scale={[32, 11, 32]}
          position={[0, 5, 0]}
          size={1.5}
          speed={0.22}
          color={isNight ? '#fbbf24' : '#d97706'}
          opacity={0.32}
        />
      )}
    </group>
  );
};

/**
 * Section 10 Interactive Hazard Drill FX
 */
export const HazardDrillFX: React.FC<{ activeHazard: HazardScenarioId | null }> = ({
  activeHazard,
}) => {
  const pulseRef = useRef<THREE.Mesh>(null);
  const arcRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Mesh>(null);

  const sitePosition: [number, number, number] = useMemo(() => {
    switch (activeHazard) {
      case 'batteryThermal':
        return [0.2, 1.4, 10.5];
      case 'solarDcFire':
        return [-11.5, 1.8, 7.5];
      case 'windOverspeed':
        return [-14.5, 6.2, -7.5];
      case 'overload':
      case 'transformerFire':
      case 'lightningStrike':
      default:
        return [-14.0, 1.8, 11.2];
    }
  }, [activeHazard]);

  useFrame(({ clock }) => {
    if (!activeHazard) return;
    const t = clock.elapsedTime;
    if (pulseRef.current) {
      const s = 0.8 + ((t * 2.2) % 1) * 2.6;
      pulseRef.current.scale.setScalar(s);
      (pulseRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0,
        0.75 - (s - 0.8) * 0.25,
      );
    }
    if (arcRef.current) {
      arcRef.current.rotation.y = t * 4.2;
    }
    if (flameRef.current) {
      flameRef.current.scale.y = 0.85 + Math.abs(Math.sin(t * 14)) * 0.45;
    }
  });

  if (!activeHazard) return null;

  const isFire =
    activeHazard === 'transformerFire' ||
    activeHazard === 'batteryThermal' ||
    activeHazard === 'solarDcFire';
  const isElectrical =
    activeHazard === 'overload' ||
    activeHazard === 'lightningStrike' ||
    activeHazard === 'windOverspeed';

  return (
    <group position={sitePosition}>
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.8, 0]}>
        <ringGeometry args={[1.4, 1.8, 32]} />
        <meshBasicMaterial color="#dc2626" transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
      <pointLight color="#ef4444" intensity={6} distance={20} />

      {isFire && (
        <mesh ref={flameRef} position={[0, 1.2, 0]}>
          <coneGeometry args={[1.2, 2.8, 10]} />
          <meshBasicMaterial color="#ea580c" transparent opacity={0.85} />
        </mesh>
      )}

      {isElectrical && (
        <group ref={arcRef}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[0, (i * Math.PI) / 3, Math.PI / 4]}>
              <torusGeometry args={[1.6 + i * 0.2, 0.06, 6, 22, Math.PI * 0.7]} />
              <meshBasicMaterial color="#0284c7" toneMapped={false} />
            </mesh>
          ))}
        </group>
      )}

      {activeHazard === 'lightningStrike' && (
        <Line
          points={[
            [0, 18, 0],
            [-1.2, 13, 0.8],
            [0.9, 8.5, -0.5],
            [-0.6, 4.2, 0.3],
            [0, 0, 0],
          ]}
          color="#0284c7"
          lineWidth={3}
        />
      )}
    </group>
  );
};
