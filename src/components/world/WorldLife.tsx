import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { gameStore, OUTFIT_PALETTES } from '../../store/gameStore';
import { gameInput, getMoveVector } from '../../gameInput';
import { soundEngine } from '../../audio/soundEngine';
import { sceneTimer } from '../../utils/sceneTimer';

const _rainDummy = new THREE.Object3D();

interface BicycleModelProps {
  frameColor: string;
  allowShadows?: boolean;
  wheelSpinRef?: React.MutableRefObject<number>;
  frontSteerRef?: React.MutableRefObject<number>;
  crankAngleRef?: React.MutableRefObject<number>;
  kickstand?: boolean;
  onClick?: () => void;
}

/** Composite 3D city bicycle with spoked wheels, diamond frame, fork, handlebars, bell, rack, and lights */
export const BicycleModel: React.FC<BicycleModelProps> = ({
  frameColor,
  allowShadows = false,
  wheelSpinRef,
  frontSteerRef,
  crankAngleRef,
  kickstand = false,
  onClick,
}) => {
  const rearWheelRef = useRef<THREE.Group>(null);
  const frontWheelRef = useRef<THREE.Group>(null);
  const forkSteerRef = useRef<THREE.Group>(null);
  const crankRef = useRef<THREE.Group>(null);
  const headLightMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    if (wheelSpinRef) {
      if (rearWheelRef.current) rearWheelRef.current.rotation.x = wheelSpinRef.current;
      if (frontWheelRef.current) frontWheelRef.current.rotation.x = wheelSpinRef.current;
    }
    if (forkSteerRef.current && frontSteerRef) {
      forkSteerRef.current.rotation.y = frontSteerRef.current;
    }
    if (crankRef.current && crankAngleRef) {
      crankRef.current.rotation.x = crankAngleRef.current;
    }
    if (headLightMatRef.current) {
      const lit = gameStore.weather.lightsNeeded;
      headLightMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        headLightMatRef.current.emissiveIntensity,
        lit ? 2.2 : 0.12,
        3.2,
        dt
      );
    }
  });

  const wheelRadius = 0.34;

  const renderWheel = (ref: React.RefObject<THREE.Group | null>, zPos: number) => (
    <group ref={ref} position={[0, wheelRadius, zPos]}>
      {/* Rubber tire */}
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow={allowShadows}>
        <torusGeometry args={[wheelRadius - 0.025, 0.03, 10, 24]} />
        <meshStandardMaterial color="#18181b" roughness={0.86} />
      </mesh>
      {/* Brushed alloy rim */}
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[wheelRadius - 0.052, 0.012, 6, 20]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.28} />
      </mesh>
      {/* Hub */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.028, 0.028, 0.1, 8]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Cross spokes */}
      {[0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].map((ang) => (
        <mesh key={ang} rotation={[ang, 0, 0]}>
          <boxGeometry args={[0.008, (wheelRadius - 0.05) * 2, 0.008]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );

  return (
    <group
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
      rotation={kickstand ? [0, 0, 0.12] : [0, 0, 0]}
    >
      {/* Rear wheel */}
      {renderWheel(rearWheelRef, -0.52)}

      {/* Diamond Steel Frame */}
      {/* Bottom bracket hub */}
      <mesh position={[0, 0.31, -0.06]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.036, 0.036, 0.12, 10]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
      </mesh>
      {/* Seat tube */}
      <mesh position={[0, 0.56, -0.14]} rotation={[-0.24, 0, 0]} castShadow={allowShadows}>
        <cylinderGeometry args={[0.02, 0.022, 0.56, 8]} />
        <meshStandardMaterial color={frameColor} metalness={0.55} roughness={0.32} />
      </mesh>
      {/* Top tube */}
      <mesh position={[0, 0.78, 0.11]} rotation={[Math.PI / 2 - 0.06, 0, 0]} castShadow={allowShadows}>
        <cylinderGeometry args={[0.018, 0.018, 0.58, 8]} />
        <meshStandardMaterial color={frameColor} metalness={0.55} roughness={0.32} />
      </mesh>
      {/* Down tube */}
      <mesh position={[0, 0.54, 0.18]} rotation={[0.78, 0, 0]} castShadow={allowShadows}>
        <cylinderGeometry args={[0.021, 0.021, 0.68, 8]} />
        <meshStandardMaterial color={frameColor} metalness={0.55} roughness={0.32} />
      </mesh>
      {/* Chain stays */}
      {[-0.055, 0.055].map((sx) => (
        <mesh key={`cs-${sx}`} position={[sx, 0.325, -0.29]} rotation={[Math.PI / 2 + 0.06, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.48, 6]} />
          <meshStandardMaterial color={frameColor} metalness={0.5} roughness={0.34} />
        </mesh>
      ))}
      {/* Seat stays */}
      {[-0.055, 0.055].map((sx) => (
        <mesh key={`ss-${sx}`} position={[sx, 0.55, -0.37]} rotation={[-0.68, 0, 0]}>
          <cylinderGeometry args={[0.011, 0.011, 0.52, 6]} />
          <meshStandardMaterial color={frameColor} metalness={0.5} roughness={0.34} />
        </mesh>
      ))}

      {/* Seat post & saddle */}
      <mesh position={[0, 0.89, -0.21]} rotation={[-0.22, 0, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.24, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.99, -0.23]} castShadow={allowShadows}>
        <boxGeometry args={[0.14, 0.055, 0.26]} />
        <meshStandardMaterial color="#271c16" roughness={0.72} />
      </mesh>

      {/* Rear luggage rack & taillight */}
      <mesh position={[0, 0.72, -0.5]}>
        <boxGeometry args={[0.15, 0.025, 0.36]} />
        <meshStandardMaterial color="#1f2937" metalness={0.72} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.72, -0.69]}>
        <boxGeometry args={[0.075, 0.045, 0.03]} />
        <meshStandardMaterial color="#991b1b" emissive="#ef4444" emissiveIntensity={1.1} />
      </mesh>

      {/* Crankset & Pedals */}
      <group ref={crankRef} position={[0, 0.31, -0.06]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.085, 0.085, 0.012, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0.078, -0.07, 0]}>
          <boxGeometry args={[0.018, 0.16, 0.024]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.12, -0.145, 0]}>
          <boxGeometry args={[0.08, 0.02, 0.06]} />
          <meshStandardMaterial color="#18181b" roughness={0.8} />
        </mesh>
        <mesh position={[-0.078, 0.07, 0]}>
          <boxGeometry args={[0.018, 0.16, 0.024]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[-0.12, 0.145, 0]}>
          <boxGeometry args={[0.08, 0.02, 0.06]} />
          <meshStandardMaterial color="#18181b" roughness={0.8} />
        </mesh>
      </group>

      {/* Steerable Front Fork + Wheel + Handlebars + Headlight + Brass Bell */}
      <group ref={forkSteerRef} position={[0, 0.72, 0.39]}>
        {/* Head tube */}
        <mesh position={[0, 0.08, -0.01]} rotation={[-0.25, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.18, 8]} />
          <meshStandardMaterial color={frameColor} metalness={0.55} roughness={0.32} />
        </mesh>
        {/* Fork blades */}
        {[-0.055, 0.055].map((fx) => (
          <mesh key={`fk-${fx}`} position={[fx, -0.18, 0.065]} rotation={[-0.28, 0, 0]}>
            <cylinderGeometry args={[0.013, 0.011, 0.44, 6]} />
            <meshStandardMaterial color={frameColor} metalness={0.55} roughness={0.32} />
          </mesh>
        ))}
        {/* Front wheel relative to fork pivot */}
        <group position={[0, -0.72, 0.13]}>
          {renderWheel(frontWheelRef, 0)}
        </group>
        {/* Stem & Handlebars */}
        <mesh position={[0, 0.25, -0.04]} rotation={[-0.22, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.24, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.35, -0.02]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.56, 8]} />
          <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.35} />
        </mesh>
        {/* Handlebar grips */}
        {[-0.25, 0.25].map((gx) => (
          <mesh key={`gp-${gx}`} position={[gx, 0.35, -0.02]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.021, 0.021, 0.11, 8]} />
            <meshStandardMaterial color="#111827" roughness={0.9} />
          </mesh>
        ))}
        {/* Brass bike bell */}
        <mesh position={[0.14, 0.385, -0.02]}>
          <sphereGeometry args={[0.026, 10, 8]} />
          <meshStandardMaterial color="#d4a017" metalness={0.9} roughness={0.22} />
        </mesh>
        {/* Headlight */}
        <mesh position={[0, 0.21, 0.055]}>
          <cylinderGeometry args={[0.036, 0.028, 0.06, 10]} />
          <meshStandardMaterial
            ref={headLightMatRef}
            color="#fef9c3"
            emissive="#fde68a"
            emissiveIntensity={0.12}
          />
        </mesh>
      </group>

      {/* Kickstand when parked */}
      {kickstand && (
        <mesh position={[-0.1, 0.16, -0.14]} rotation={[0, 0, -0.45]}>
          <cylinderGeometry args={[0.008, 0.008, 0.36, 6]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.35} />
        </mesh>
      )}
    </group>
  );
};

interface RiderBodyProps {
  shirtColor: string;
  pantsColor: string;
  skinColor: string;
  helmetColor?: string;
  raincoatColor?: string;
  pedalPhaseRef: React.MutableRefObject<number>;
}

/** Articulated cyclist sitting cleanly on the bicycle saddle with pedaling legs & rain poncho */
const CyclistBody: React.FC<RiderBodyProps> = ({
  shirtColor,
  pantsColor,
  skinColor,
  helmetColor,
  raincoatColor,
  pedalPhaseRef,
}) => {
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const raincoatRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = pedalPhaseRef.current;
    const lAng = Math.sin(p);
    const rAng = Math.sin(p + Math.PI);
    if (leftLegRef.current) leftLegRef.current.rotation.x = -0.58 - lAng * 0.34;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -0.58 - rAng * 0.34;
    if (leftKneeRef.current) leftKneeRef.current.rotation.x = 0.72 + Math.max(0, -lAng) * 0.55;
    if (rightKneeRef.current) rightKneeRef.current.rotation.x = 0.72 + Math.max(0, -rAng) * 0.55;
    if (torsoRef.current) {
      torsoRef.current.rotation.z = Math.sin(p) * 0.025;
      torsoRef.current.rotation.x = 0.36 + Math.abs(Math.sin(p)) * 0.02;
    }
    if (raincoatRef.current) {
      raincoatRef.current.visible = gameStore.weather.isRaining;
    }
  });

  return (
    <group position={[0, 1.02, -0.18]}>
      {/* Pelvis on saddle */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.26, 0.14, 0.2]} />
        <meshStandardMaterial color={pantsColor} roughness={0.82} />
      </mesh>

      {/* Left Pedaling Leg */}
      <group ref={leftLegRef} position={[-0.1, 0, 0.02]}>
        <mesh position={[0, -0.19, 0]}>
          <boxGeometry args={[0.105, 0.38, 0.115]} />
          <meshStandardMaterial color={pantsColor} roughness={0.82} />
        </mesh>
        <group ref={leftKneeRef} position={[0, -0.37, 0]}>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[0.09, 0.36, 0.1]} />
            <meshStandardMaterial color={pantsColor} roughness={0.84} />
          </mesh>
          <mesh position={[0, -0.37, 0.045]}>
            <boxGeometry args={[0.095, 0.065, 0.19]} />
            <meshStandardMaterial color="#18181b" roughness={0.78} />
          </mesh>
        </group>
      </group>

      {/* Right Pedaling Leg */}
      <group ref={rightLegRef} position={[0.1, 0, 0.02]}>
        <mesh position={[0, -0.19, 0]}>
          <boxGeometry args={[0.105, 0.38, 0.115]} />
          <meshStandardMaterial color={pantsColor} roughness={0.82} />
        </mesh>
        <group ref={rightKneeRef} position={[0, -0.37, 0]}>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[0.09, 0.36, 0.1]} />
            <meshStandardMaterial color={pantsColor} roughness={0.84} />
          </mesh>
          <mesh position={[0, -0.37, 0.045]}>
            <boxGeometry args={[0.095, 0.065, 0.19]} />
            <meshStandardMaterial color="#18181b" roughness={0.78} />
          </mesh>
        </group>
      </group>

      {/* Leaning forward torso + arms reaching handlebars */}
      <group ref={torsoRef} position={[0, 0.08, 0]} rotation={[0.36, 0, 0]}>
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[0.32, 0.48, 0.19]} />
          <meshStandardMaterial color={shirtColor} roughness={0.78} />
        </mesh>
        {/* Waterproof glossy raincoat / cycling poncho visible when raining */}
        {raincoatColor && (
          <group ref={raincoatRef} visible={false}>
            {/* Wet-sheen jacket shell */}
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[0.36, 0.56, 0.24]} />
              <meshStandardMaterial color={raincoatColor} roughness={0.22} metalness={0.08} />
            </mesh>
            {/* Flared poncho skirt over hips */}
            <mesh position={[0, -0.08, -0.01]}>
              <boxGeometry args={[0.38, 0.2, 0.29]} />
              <meshStandardMaterial color={raincoatColor} roughness={0.24} metalness={0.06} />
            </mesh>
            {/* Hood shell hugging head */}
            <mesh position={[0, 0.68, -0.02]}>
              <sphereGeometry args={[0.145, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.64]} />
              <meshStandardMaterial color={raincoatColor} roughness={0.22} metalness={0.08} side={THREE.DoubleSide} />
            </mesh>
            {/* Reflective high-vis chest/back strip */}
            <mesh position={[0, 0.22, -0.125]}>
              <boxGeometry args={[0.28, 0.045, 0.01]} />
              <meshStandardMaterial color="#e2e8f0" emissive="#cbd5e1" emissiveIntensity={0.45} roughness={0.3} />
            </mesh>
          </group>
        )}
        {/* Neck & Head */}
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.052, 0.06, 0.1, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.65, 0.01]}>
          <sphereGeometry args={[0.115, 14, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.66} />
        </mesh>
        {helmetColor ? (
          <mesh position={[0, 0.71, 0]}>
            <sphereGeometry args={[0.128, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={helmetColor} roughness={0.4} metalness={0.18} />
          </mesh>
        ) : (
          <mesh position={[0, 0.72, -0.01]}>
            <sphereGeometry args={[0.118, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            <meshStandardMaterial color="#1c1917" roughness={0.9} />
          </mesh>
        )}
        {/* Arms reaching toward grips */}
        {[-0.2, 0.2].map((ax) => (
          <group key={ax} position={[ax, 0.42, 0.04]} rotation={[-1.08, ax > 0 ? -0.14 : 0.14, 0]}>
            <mesh position={[0, -0.18, 0]}>
              <boxGeometry args={[0.085, 0.36, 0.085]} />
              <meshStandardMaterial color={shirtColor} roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.4, 0.08]} rotation={[-0.45, 0, 0]}>
              <boxGeometry args={[0.072, 0.24, 0.072]} />
              <meshStandardMaterial color={skinColor} roughness={0.68} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** Autonomous neighborhood cyclist riding calmly along the West paved street */
const NpcCyclist: React.FC<{
  laneX: number;
  direction: 1 | -1;
  startZ: number;
  speed: number;
  bikeColor: string;
  shirtColor: string;
  pantsColor: string;
  skinColor: string;
  helmetColor?: string;
  raincoatColor?: string;
}> = ({
  laneX,
  direction,
  startZ,
  speed,
  bikeColor,
  shirtColor,
  pantsColor,
  skinColor,
  helmetColor,
  raincoatColor = '#eab308',
}) => {
  const grpRef = useRef<THREE.Group>(null);
  const wheelSpinRef = useRef(0);
  const crankRef = useRef(0);
  const frontSteerRef = useRef(0);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    if (!grpRef.current) return;
    grpRef.current.position.z += direction * speed * dt;
    if (grpRef.current.position.z > 66) grpRef.current.position.z = -66;
    if (grpRef.current.position.z < -66) grpRef.current.position.z = 66;
    wheelSpinRef.current += (dt * speed) / 0.34;
    crankRef.current += dt * speed * 1.45;
  });

  return (
    <group
      ref={grpRef}
      position={[laneX, -0.02, startZ]}
      rotation={[0, direction === 1 ? 0 : Math.PI, 0]}
    >
      <BicycleModel
        frameColor={bikeColor}
        wheelSpinRef={wheelSpinRef}
        frontSteerRef={frontSteerRef}
        crankAngleRef={crankRef}
      />
      <CyclistBody
        shirtColor={shirtColor}
        pantsColor={pantsColor}
        skinColor={skinColor}
        helmetColor={helmetColor}
        raincoatColor={raincoatColor}
        pedalPhaseRef={crankRef}
      />
    </group>
  );
};

/** Composite 3D open umbrella held by pedestrians during rainy weather */
const UmbrellaModel: React.FC<{ canopyColor: string; openRef: React.MutableRefObject<number> }> = ({
  canopyColor,
  openRef,
}) => {
  const grpRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!grpRef.current) return;
    const s = openRef.current;
    grpRef.current.visible = s > 0.04;
    grpRef.current.scale.set(s, s, s);
  });

  return (
    <group ref={grpRef} position={[0, -0.5, 0.04]} rotation={[1.38, 0, -0.06]} visible={false}>
      {/* Wooden J-handle grip */}
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 0.14, 8]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.62} />
      </mesh>
      <mesh position={[0.025, -0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.014, 0.014, 0.055, 6]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.62} />
      </mesh>
      {/* Steel shaft rising above head */}
      <mesh position={[0, 0.44, 0]}>
        <cylinderGeometry args={[0.01, 0.011, 0.86, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
      </mesh>
      {/* Glossy wet umbrella canopy dome */}
      <mesh position={[0, 0.84, 0]}>
        <coneGeometry args={[0.56, 0.24, 8, 1, true]} />
        <meshStandardMaterial
          color={canopyColor}
          roughness={0.26}
          metalness={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Darker inner canopy ribs cross */}
      {[0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].map((ang) => (
        <mesh key={ang} position={[0, 0.77, 0]} rotation={[0, ang, 0]}>
          <boxGeometry args={[1.06, 0.01, 0.012]} />
          <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
      {/* Top brass ferrule tip */}
      <mesh position={[0, 0.99, 0]}>
        <cylinderGeometry args={[0.008, 0.014, 0.08, 6]} />
        <meshStandardMaterial color="#d4a017" metalness={0.88} roughness={0.25} />
      </mesh>
    </group>
  );
};

/** Autonomous pedestrian walking gracefully along concrete sidewalks, switching into raincoat/umbrella when raining */
const NpcPedestrian: React.FC<{
  sidewalkX: number;
  direction: 1 | -1;
  startZ: number;
  speed: number;
  shirtColor: string;
  pantsColor: string;
  skinColor: string;
  heightScale?: number;
  rainGear: 'raincoat' | 'umbrella' | 'both';
  raincoatColor?: string;
  umbrellaColor?: string;
}> = ({
  sidewalkX,
  direction,
  startZ,
  speed,
  shirtColor,
  pantsColor,
  skinColor,
  heightScale = 1,
  rainGear,
  raincoatColor = '#eab308',
  umbrellaColor = '#e11d48',
}) => {
  const grpRef = useRef<THREE.Group>(null);
  const lLegRef = useRef<THREE.Group>(null);
  const rLegRef = useRef<THREE.Group>(null);
  const lArmRef = useRef<THREE.Group>(null);
  const rArmRef = useRef<THREE.Group>(null);
  const coatRef = useRef<THREE.Group>(null);
  const lSleeveRef = useRef<THREE.Mesh>(null);
  const rSleeveRef = useRef<THREE.Mesh>(null);
  const umbrellaOpenRef = useRef(0);
  const phaseRef = useRef(Math.random() * Math.PI * 2);

  const wearsCoat = rainGear === 'raincoat' || rainGear === 'both';
  const carriesUmbrella = rainGear === 'umbrella' || rainGear === 'both';

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    if (!grpRef.current) return;
    const raining = gameStore.weather.isRaining;

    grpRef.current.position.z += direction * speed * dt;
    if (grpRef.current.position.z > 54) grpRef.current.position.z = -54;
    if (grpRef.current.position.z < -54) grpRef.current.position.z = 54;

    phaseRef.current += dt * speed * 4.4;
    const sw = Math.sin(phaseRef.current) * 0.44;
    if (lLegRef.current) lLegRef.current.rotation.x = sw;
    if (rLegRef.current) rLegRef.current.rotation.x = -sw;
    if (lArmRef.current) lArmRef.current.rotation.x = -sw * 0.72;

    if (carriesUmbrella) {
      umbrellaOpenRef.current = THREE.MathUtils.damp(
        umbrellaOpenRef.current,
        raining ? 1 : 0,
        5.5,
        dt
      );
    }

    if (rArmRef.current) {
      if (carriesUmbrella && raining) {
        // Hold umbrella handle naturally upright & forward in front of shoulder
        rArmRef.current.rotation.x = THREE.MathUtils.damp(
          rArmRef.current.rotation.x,
          -1.36 + Math.sin(phaseRef.current) * 0.045,
          6,
          dt
        );
      } else {
        rArmRef.current.rotation.x = sw * 0.72;
      }
    }

    if (coatRef.current) {
      coatRef.current.visible = wearsCoat && raining;
    }
    if (lSleeveRef.current) {
      lSleeveRef.current.visible = wearsCoat && raining;
    }
    if (rSleeveRef.current) {
      rSleeveRef.current.visible = wearsCoat && raining;
    }
  });

  return (
    <group
      ref={grpRef}
      position={[sidewalkX, 0.055, startZ]}
      rotation={[0, direction === 1 ? 0 : Math.PI, 0]}
      scale={heightScale}
    >
      {/* Left leg */}
      <group ref={lLegRef} position={[-0.09, 0.82, 0]}>
        <mesh position={[0, -0.38, 0]}>
          <boxGeometry args={[0.11, 0.76, 0.12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.84} />
        </mesh>
        <mesh position={[0, -0.78, 0.04]}>
          <boxGeometry args={[0.11, 0.06, 0.2]} />
          <meshStandardMaterial color="#18181b" roughness={0.8} />
        </mesh>
      </group>
      {/* Right leg */}
      <group ref={rLegRef} position={[0.09, 0.82, 0]}>
        <mesh position={[0, -0.38, 0]}>
          <boxGeometry args={[0.11, 0.76, 0.12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.84} />
        </mesh>
        <mesh position={[0, -0.78, 0.04]}>
          <boxGeometry args={[0.11, 0.06, 0.2]} />
          <meshStandardMaterial color="#18181b" roughness={0.8} />
        </mesh>
      </group>
      {/* Torso */}
      <mesh position={[0, 1.12, 0]}>
        <boxGeometry args={[0.32, 0.56, 0.19]} />
        <meshStandardMaterial color={shirtColor} roughness={0.8} />
      </mesh>
      {/* Waterproof hooded raincoat overlay visible when raining */}
      {wearsCoat && (
        <group ref={coatRef} visible={false}>
          {/* Long glossy raincoat body */}
          <mesh position={[0, 1.07, 0]}>
            <boxGeometry args={[0.365, 0.66, 0.24]} />
            <meshStandardMaterial color={raincoatColor} roughness={0.22} metalness={0.08} />
          </mesh>
          {/* Flared raincoat hem skirt above knees */}
          <mesh position={[0, 0.66, 0]}>
            <cylinderGeometry args={[0.18, 0.245, 0.34, 10]} />
            <meshStandardMaterial color={raincoatColor} roughness={0.24} metalness={0.06} />
          </mesh>
          {/* Raised collar & hood covering hair */}
          <mesh position={[0, 1.43, 0]}>
            <cylinderGeometry args={[0.095, 0.115, 0.08, 10]} />
            <meshStandardMaterial color={raincoatColor} roughness={0.22} />
          </mesh>
          <mesh position={[0, 1.56, -0.015]}>
            <sphereGeometry args={[0.145, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.64]} />
            <meshStandardMaterial color={raincoatColor} roughness={0.22} metalness={0.08} side={THREE.DoubleSide} />
          </mesh>
          {/* Subtle reflective rain seam across back/chest */}
          <mesh position={[0, 1.08, -0.125]}>
            <boxGeometry args={[0.29, 0.038, 0.01]} />
            <meshStandardMaterial color="#f1f5f9" emissive="#cbd5e1" emissiveIntensity={0.35} roughness={0.32} />
          </mesh>
          {/* Buttons down front */}
          {[1.28, 1.12, 0.96, 0.8].map((by) => (
            <mesh key={by} position={[0, by, 0.125]}>
              <sphereGeometry args={[0.014, 6, 6]} />
              <meshStandardMaterial color="#1f2937" roughness={0.5} />
            </mesh>
          ))}
        </group>
      )}
      {/* Head & Hair */}
      <mesh position={[0, 1.54, 0]}>
        <sphereGeometry args={[0.115, 12, 10]} />
        <meshStandardMaterial color={skinColor} roughness={0.68} />
      </mesh>
      <mesh position={[0, 1.61, -0.01]}>
        <sphereGeometry args={[0.118, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color="#1c1917" roughness={0.92} />
      </mesh>
      {/* Left arm */}
      <group ref={lArmRef} position={[-0.21, 1.34, 0]}>
        <mesh position={[0, -0.25, 0]}>
          <boxGeometry args={[0.085, 0.5, 0.085]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>
        {wearsCoat && (
          <mesh ref={lSleeveRef} position={[0, -0.24, 0]} visible={false}>
            <boxGeometry args={[0.106, 0.49, 0.106]} />
            <meshStandardMaterial color={raincoatColor} roughness={0.22} metalness={0.08} />
          </mesh>
        )}
        <mesh position={[0, -0.52, 0]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.7} />
        </mesh>
      </group>
      {/* Right arm + optional open 3D umbrella */}
      <group ref={rArmRef} position={[0.21, 1.34, 0]}>
        <mesh position={[0, -0.25, 0]}>
          <boxGeometry args={[0.085, 0.5, 0.085]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>
        {wearsCoat && (
          <mesh ref={rSleeveRef} position={[0, -0.24, 0]} visible={false}>
            <boxGeometry args={[0.106, 0.49, 0.106]} />
            <meshStandardMaterial color={raincoatColor} roughness={0.22} metalness={0.08} />
          </mesh>
        )}
        <mesh position={[0, -0.52, 0]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.7} />
        </mesh>
        {carriesUmbrella && (
          <UmbrellaModel canopyColor={umbrellaColor} openRef={umbrellaOpenRef} />
        )}
      </group>
    </group>
  );
};

/** Interactive player bicycle controller while riding outside on the neighborhood street */
const PlayerBikeController: React.FC<{ allowShadows: boolean }> = ({ allowShadows }) => {
  const grpRef = useRef<THREE.Group>(null);
  const leanRef = useRef<THREE.Group>(null);
  const wheelSpinRef = useRef(0);
  const crankRef = useRef(0);
  const steerRef = useRef(0);
  const hopRef = useRef({ y: 0, vy: 0 });
  const outfit = OUTFIT_PALETTES[gameStore.props.outfitIndex % OUTFIT_PALETTES.length];

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const riding = gameStore.action === 'RIDING_BIKE';
    if (!grpRef.current) return;
    grpRef.current.visible = riding;
    if (!riding) return;

    const mv = getMoveVector();
    // Forward / reverse pedal throttle (-mv.y because W is y = -1)
    const throttle = -mv.y;
    const steerInput = -mv.x;
    const tuneMult = gameStore.ownedUpgrades.bikeTune ? 1.2 : 1.0;
    const isBoosting = gameInput.sprint || gameInput.runToggle;
    const maxSpeed = (isBoosting ? 9.5 : 6.4) * tuneMult;

    if (Math.abs(throttle) > 0.08) {
      const targetSpeed = throttle > 0 ? throttle * maxSpeed : throttle * 2.8;
      gameStore.bike.speed = THREE.MathUtils.damp(gameStore.bike.speed, targetSpeed, 2.8, dt);
    } else {
      gameStore.bike.speed = THREE.MathUtils.damp(gameStore.bike.speed, 0, 1.8, dt);
    }

    // Ring brass bell + tiny playful hop on Space
    if (gameInput.actions.jumpQueued) {
      gameInput.actions.jumpQueued = false;
      soundEngine.unlock();
      soundEngine.playBikeBell();
      if (hopRef.current.y <= 0.01) hopRef.current.vy = 2.6;
    }

    // Dismount safely back inside studio on E
    if (gameInput.actions.interactQueued) {
      gameInput.actions.interactQueued = false;
      gameStore.stopBikeRide();
      return;
    }

    // Hop gravity
    if (hopRef.current.y > 0 || hopRef.current.vy > 0) {
      hopRef.current.vy -= 9.8 * dt;
      hopRef.current.y += hopRef.current.vy * dt;
      if (hopRef.current.y < 0) {
        hopRef.current.y = 0;
        hopRef.current.vy = 0;
      }
    }

    // Steering proportional to forward motion
    const turnFactor = Math.min(1, Math.abs(gameStore.bike.speed) / 2.2) * (gameStore.bike.speed >= -0.05 ? 1 : -1);
    gameStore.bike.rotY += steerInput * 1.95 * turnFactor * dt;
    steerRef.current = THREE.MathUtils.damp(steerRef.current, steerInput * 0.36, 9, dt);

    gameStore.bike.x += Math.sin(gameStore.bike.rotY) * gameStore.bike.speed * dt;
    gameStore.bike.z += Math.cos(gameStore.bike.rotY) * gameStore.bike.speed * dt;

    // Clamp cleanly to the paved West street corridor
    gameStore.bike.x = THREE.MathUtils.clamp(gameStore.bike.x, -20.05, -14.15);
    gameStore.bike.z = THREE.MathUtils.clamp(gameStore.bike.z, -58, 58);

    // Sync wheel rotation, crank pedaling & subtle cornering lean
    wheelSpinRef.current += (gameStore.bike.speed * dt) / 0.34;
    if (Math.abs(gameStore.bike.speed) > 0.25) {
      crankRef.current += dt * Math.abs(gameStore.bike.speed) * 1.35;
    }
    grpRef.current.position.set(gameStore.bike.x, -0.02 + hopRef.current.y, gameStore.bike.z);
    grpRef.current.rotation.y = gameStore.bike.rotY;
    if (leanRef.current) {
      leanRef.current.rotation.z = THREE.MathUtils.damp(
        leanRef.current.rotation.z,
        -steerInput * 0.16 * turnFactor,
        8,
        dt
      );
    }

    // Publish world coordinates for camera rig & ambience
    gameStore.characterPos.x = gameStore.bike.x;
    gameStore.characterPos.y = hopRef.current.y;
    gameStore.characterPos.z = gameStore.bike.z;
    gameStore.characterPos.rotY = gameStore.bike.rotY;
    gameStore.physics.speedMs = Math.abs(gameStore.bike.speed);
    gameStore.physics.grounded = hopRef.current.y <= 0.01;
  });

  return (
    <group ref={grpRef} visible={false} name="player-bicycle">
      <group ref={leanRef}>
        <BicycleModel
          frameColor="#0d9488"
          allowShadows={allowShadows}
          wheelSpinRef={wheelSpinRef}
          frontSteerRef={steerRef}
          crankAngleRef={crankRef}
        />
        <CyclistBody
          shirtColor={outfit.coat}
          pantsColor={outfit.pants}
          skinColor="#5a3825"
          helmetColor={outfit.accent}
          raincoatColor={gameStore.ownedUpgrades.raincoat ? '#eab308' : outfit.accent}
          pedalPhaseRef={crankRef}
        />
      </group>
    </group>
  );
};

/** Instanced falling rain droplets visible across studio yard & street during rainy weather */
const WeatherEffects: React.FC = () => {
  const count = 260;
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(() => {
    const arr: Array<{ x: number; y: number; z: number; speed: number }> = [];
    let s = 9187;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      arr.push({
        x: (rand() - 0.5) * 44,
        y: rand() * 18,
        z: (rand() - 0.5) * 44,
        speed: 14 + rand() * 7,
      });
    }
    return arr;
  }, []);

  useFrame(() => {
    const mesh = rainRef.current;
    if (!mesh) return;
    const raining = gameStore.weather.isRaining;
    mesh.visible = raining;
    if (!raining) return;

    const dt = sceneTimer.getDelta();
    const cx = gameStore.characterPos.x;
    const cz = gameStore.characterPos.z;
    const windTilt = Math.min(0.28, gameStore.weather.windKmh * 0.008);

    for (let i = 0; i < count; i++) {
      const d = drops[i];
      d.y -= d.speed * dt;
      d.x += windTilt * d.speed * 0.25 * dt;
      if (d.y < 0) {
        d.y = 16 + Math.random() * 4;
        d.x = (Math.random() - 0.5) * 44;
        d.z = (Math.random() - 0.5) * 44;
      }
      _rainDummy.position.set(cx + d.x, d.y, cz + d.z);
      _rainDummy.rotation.set(0, 0, -windTilt);
      _rainDummy.scale.set(1, 1, 1);
      _rainDummy.updateMatrix();
      mesh.setMatrixAt(i, _rainDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={rainRef} args={[undefined, undefined, count]} visible={false} frustumCulled={false}>
      <boxGeometry args={[0.018, 0.58, 0.018]} />
      <meshBasicMaterial color="#cbd5e1" transparent opacity={0.48} depthWrite={false} />
    </instancedMesh>
  );
};

/** Parked interactive studio bicycle next to the front porch walkway */
const ParkedStudioBike: React.FC<{ allowShadows: boolean }> = ({ allowShadows }) => {
  const showParked = useRef<THREE.Group>(null);
  useFrame(() => {
    if (showParked.current) {
      showParked.current.visible = gameStore.action !== 'RIDING_BIKE';
    }
  });
  return (
    <group
      ref={showParked}
      position={[-7.8, -0.02, 1.95]}
      rotation={[0, -0.35, 0]}
      name="parked-studio-bike"
    >
      <BicycleModel
        frameColor="#0d9488"
        allowShadows={allowShadows}
        kickstand
        onClick={() => {
          soundEngine.unlock();
          gameStore.startBikeRide();
        }}
      />
    </group>
  );
};

/** Glossy wet rain puddles with gentle expanding raindrop ripple rings when raining */
const RainPuddles: React.FC = () => {
  const grpRef = useRef<THREE.Group>(null);
  const rippleRefs = useRef<Array<THREE.Mesh | null>>([]);
  const puddles = useMemo(
    () => [
      { x: -8.6, z: -0.7, sx: 1.15, sz: 0.72, phase: 0.0 },
      { x: -11.4, z: -0.85, sx: 0.95, sz: 0.62, phase: 1.3 },
      { x: -15.4, z: -2.4, sx: 1.7, sz: 1.1, phase: 2.1 },
      { x: -18.3, z: 3.1, sx: 1.9, sz: 1.15, phase: 0.7 },
      { x: -16.2, z: 7.4, sx: 1.45, sz: 0.92, phase: 3.4 },
      { x: -21.2, z: 5.9, sx: 1.05, sz: 0.68, phase: 4.2 },
    ],
    []
  );

  useFrame(() => {
    const grp = grpRef.current;
    if (!grp) return;
    const raining = gameStore.weather.isRaining;
    grp.visible = raining;
    if (!raining) return;

    const t = sceneTimer.getElapsed();
    for (let i = 0; i < puddles.length; i++) {
      const ring = rippleRefs.current[i];
      if (!ring) continue;
      const p = ((t * 0.85 + puddles[i].phase) % 1);
      const scale = 0.25 + p * 0.95;
      ring.scale.set(scale, scale, 1);
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - p) * 0.42;
    }
  });

  return (
    <group ref={grpRef} visible={false} name="rain-puddles">
      {puddles.map((pd, i) => (
        <group key={i} position={[pd.x, -0.012, pd.z]} rotation={[-Math.PI / 2, 0, i * 0.7]}>
          <mesh scale={[pd.sx, pd.sz, 1]}>
            <circleGeometry args={[0.62, 16]} />
            <meshStandardMaterial
              color="#334155"
              roughness={0.08}
              metalness={0.65}
              transparent
              opacity={0.58}
            />
          </mesh>
          <mesh
            ref={(el) => {
              rippleRefs.current[i] = el;
            }}
            position={[0, 0, 0.004]}
          >
            <ringGeometry args={[0.38, 0.43, 18]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.35} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** All living outdoor actors: parked & rideable player bike, NPC cyclists, pedestrians, and rain */
export const WorldLife: React.FC<{ allowShadows: boolean }> = ({ allowShadows }) => {
  return (
    <group name="world-life">
      <ParkedStudioBike allowShadows={allowShadows} />
      <PlayerBikeController allowShadows={allowShadows} />
      <RainPuddles />

      {/* 3 NPC Cyclists sharing the West paved street (with raincoats/ponchos when raining) */}
      <NpcCyclist
        laneX={-14.65}
        direction={1}
        startZ={-18}
        speed={4.6}
        bikeColor="#dc2626"
        shirtColor="#f59e0b"
        pantsColor="#1e293b"
        skinColor="#5a3825"
        helmetColor="#f8fafc"
        raincoatColor="#eab308"
      />
      <NpcCyclist
        laneX={-19.75}
        direction={-1}
        startZ={14}
        speed={4.2}
        bikeColor="#2563eb"
        shirtColor="#10b981"
        pantsColor="#1f2937"
        skinColor="#6b4226"
        helmetColor="#fbbf24"
        raincoatColor="#0284c7"
      />
      <NpcCyclist
        laneX={-14.85}
        direction={1}
        startZ={28}
        speed={5.1}
        bikeColor="#d97706"
        shirtColor="#e2e8f0"
        pantsColor="#334155"
        skinColor="#4d2f1e"
        raincoatColor="#ea580c"
      />

      {/* 6 NPC Pedestrians strolling along the East & West concrete sidewalks (raincoats & umbrellas in rain) */}
      <NpcPedestrian
        sidewalkX={-13.55}
        direction={1}
        startZ={-12}
        speed={1.32}
        shirtColor="#38bdf8"
        pantsColor="#1e293b"
        skinColor="#613b26"
        heightScale={0.96}
        rainGear="umbrella"
        umbrellaColor="#e11d48"
      />
      <NpcPedestrian
        sidewalkX={-13.55}
        direction={-1}
        startZ={19}
        speed={1.18}
        shirtColor="#f43f5e"
        pantsColor="#334155"
        skinColor="#533220"
        heightScale={0.92}
        rainGear="raincoat"
        raincoatColor="#eab308"
      />
      <NpcPedestrian
        sidewalkX={-13.55}
        direction={1}
        startZ={4}
        speed={1.22}
        shirtColor="#14b8a6"
        pantsColor="#1f2937"
        skinColor="#5c3824"
        heightScale={0.99}
        rainGear="both"
        raincoatColor="#1e3a8a"
        umbrellaColor="#0284c7"
      />
      <NpcPedestrian
        sidewalkX={-20.85}
        direction={1}
        startZ={-26}
        speed={1.26}
        shirtColor="#a855f7"
        pantsColor="#0f172a"
        skinColor="#6c442c"
        heightScale={1.0}
        rainGear="raincoat"
        raincoatColor="#4d7c0f"
      />
      <NpcPedestrian
        sidewalkX={-20.85}
        direction={-1}
        startZ={6}
        speed={1.12}
        shirtColor="#84cc16"
        pantsColor="#292524"
        skinColor="#4b2e1e"
        heightScale={0.98}
        rainGear="umbrella"
        umbrellaColor="#7c3aed"
      />
      <NpcPedestrian
        sidewalkX={-20.85}
        direction={-1}
        startZ={-7}
        speed={1.24}
        shirtColor="#f97316"
        pantsColor="#1e293b"
        skinColor="#633d28"
        heightScale={0.95}
        rainGear="both"
        raincoatColor="#be123c"
        umbrellaColor="#eab308"
      />

      {/* Falling rain streaks when live weather or override is rainy */}
      <WeatherEffects />
    </group>
  );
};
