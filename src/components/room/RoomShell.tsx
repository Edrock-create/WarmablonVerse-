import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomTextureSet } from '../../world/textures';
import { ROOM_COORDS, ROOM_SIZE } from '../../world/roomLayout';
import { gameStore } from '../../store/gameStore';
import { sceneTimer } from '../../utils/sceneTimer';
import { soundEngine } from '../../audio/soundEngine';

interface RoomShellProps {
  textures: RoomTextureSet;
  allowShadows: boolean;
}

const CeilingFan = ({ allowShadows }: { allowShadows: boolean }) => {
  const bladesRef = useRef<THREE.Group>(null);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const bulbLightRef = useRef<THREE.PointLight>(null);
  const speedRef = useRef(4.2);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const { fanOn, ceilingLightOn } = gameStore.props;
    const targetSpeed = fanOn ? 4.4 : 0;
    speedRef.current = THREE.MathUtils.damp(speedRef.current, targetSpeed, 2.5, dt);
    if (bladesRef.current) {
      bladesRef.current.rotation.y += dt * speedRef.current;
    }
    if (bulbMatRef.current) {
      bulbMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        bulbMatRef.current.emissiveIntensity,
        ceilingLightOn ? 1.05 : 0.08,
        6,
        dt
      );
    }
    if (bulbLightRef.current) {
      bulbLightRef.current.intensity = THREE.MathUtils.damp(
        bulbLightRef.current.intensity,
        ceilingLightOn ? 4.8 : 0,
        6,
        dt
      );
    }
  });

  // 1.15m span ceiling fan suspended cleanly at y = 2.62 m (safe head clearance over 1.80m human)
  return (
    <group position={[0.2, ROOM_SIZE.height - 0.05, -0.3]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.05, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.22, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.22, 0]} castShadow={allowShadows}>
        <cylinderGeometry args={[0.12, 0.1, 0.09, 18]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.28, 0]}>
        <sphereGeometry args={[0.08, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial
          ref={bulbMatRef}
          color="#fff7ed"
          emissive="#fde68a"
          emissiveIntensity={1.05}
          roughness={0.25}
        />
      </mesh>
      <pointLight
        ref={bulbLightRef}
        position={[0, -0.38, 0]}
        intensity={4.8}
        color="#fff4db"
        distance={11}
        decay={2}
      />
      <group ref={bladesRef} position={[0, -0.22, 0]}>
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, i) => (
          <group key={i} rotation={[0, angle, 0]}>
            <mesh position={[0.14, 0, 0]}>
              <boxGeometry args={[0.08, 0.01, 0.025]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0.38, 0, 0]} rotation={[0.14, 0, 0]}>
              <boxGeometry args={[0.46, 0.012, 0.11]} />
              <meshStandardMaterial color="#78350f" roughness={0.45} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** Live ticking analog wall clock synchronized to real local time */
const WallClock: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const hourRef = useRef<THREE.Mesh>(null);
  const minRef = useRef<THREE.Mesh>(null);
  const secRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const now = new Date();
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    if (secRef.current) secRef.current.rotation.z = -(s / 60) * Math.PI * 2;
    if (minRef.current) minRef.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (hourRef.current) hourRef.current.rotation.z = -(h / 12) * Math.PI * 2;
  });

  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.032, 24]} />
        <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.017]}>
        <circleGeometry args={[0.175, 24]} />
        <meshStandardMaterial color="#f8f5ee" roughness={0.85} />
      </mesh>
      {[0, 3, 6, 9].map((q) => {
        const a = (q / 12) * Math.PI * 2;
        return (
          <mesh key={q} position={[Math.sin(a) * 0.145, Math.cos(a) * 0.145, 0.019]} rotation={[0, 0, -a]}>
            <boxGeometry args={[0.012, 0.032, 0.004]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        );
      })}
      <mesh ref={hourRef} position={[0, 0, 0.022]}>
        <boxGeometry args={[0.012, 0.095, 0.004]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh ref={minRef} position={[0, 0, 0.025]}>
        <boxGeometry args={[0.008, 0.132, 0.004]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh ref={secRef} position={[0, 0, 0.028]}>
        <boxGeometry args={[0.004, 0.145, 0.003]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
    </group>
  );
};

/** Hinged interactive residential front door opening straight onto the 3D porch and street */
const EntranceDoor: React.FC<{ textures: RoomTextureSet; allowShadows: boolean; wallX: number }> = ({
  textures,
  allowShadows,
  wallX,
}) => {
  const pivotRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const targetRot = gameStore.props.doorOpen ? -0.92 : 0;
    if (pivotRef.current) {
      pivotRef.current.rotation.y = THREE.MathUtils.damp(pivotRef.current.rotation.y, targetRot, 5.5, dt);
    }
  });

  return (
    <group position={[wallX, 0, -0.78]}>
      {/* Vertical wooden jamb casings & brushed-metal floor threshold opening straight to 3D porch */}
      <mesh position={[0.01, 1.06, -0.5]}>
        <boxGeometry args={[0.09, 2.12, 0.08]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      <mesh position={[0.01, 1.06, 0.5]}>
        <boxGeometry args={[0.09, 2.12, 0.08]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      <mesh position={[0.01, 2.14, 0]}>
        <boxGeometry args={[0.1, 0.08, 1.08]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      <mesh position={[0.01, 0.008, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[0.12, 0.016, 0.94]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.32} />
      </mesh>
      <group
        ref={pivotRef}
        position={[0.02, 0, -0.46]}
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.unlock();
          const opening = !gameStore.props.doorOpen;
          soundEngine.playDoorSwing(opening);
          gameStore.toggleDoor();
        }}
      >
        <group position={[0, 0, 0.46]}>
          <mesh position={[0, 1.05, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
            <boxGeometry args={[0.06, 2.1, 0.92]} />
            <meshStandardMaterial map={textures.wood} bumpMap={textures.woodBump} bumpScale={0.02} roughness={0.58} />
          </mesh>
          {[-0.2, 0.2].map((pz) => (
            <React.Fragment key={pz}>
              <mesh position={[0.032, 1.5, pz]}>
                <boxGeometry args={[0.016, 0.7, 0.32]} />
                <meshStandardMaterial color="#471d05" roughness={0.68} />
              </mesh>
              <mesh position={[0.032, 0.6, pz]}>
                <boxGeometry args={[0.016, 0.65, 0.32]} />
                <meshStandardMaterial color="#471d05" roughness={0.68} />
              </mesh>
            </React.Fragment>
          ))}
          {/* Dual-sided brass lever handles, deadbolt escutcheon & stainless kickplate */}
          <mesh position={[0.04, 1.0, 0.34]}>
            <boxGeometry args={[0.02, 0.18, 0.055]} />
            <meshStandardMaterial color="#d4a017" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0.072, 1.01, 0.31]}>
            <boxGeometry args={[0.06, 0.022, 0.1]} />
            <meshStandardMaterial color="#d4a017" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[-0.04, 1.0, 0.34]}>
            <boxGeometry args={[0.02, 0.18, 0.055]} />
            <meshStandardMaterial color="#d4a017" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[-0.072, 1.01, 0.31]}>
            <boxGeometry args={[0.06, 0.022, 0.1]} />
            <meshStandardMaterial color="#d4a017" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0.036, 1.14, 0.34]}>
            <cylinderGeometry args={[0.018, 0.018, 0.018, 10]} />
            <meshStandardMaterial color="#b48612" metalness={0.9} roughness={0.25} />
          </mesh>
          {/* Bottom metal kickplates (interior & exterior) */}
          <mesh position={[0.032, 0.1, 0]}>
            <boxGeometry args={[0.008, 0.18, 0.86]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.32} />
          </mesh>
          <mesh position={[-0.032, 0.1, 0]}>
            <boxGeometry args={[0.008, 0.18, 0.86]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.32} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const RoomShell: React.FC<RoomShellProps> = ({ textures, allowShadows }) => {
  const W = ROOM_SIZE.width; // 8.4
  const D = ROOM_SIZE.depth; // 7.6
  const H = ROOM_SIZE.height; // 2.85
  const T = ROOM_SIZE.wallThickness; // 0.2

  // Back wall sits at z = -(D/2 + T/2) = -3.9 (inner face = -3.8)
  const backZ = -(D / 2 + T / 2);
  const frontZ = D / 2 + T / 2;
  const leftX = -(W / 2 + T / 2);
  const rightX = W / 2 + T / 2;

  return (
    <group>
      {/* Red Oxide Tile Floor (8.4 m x 7.6 m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow={allowShadows}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial
          map={textures.floor}
          bumpMap={textures.floorBump}
          bumpScale={0.018}
          roughnessMap={textures.floorRoughness}
          roughness={0.78}
          metalness={0.06}
        />
      </mesh>

      {/* Center Makenge Woven Reed Mat (2.7 m x 1.95 m) */}
      <mesh position={ROOM_COORDS.matCenter} receiveShadow={allowShadows}>
        <boxGeometry args={ROOM_COORDS.matSize} />
        <meshStandardMaterial
          map={textures.mat}
          bumpMap={textures.matBump}
          bumpScale={0.025}
          roughness={0.94}
        />
      </mesh>

      {/* Wooden Baseboards (0.12 m tall) */}
      <mesh position={[0, 0.06, -D / 2 + 0.02]} receiveShadow={allowShadows}>
        <boxGeometry args={[W, 0.12, 0.04]} />
        <meshStandardMaterial map={textures.wood} roughness={0.6} />
      </mesh>
      <mesh position={[-W / 2 + 0.02, 0.06, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[0.04, 0.12, D]} />
        <meshStandardMaterial map={textures.wood} roughness={0.6} />
      </mesh>
      <mesh position={[W / 2 - 0.02, 0.06, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[0.04, 0.12, D]} />
        <meshStandardMaterial map={textures.wood} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.06, D / 2 - 0.02]} receiveShadow={allowShadows}>
        <boxGeometry args={[W, 0.12, 0.04]} />
        <meshStandardMaterial map={textures.wood} roughness={0.6} />
      </mesh>

      {/* Warm-plaster architectural corner pilasters */}
      <mesh position={[-W / 2 + 0.06, H / 2, -D / 2 + 0.06]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[0.12, H, 0.12]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.012} color="#e6dfd0" roughness={0.9} />
      </mesh>
      <mesh position={[W / 2 - 0.06, H / 2, -D / 2 + 0.06]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[0.12, H, 0.12]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.012} color="#e6dfd0" roughness={0.9} />
      </mesh>

      {/* Horizontal matte-wood dado / chair-rail trim at y = 0.96 m */}
      <mesh position={[-2.82, 0.96, -D / 2 + 0.014]} receiveShadow={allowShadows}>
        <boxGeometry args={[2.76, 0.045, 0.028]} />
        <meshStandardMaterial map={textures.wood} roughness={0.68} />
      </mesh>
      <mesh position={[2.82, 0.96, -D / 2 + 0.014]} receiveShadow={allowShadows}>
        <boxGeometry args={[2.76, 0.045, 0.028]} />
        <meshStandardMaterial map={textures.wood} roughness={0.68} />
      </mesh>
      <mesh position={[-W / 2 + 0.014, 0.96, -2.54]} receiveShadow={allowShadows}>
        <boxGeometry args={[0.028, 0.045, 2.52]} />
        <meshStandardMaterial map={textures.wood} roughness={0.68} />
      </mesh>
      <mesh position={[-W / 2 + 0.014, 0.96, 1.76]} receiveShadow={allowShadows}>
        <boxGeometry args={[0.028, 0.045, 4.08]} />
        <meshStandardMaterial map={textures.wood} roughness={0.68} />
      </mesh>
      <mesh position={[W / 2 - 0.014, 0.96, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[0.028, 0.045, D]} />
        <meshStandardMaterial map={textures.wood} roughness={0.68} />
      </mesh>

      {/* === BACK WALL WITH REAL WINDOW OPENING (x: -1.4..1.4, y: 0.95..2.25) === */}
      {/* Left segment (-4.3..-1.4 => width 2.9, center -2.85) */}
      <mesh position={[-2.85, H / 2, backZ]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[2.9, H, T]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.015} roughness={0.92} />
      </mesh>
      {/* Right segment (1.4..4.3 => width 2.9, center 2.85) */}
      <mesh position={[2.85, H / 2, backZ]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[2.9, H, T]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.015} roughness={0.92} />
      </mesh>
      {/* Below window (y: 0..0.95) */}
      <mesh position={[0, 0.475, backZ]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[2.8, 0.95, T]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.015} roughness={0.92} />
      </mesh>
      {/* Above window (y: 2.25..2.85) */}
      <mesh position={[0, 2.55, backZ]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[2.8, 0.6, T]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.015} roughness={0.92} />
      </mesh>

      {/* Real exterior 3D world (garden, acacia/jacaranda, hills, sky) visible directly through window */}

      {/* Window Sill & Frame */}
      <mesh position={[0, 0.95, backZ + 0.04]} castShadow={allowShadows}>
        <boxGeometry args={[2.92, 0.06, 0.3]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.25, backZ]}>
        <boxGeometry args={[2.92, 0.06, 0.24]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      <mesh position={[-1.4, 1.6, backZ]}>
        <boxGeometry args={[0.08, 1.32, 0.24]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      <mesh position={[1.4, 1.6, backZ]}>
        <boxGeometry args={[0.08, 1.32, 0.24]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      {/* Central vertical double-casement window mullion & recessed inner casement sashes */}
      <mesh position={[0, 1.6, backZ]}>
        <boxGeometry args={[0.065, 1.28, 0.1]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      {[-0.68, 0.68].map((sx) => (
        <group key={`sash-${sx}`} position={[sx, 1.6, backZ + 0.01]}>
          <mesh position={[0, 0.59, 0]}>
            <boxGeometry args={[1.3, 0.05, 0.05]} />
            <meshStandardMaterial map={textures.wood} roughness={0.54} />
          </mesh>
          <mesh position={[0, -0.59, 0]}>
            <boxGeometry args={[1.3, 0.05, 0.05]} />
            <meshStandardMaterial map={textures.wood} roughness={0.54} />
          </mesh>
          {/* Brass casement stay latch */}
          <mesh position={[sx < 0 ? 0.56 : -0.56, -0.02, 0.04]}>
            <boxGeometry args={[0.025, 0.08, 0.035]} />
            <meshStandardMaterial color="#d4a017" metalness={0.86} roughness={0.26} />
          </mesh>
        </group>
      ))}
      {/* Clear reflective window glass */}
      <mesh position={[0, 1.6, backZ]}>
        <boxGeometry args={[2.72, 1.24, 0.025]} />
        <meshPhysicalMaterial
          color="#bae6fd"
          transparent
          opacity={0.16}
          roughness={0.08}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.05}
        />
      </mesh>

      {/* Exterior sloped stone drip-sill, projecting lintel hood & cedar window planter */}
      <mesh position={[0, 0.93, backZ - 0.18]} rotation={[-0.08, 0, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
        <boxGeometry args={[3.14, 0.07, 0.24]} />
        <meshStandardMaterial color="#c9c2b6" roughness={0.86} />
      </mesh>
      <mesh position={[0, 2.34, backZ - 0.2]} castShadow={allowShadows}>
        <boxGeometry args={[3.22, 0.11, 0.28]} />
        <meshStandardMaterial color="#bfb7aa" roughness={0.84} />
      </mesh>
      {/* Window exterior planter box visible right below the window outside */}
      <group position={[0, 0.68, backZ - 0.3]}>
        <mesh castShadow={allowShadows}>
          <boxGeometry args={[2.3, 0.24, 0.26]} />
          <meshStandardMaterial map={textures.wood} roughness={0.72} />
        </mesh>
        {[-0.82, -0.42, 0, 0.42, 0.82].map((fx, i) => (
          <mesh key={i} position={[fx, 0.2, (i % 2 === 0 ? 0.03 : -0.02)]}>
            <dodecahedronGeometry args={[0.14 + (i % 2) * 0.03, 0]} />
            <meshStandardMaterial color={i % 3 === 0 ? '#b83c72' : '#3d6e35'} roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Wrought-Iron Burglar Bars */}
      <group position={[0, 1.6, backZ + 0.09]}>
        {[-0.4, 0, 0.4].map((yVal, idx) => (
          <mesh key={`h-${idx}`} position={[0, yVal, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, 2.74, 8]} />
            <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.35} />
          </mesh>
        ))}
        {[-1.0, -0.5, 0, 0.5, 1.0].map((xVal, idx) => (
          <mesh key={`v-${idx}`} position={[xVal, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 1.24, 8]} />
            <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* Curtain Rod & Chitenge Drapes */}
      <mesh position={[0, 2.42, backZ + 0.17]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 3.55, 10]} />
        <meshStandardMaterial map={textures.wood} roughness={0.5} />
      </mesh>
      <mesh position={[-1.8, 2.42, backZ + 0.17]}>
        <sphereGeometry args={[0.04, 10, 10]} />
        <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[1.8, 2.42, backZ + 0.17]}>
        <sphereGeometry args={[0.04, 10, 10]} />
        <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[-1.52, 1.32, backZ + 0.17]} castShadow={allowShadows}>
        <boxGeometry args={[0.48, 2.2, 0.12]} />
        <meshStandardMaterial map={textures.chitengeCurtain} bumpMap={textures.chitengeBump} bumpScale={0.015} roughness={0.85} />
      </mesh>
      <mesh position={[1.52, 1.32, backZ + 0.17]} castShadow={allowShadows}>
        <boxGeometry args={[0.48, 2.2, 0.12]} />
        <meshStandardMaterial map={textures.chitengeCurtain} bumpMap={textures.chitengeBump} bumpScale={0.015} roughness={0.85} />
      </mesh>

      {/* === LEFT WALL WITH REAL DOORWAY OPENING (z: -1.24..-0.32, y: 0..2.12) === */}
      {/* North segment (z: -4.0..-1.24 -> length 2.76, center -2.62) */}
      <mesh position={[leftX, H / 2, -2.62]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[T, H, 2.76]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.015} roughness={0.92} />
      </mesh>
      {/* South segment (z: -0.32..+4.0 -> length 4.32, center 1.84) */}
      <mesh position={[leftX, H / 2, 1.84]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[T, H, 4.32]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.015} roughness={0.92} />
      </mesh>
      {/* Above doorway header (z: -1.24..-0.32 -> length 0.92, y: 2.12..2.85 -> h 0.73, center 2.485) */}
      <mesh position={[leftX, 2.485, -0.78]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[T, 0.73, 0.92]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.015} roughness={0.92} />
      </mesh>

      {/* Right Wall */}
      <mesh position={[rightX, H / 2, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[T, H, D + T * 2]} />
        <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.015} roughness={0.92} />
      </mesh>

      {/* Cutaway Front Curb (0.28 m high so sightlines stay wide open) with beveled sandstone coping */}
      <mesh position={[0, 0.14, frontZ]} receiveShadow={allowShadows}>
        <boxGeometry args={[W + T * 2, 0.28, T]} />
        <meshStandardMaterial map={textures.wood} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.30, frontZ]} receiveShadow={allowShadows}>
        <boxGeometry args={[W + T * 2 + 0.06, 0.04, T + 0.08]} />
        <meshStandardMaterial color="#d2ccc2" roughness={0.8} metalness={0.03} />
      </mesh>

      {/* === EXTERIOR STRUCTURAL ARCHITECTURE (plinth, corner pilasters, coping, eaves & gutters) === */}
      <group name="studio-exterior-structure">
        {/* Masonry sandstone weather-plinth skirt wrapping Back, Left, and Right walls */}
        <mesh position={[0, 0.16, backZ - 0.12]} receiveShadow={allowShadows}>
          <boxGeometry args={[W + T * 2 + 0.1, 0.34, 0.06]} />
          <meshStandardMaterial color="#a69d8e" roughness={0.92} />
        </mesh>
        <mesh position={[leftX - 0.12, 0.16, -2.62]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.06, 0.34, 2.76]} />
          <meshStandardMaterial color="#a69d8e" roughness={0.92} />
        </mesh>
        <mesh position={[leftX - 0.12, 0.16, 1.84]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.06, 0.34, 4.32]} />
          <meshStandardMaterial color="#a69d8e" roughness={0.92} />
        </mesh>
        <mesh position={[rightX + 0.12, 0.16, 0]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.06, 0.34, D + T * 2 + 0.1]} />
          <meshStandardMaterial color="#a69d8e" roughness={0.92} />
        </mesh>

        {/* Exterior reinforced corner pilasters / quoins on all 4 corners */}
        {[
          [leftX - 0.06, backZ - 0.06],
          [rightX + 0.06, backZ - 0.06],
          [leftX - 0.06, frontZ + 0.06],
          [rightX + 0.06, frontZ + 0.06],
        ].map(([cx, cz], i) => {
          const isFront = cz > 0;
          const ph = isFront ? 0.34 : H + 0.06;
          return (
            <mesh key={i} position={[cx, ph / 2, cz]} castShadow={allowShadows} receiveShadow={allowShadows}>
              <boxGeometry args={[0.24, ph, 0.24]} />
              <meshStandardMaterial color="#cec6b8" roughness={0.86} />
            </mesh>
          );
        })}

        {/* Exterior plaster architrave & projecting lintel hood above West entrance door */}
        <mesh position={[leftX - 0.13, 2.22, -0.78]} castShadow={allowShadows}>
          <boxGeometry args={[0.16, 0.11, 1.32]} />
          <meshStandardMaterial color="#c4bcb0" roughness={0.85} />
        </mesh>
        <mesh position={[leftX - 0.12, 1.06, -1.32]}>
          <boxGeometry args={[0.06, 2.18, 0.1]} />
          <meshStandardMaterial color="#d2ccc2" roughness={0.86} />
        </mesh>
        <mesh position={[leftX - 0.12, 1.06, -0.24]}>
          <boxGeometry args={[0.06, 2.18, 0.1]} />
          <meshStandardMaterial color="#d2ccc2" roughness={0.86} />
        </mesh>

        {/* Parapet ring-beam coping caps on top of Back, Left & Right walls */}
        <mesh position={[0, H + 0.035, backZ]} receiveShadow={allowShadows}>
          <boxGeometry args={[W + T * 2 + 0.12, 0.07, T + 0.12]} />
          <meshStandardMaterial color="#4a5565" roughness={0.72} metalness={0.18} />
        </mesh>
        <mesh position={[leftX, H + 0.035, 0]} receiveShadow={allowShadows}>
          <boxGeometry args={[T + 0.12, 0.07, D + T * 2 + 0.12]} />
          <meshStandardMaterial color="#4a5565" roughness={0.72} metalness={0.18} />
        </mesh>
        <mesh position={[rightX, H + 0.035, 0]} receiveShadow={allowShadows}>
          <boxGeometry args={[T + 0.12, 0.07, D + T * 2 + 0.12]} />
          <meshStandardMaterial color="#4a5565" roughness={0.72} metalness={0.18} />
        </mesh>

        {/* Outer perimeter eaves fascia & gutter (strictly outside walls — zero overhead occlusion!) */}
        <mesh position={[0, H + 0.02, backZ - 0.28]} castShadow={allowShadows}>
          <boxGeometry args={[W + T * 2 + 0.72, 0.08, 0.36]} />
          <meshStandardMaterial color="#59351e" roughness={0.72} />
        </mesh>
        <mesh position={[0, H - 0.01, backZ - 0.48]}>
          <boxGeometry args={[W + T * 2 + 0.76, 0.07, 0.08]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.38} />
        </mesh>
        <mesh position={[leftX - 0.28, H + 0.02, 0]} castShadow={allowShadows}>
          <boxGeometry args={[0.36, 0.08, D + T * 2 + 0.6]} />
          <meshStandardMaterial color="#59351e" roughness={0.72} />
        </mesh>
        <mesh position={[rightX + 0.28, H + 0.02, 0]} castShadow={allowShadows}>
          <boxGeometry args={[0.36, 0.08, D + T * 2 + 0.6]} />
          <meshStandardMaterial color="#59351e" roughness={0.72} />
        </mesh>

        {/* Rainwater downpipes at North-East & North-West exterior corners with splash blocks */}
        {[leftX - 0.14, rightX + 0.14].map((dx, i) => (
          <group key={i} position={[dx, 0, backZ - 0.14]}>
            <mesh position={[0, H / 2, 0]}>
              <cylinderGeometry args={[0.042, 0.042, H, 10]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.36} />
            </mesh>
            {[0.65, 1.55, 2.35].map((by) => (
              <mesh key={by} position={[0, by, 0.03]}>
                <boxGeometry args={[0.11, 0.04, 0.08]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.35} />
              </mesh>
            ))}
            <mesh position={[0, 0.02, -0.18]} receiveShadow={allowShadows}>
              <boxGeometry args={[0.24, 0.04, 0.34]} />
              <meshStandardMaterial color="#9c9890" roughness={0.9} />
            </mesh>
          </group>
        ))}

        {/* Interior subtle dual wall power outlets (desk, bed nightstand, kitchen backsplash) */}
        {[
          { pos: [2.85, 0.44, -D / 2 + 0.014] as [number, number, number], rotY: 0 },
          { pos: [-1.96, 0.48, -D / 2 + 0.014] as [number, number, number], rotY: 0 },
          { pos: [-W / 2 + 0.014, 1.14, 1.52] as [number, number, number], rotY: Math.PI / 2 },
        ].map((out, i) => (
          <mesh key={i} position={out.pos} rotation={[0, out.rotY, 0]}>
            <boxGeometry args={[0.12, 0.075, 0.015]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
          </mesh>
        ))}
      </group>

      {/* Interactive Hinged Entrance Door (0.92 m wide x 2.10 m tall) */}
      <EntranceDoor textures={textures} allowShadows={allowShadows} wallX={-W / 2 + 0.02} />

      {/* Grounded Woven Coir Entrance Doormat inside front door */}
      <group position={[-W / 2 + 0.44, 0, -0.78]}>
        <mesh position={[0, 0.007, 0]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.56, 0.014, 0.86]} />
          <meshStandardMaterial color="#3b2f26" roughness={0.96} />
        </mesh>
        <mesh position={[0, 0.0145, 0]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.48, 0.003, 0.78]} />
          <meshStandardMaterial map={textures.mat} bumpMap={textures.matBump} bumpScale={0.02} roughness={0.95} color="#c2a37a" />
        </mesh>
      </group>

      {/* Interactive Light Switch (y = 1.15 m, real residential height) */}
      <group
        position={[-W / 2 + 0.02, 1.15, -0.05]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.unlock();
          soundEngine.playLightSwitch();
          gameStore.toggleLights();
        }}
      >
        <mesh>
          <boxGeometry args={[0.11, 0.14, 0.018]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
        </mesh>
        <mesh position={[-0.022, 0, 0.014]}>
          <boxGeometry args={[0.024, 0.045, 0.014]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0.022, 0, 0.014]}>
          <boxGeometry args={[0.024, 0.045, 0.014]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
      </group>

      {/* Live Analog Wall Clock above nightstand zone */}
      <WallClock position={[-1.96, 2.02, -D / 2 + 0.02]} />

      {/* Indoor Split-AC Unit aligned directly with outside condenser (x=4.76, z=-1.55) */}
      <group position={[W / 2 - 0.12, 2.42, -1.55]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh castShadow={allowShadows}>
          <boxGeometry args={[0.88, 0.28, 0.2]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.36} metalness={0.08} />
        </mesh>
        <mesh position={[0, -0.09, 0.098]}>
          <boxGeometry args={[0.78, 0.045, 0.02]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
        </mesh>
        <mesh position={[0.34, 0.05, 0.102]}>
          <boxGeometry args={[0.055, 0.016, 0.008]} />
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.85} />
        </mesh>
      </group>

      {/* Sleek Brushed-Steel Pedal Waste Bin tucked cleanly at kitchen end */}
      <group position={[-3.22, 0, 0.56]}>
        <mesh position={[0, 0.22, 0]} castShadow={allowShadows}>
          <cylinderGeometry args={[0.135, 0.125, 0.44, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.78} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.445, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.028, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.45} />
        </mesh>
        <mesh position={[0.12, 0.03, 0]}>
          <boxGeometry args={[0.06, 0.02, 0.07]} />
          <meshStandardMaterial color="#1e293b" roughness={0.6} />
        </mesh>
      </group>

      {/* Wall Mirror near Entrance with subtle brushed-brass inner trim (0.60 m x 1.20 m at eye level) */}
      <group position={[-W / 2 + 0.02, 1.45, -1.55]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow={allowShadows}>
          <boxGeometry args={[0.62, 1.22, 0.035]} />
          <meshStandardMaterial map={textures.wood} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <planeGeometry args={[0.55, 1.13]} />
          <meshStandardMaterial color="#d4a017" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.021]}>
          <planeGeometry args={[0.52, 1.1]} />
          <meshStandardMaterial color="#dbeafe" metalness={0.96} roughness={0.04} />
        </mesh>
      </group>

      {/* Framed Chitenge Wall Art on Right Wall with inner cream mat board & brass corner brackets */}
      <group position={[W / 2 - 0.02, 1.55, -0.55]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh castShadow={allowShadows}>
          <boxGeometry args={[1.18, 0.85, 0.036]} />
          <meshStandardMaterial map={textures.wood} roughness={0.54} />
        </mesh>
        <mesh position={[0, 0, 0.019]}>
          <planeGeometry args={[1.08, 0.75]} />
          <meshStandardMaterial color="#f5efe2" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[0.96, 0.63]} />
          <meshStandardMaterial map={textures.chitengeBed} roughness={0.78} />
        </mesh>
        {[
          [-0.565, 0.4],
          [0.565, 0.4],
          [-0.565, -0.4],
          [0.565, -0.4],
        ].map(([bx, by], i) => (
          <mesh key={i} position={[bx, by, 0.02]}>
            <boxGeometry args={[0.06, 0.06, 0.008]} />
            <meshStandardMaterial color="#d4a017" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* === CEILING BOARD (solid from inside/follow views, culled from overhead) === */}
      <group>
        {/* Main gypsum ceiling board facing straight down (-Y), using procedural ceiling texture */}
        <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow={allowShadows}>
          <planeGeometry args={[W, D]} />
          <meshStandardMaterial
            map={textures.ceiling}
            bumpMap={textures.plasterBump}
            bumpScale={0.005}
            roughness={0.9}
            metalness={0.02}
            side={THREE.FrontSide}
          />
        </mesh>

        {/* Ceiling board panel seam grooves (visible only from below) */}
        {[-2.8, -1.4, 0, 1.4, 2.8].map((x) => (
          <mesh key={`cs-x-${x}`} position={[x, H - 0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.022, D]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.95} side={THREE.FrontSide} />
          </mesh>
        ))}
        {[-1.9, 0, 1.9].map((z) => (
          <mesh key={`cs-z-${z}`} position={[0, H - 0.002, z]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W, 0.022]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.95} side={THREE.FrontSide} />
          </mesh>
        ))}

        {/* Subtle structural ceiling beam & perimeter soffit (FrontSide, culled from overhead) */}
        <mesh position={[0, H - 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.24, D]} />
          <meshStandardMaterial color="#dde3ea" roughness={0.88} side={THREE.FrontSide} />
        </mesh>
        <mesh position={[-0.12, H - 0.0225, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[D, 0.045]} />
          <meshStandardMaterial color="#cfd7e2" roughness={0.88} side={THREE.FrontSide} />
        </mesh>
        <mesh position={[0.12, H - 0.0225, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[D, 0.045]} />
          <meshStandardMaterial color="#cfd7e2" roughness={0.88} side={THREE.FrontSide} />
        </mesh>
        <mesh position={[0, H - 0.035, -D / 2 + 0.08]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, 0.16]} />
          <meshStandardMaterial color="#dde3ea" roughness={0.88} side={THREE.FrontSide} />
        </mesh>
        <mesh position={[-W / 2 + 0.08, H - 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.16, D]} />
          <meshStandardMaterial color="#dde3ea" roughness={0.88} side={THREE.FrontSide} />
        </mesh>
        <mesh position={[W / 2 - 0.08, H - 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.16, D]} />
          <meshStandardMaterial color="#dde3ea" roughness={0.88} side={THREE.FrontSide} />
        </mesh>

        {/* Perimeter cornice / crown molding along top inner walls */}
        <mesh position={[0, H - 0.035, -D / 2 + 0.02]}>
          <boxGeometry args={[W, 0.07, 0.04]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
        </mesh>
        <mesh position={[-W / 2 + 0.02, H - 0.035, 0]}>
          <boxGeometry args={[0.04, 0.07, D]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
        </mesh>
        <mesh position={[W / 2 - 0.02, H - 0.035, 0]}>
          <boxGeometry args={[0.04, 0.07, D]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
        </mesh>

        {/* 4 sleek recessed LED ceiling downlight bezels (FrontSide, invisible from overhead) */}
        {[
          [-2.35, -1.9],
          [2.35, -1.9],
          [-2.35, 1.9],
          [2.35, 1.9],
        ].map(([lx, lz], i) => (
          <group key={i} position={[lx, H - 0.004, lz]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <ringGeometry args={[0.065, 0.1, 20]} />
              <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.5} side={THREE.FrontSide} />
            </mesh>
            <mesh position={[0, 0, 0.001]}>
              <circleGeometry args={[0.065, 20]} />
              <meshStandardMaterial color="#fffbeb" emissive="#fde68a" emissiveIntensity={0.6} side={THREE.FrontSide} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Realistic Ceiling Fan */}
      <CeilingFan allowShadows={allowShadows} />
    </group>
  );
};
