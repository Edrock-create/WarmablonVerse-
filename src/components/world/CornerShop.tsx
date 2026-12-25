import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { gameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import { sceneTimer } from '../../utils/sceneTimer';

/** Generates crisp procedural signboard CanvasTexture for Lusaka Mart Corner Shop */
function createShopSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LUSAKA MART', 256, 48);

  ctx.fillStyle = '#fde68a';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('GOODS · FRESH FOOD · SERVICES', 256, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Interactive neighborhood corner shop sitting on the West sidewalk across the paved street.
 * Clicking anywhere on the shop counter, awning, or clerk opens the Goods & Services Shop panel.
 */
export const CornerShop: React.FC<{ allowShadows: boolean }> = ({ allowShadows }) => {
  const signTex = useMemo(() => createShopSignTexture(), []);
  const clerkHeadRef = useRef<THREE.Mesh>(null);
  const lanternMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lanternLightRef = useRef<THREE.PointLight>(null);
  const innerMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useEffect(() => {
    return () => {
      signTex.dispose();
    };
  }, [signTex]);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const t = sceneTimer.getElapsed();
    const lit = gameStore.weather.lightsNeeded;

    if (clerkHeadRef.current) {
      clerkHeadRef.current.rotation.y = Math.sin(t * 0.9) * 0.25;
      clerkHeadRef.current.rotation.x = Math.sin(t * 1.6) * 0.05;
    }
    if (lanternMatRef.current) {
      lanternMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        lanternMatRef.current.emissiveIntensity,
        lit ? 2.2 : 0.35,
        2.6,
        dt
      );
    }
    if (lanternLightRef.current) {
      lanternLightRef.current.intensity = THREE.MathUtils.damp(
        lanternLightRef.current.intensity,
        lit ? 4.2 : 0.5,
        2.6,
        dt
      );
    }
    if (innerMatRef.current) {
      innerMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        innerMatRef.current.emissiveIntensity,
        lit ? 0.65 : 0.14,
        2.6,
        dt
      );
    }
  });

  const handleOpenShop = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    soundEngine.unlock();
    gameStore.openShop();
  };

  return (
    <group
      position={[-24.5, -0.04, 6.8]}
      name="corner-shop-lusaka-mart"
      onClick={handleOpenShop}
    >
      {/* Concrete plinth foundation extending into apron */}
      <mesh position={[0.45, 0.08, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[5.4, 0.18, 7.2]} />
        <meshStandardMaterial color="#8f8a80" roughness={0.92} />
      </mesh>

      {/* Main shop masonry building */}
      <mesh position={[-0.35, 1.78, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
        <boxGeometry args={[3.9, 3.25, 6.5]} />
        <meshStandardMaterial color="#efe5d1" roughness={0.86} />
      </mesh>

      {/* Emerald accent base wainscoting */}
      <mesh position={[-0.35, 0.58, 0]}>
        <boxGeometry args={[3.96, 0.9, 6.56]} />
        <meshStandardMaterial color="#065f46" roughness={0.78} />
      </mesh>

      {/* Parapet roof cap & fascia */}
      <mesh position={[-0.35, 3.48, 0]} castShadow={allowShadows}>
        <boxGeometry args={[4.2, 0.24, 6.8]} />
        <meshStandardMaterial color="#475569" roughness={0.72} />
      </mesh>

      {/* Illuminated Signboard facing the street (+X) */}
      <mesh position={[1.76, 3.38, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[5.4, 1.15, 0.16]} />
        <meshStandardMaterial color="#064e3b" roughness={0.6} />
      </mesh>
      <mesh position={[1.86, 3.38, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[5.2, 1.04]} />
        <meshStandardMaterial
          map={signTex}
          emissive="#fef3c7"
          emissiveMap={signTex}
          emissiveIntensity={0.45}
          roughness={0.45}
        />
      </mesh>

      {/* Striped waterproof awning overhanging the sidewalk */}
      {Array.from({ length: 8 }).map((_, i) => {
        const zOff = -2.8 + i * 0.8;
        const stripeCol = i % 2 === 0 ? '#047857' : '#f8fafc';
        return (
          <mesh
            key={i}
            position={[2.35, 2.48, zOff]}
            rotation={[0, 0, -0.32]}
            castShadow={allowShadows}
          >
            <boxGeometry args={[1.95, 0.08, 0.78]} />
            <meshStandardMaterial color={stripeCol} roughness={0.55} />
          </mesh>
        );
      })}
      {/* Awning support steel posts */}
      {[-3.0, 3.0].map((pz) => (
        <mesh key={pz} position={[3.15, 1.16, pz]}>
          <cylinderGeometry args={[0.04, 0.04, 2.25, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.32} />
        </mesh>
      ))}

      {/* Warm lit recessed interior storefront bay */}
      <mesh position={[1.61, 1.62, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[4.8, 2.15]} />
        <meshStandardMaterial
          ref={innerMatRef}
          color="#fef3c7"
          emissive="#fbbf24"
          emissiveIntensity={0.14}
          roughness={0.85}
        />
      </mesh>

      {/* Goods shelves inside window display */}
      {[0.92, 1.48, 2.02].map((sy, r) => (
        <group key={r} position={[1.64, sy, 0]}>
          <mesh>
            <boxGeometry args={[0.14, 0.04, 4.4]} />
            <meshStandardMaterial color="#78350f" roughness={0.76} />
          </mesh>
          {[-1.7, -1.15, -0.6, 0.55, 1.1, 1.65].map((gz, c) => (
            <mesh key={c} position={[0.06, 0.14, gz]}>
              <boxGeometry args={[0.12, 0.24, 0.22]} />
              <meshStandardMaterial
                color={['#ef4444', '#f59e0b', '#0284c7', '#16a34a', '#a855f7', '#eab308'][(r + c) % 6]}
                roughness={0.55}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Wooden Service Counter facing sidewalk */}
      <mesh position={[2.22, 0.58, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
        <boxGeometry args={[0.72, 1.02, 4.8]} />
        <meshStandardMaterial color="#7c4a26" roughness={0.72} />
      </mesh>
      <mesh position={[2.25, 1.1, 0]}>
        <boxGeometry args={[0.84, 0.07, 4.94]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.42} />
      </mesh>
      {/* Brass service bell & POS terminal on counter */}
      <mesh position={[2.32, 1.18, -0.55]}>
        <sphereGeometry args={[0.075, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#d4a017" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[2.22, 1.24, 0.72]}>
        <boxGeometry args={[0.22, 0.22, 0.28]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Friendly animated Shopkeeper NPC standing behind the counter */}
      <group position={[1.82, 0.12, 0]}>
        <mesh position={[0, 1.06, 0]}>
          <boxGeometry args={[0.3, 0.52, 0.34]} />
          <meshStandardMaterial color="#059669" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.48, 0]} ref={clerkHeadRef}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshStandardMaterial color="#5c3824" roughness={0.66} />
        </mesh>
        <mesh position={[0, 1.56, 0]}>
          <sphereGeometry args={[0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color="#0f172a" roughness={0.8} />
        </mesh>
      </group>

      {/* Sidewalk Cold Drinks Cooler */}
      <group position={[2.0, 0.14, 2.75]}>
        <mesh position={[0, 0.88, 0]} castShadow={allowShadows}>
          <boxGeometry args={[0.72, 1.76, 0.82]} />
          <meshStandardMaterial color="#0284c7" roughness={0.38} metalness={0.22} />
        </mesh>
        <mesh position={[0.37, 0.96, 0]}>
          <boxGeometry args={[0.02, 1.25, 0.66]} />
          <meshStandardMaterial color="#bae6fd" emissive="#7dd3fc" emissiveIntensity={0.45} roughness={0.18} />
        </mesh>
      </group>

      {/* Fresh Produce Crates beside counter */}
      {[-2.5, -1.85].map((cz, idx) => (
        <group key={cz} position={[2.55, 0.16, cz]}>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[0.56, 0.34, 0.52]} />
            <meshStandardMaterial color="#854d0e" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <sphereGeometry args={[0.16, 8, 6]} />
            <meshStandardMaterial color={idx === 0 ? '#f97316' : '#84cc16'} roughness={0.68} />
          </mesh>
        </group>
      ))}

      {/* Hanging warm porch lantern turning bright at dusk/rain */}
      <mesh position={[2.6, 2.2, 0]}>
        <sphereGeometry args={[0.11, 10, 8]} />
        <meshStandardMaterial
          ref={lanternMatRef}
          color="#fef3c7"
          emissive="#f59e0b"
          emissiveIntensity={0.35}
        />
      </mesh>
      <pointLight
        ref={lanternLightRef}
        position={[2.8, 2.0, 0]}
        color="#fde68a"
        intensity={0.5}
        distance={11}
        decay={2}
      />
    </group>
  );
};
