import React from 'react';
import * as THREE from 'three';
import type { OutfitPalette } from '../../store/gameStore';

const SKIN_COLOR = '#533521';
const SKIN_WARM = '#5c3b25';
const SKIN_DARK = '#311e12';
const HAIR_COLOR = '#120f0d';
const HAIR_FADE = '#231914';

export interface CharacterRigRefs {
  groupRef: React.RefObject<THREE.Group | null>;
  bodyRef: React.RefObject<THREE.Group | null>;
  hipsRef: React.RefObject<THREE.Group | null>;
  torsoRef: React.RefObject<THREE.Group | null>;
  coreMatRef: React.RefObject<THREE.MeshStandardMaterial | null>;
  leftHipRef: React.RefObject<THREE.Group | null>;
  leftKneeRef: React.RefObject<THREE.Group | null>;
  leftAnkleRef: React.RefObject<THREE.Group | null>;
  rightHipRef: React.RefObject<THREE.Group | null>;
  rightKneeRef: React.RefObject<THREE.Group | null>;
  rightAnkleRef: React.RefObject<THREE.Group | null>;
  leftShoulderRef: React.RefObject<THREE.Group | null>;
  leftElbowRef: React.RefObject<THREE.Group | null>;
  rightShoulderRef: React.RefObject<THREE.Group | null>;
  rightElbowRef: React.RefObject<THREE.Group | null>;
  headRef: React.RefObject<THREE.Group | null>;
  leftLidRef: React.RefObject<THREE.Mesh | null>;
  rightLidRef: React.RefObject<THREE.Mesh | null>;
  raincoatRef: React.RefObject<THREE.Group | null>;
  umbrellaRef: React.RefObject<THREE.Group | null>;
}

interface CharacterRigProps {
  refs: CharacterRigRefs;
  allowShadows: boolean;
  palette: OutfitPalette;
  initialPos: [number, number, number];
}

const Sneaker: React.FC<{ shoe: string; accent: string; allowShadows: boolean; side: -1 | 1 }> = ({
  shoe,
  accent,
  allowShadows,
  side,
}) => (
  <>
    {/* Sculpted athletic upper */}
    <mesh position={[0, -0.008, 0.036]} scale={[0.98, 0.9, 1]} castShadow={allowShadows}>
      <capsuleGeometry args={[0.044, 0.095, 6, 12]} />
      <meshStandardMaterial color={shoe} roughness={0.44} metalness={0.14} />
    </mesh>
    {/* Tapered toe box */}
    <mesh position={[0, -0.018, 0.125]} scale={[0.96, 0.62, 1.24]} castShadow={allowShadows}>
      <sphereGeometry args={[0.048, 14, 10]} />
      <meshStandardMaterial color={shoe} roughness={0.42} metalness={0.16} />
    </mesh>
    {/* Padded ankle collar */}
    <mesh position={[0, 0.016, -0.01]} rotation={[0.18, 0, 0]}>
      <torusGeometry args={[0.04, 0.012, 8, 16]} />
      <meshStandardMaterial color="#1f2937" roughness={0.68} />
    </mesh>
    {/* Reinforced heel counter */}
    <mesh position={[0, -0.004, -0.042]} scale={[0.96, 0.94, 0.66]}>
      <sphereGeometry args={[0.046, 12, 10]} />
      <meshStandardMaterial color="#1e293b" roughness={0.48} metalness={0.15} />
    </mesh>
    {/* Crisp lateral accent stripe */}
    <mesh position={[side * 0.047, -0.012, 0.048]} rotation={[0, side * 0.06, 0]}>
      <boxGeometry args={[0.007, 0.012, 0.112]} />
      <meshStandardMaterial color={accent} roughness={0.38} metalness={0.25} />
    </mesh>
    {/* Tongue & subtle lace ridges */}
    <mesh position={[0, 0.018, 0.064]} rotation={[0.3, 0, 0]}>
      <boxGeometry args={[0.056, 0.012, 0.092]} />
      <meshStandardMaterial color="#cbd5e1" roughness={0.72} />
    </mesh>
    {[0.036, 0.062, 0.088].map((lz) => (
      <mesh key={lz} position={[0, 0.021 - (lz - 0.036) * 0.28, lz]}>
        <boxGeometry args={[0.058, 0.005, 0.009]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.78} />
      </mesh>
    ))}
    {/* Cushioned midsole bevel */}
    <mesh position={[0, -0.035, 0.056]}>
      <boxGeometry args={[0.1, 0.014, 0.236]} />
      <meshStandardMaterial color="#e2e8f0" roughness={0.56} />
    </mesh>
    <mesh position={[0, -0.035, 0.172]} scale={[1.0, 0.52, 0.62]}>
      <sphereGeometry args={[0.049, 10, 8]} />
      <meshStandardMaterial color="#e2e8f0" roughness={0.56} />
    </mesh>
    {/* Dark rubber outsole tread: y=-0.046, height=0.008 -> exact bottom = -0.050 m */}
    <mesh position={[0, -0.046, 0.056]}>
      <boxGeometry args={[0.102, 0.008, 0.238]} />
      <meshStandardMaterial color="#111827" roughness={0.88} />
    </mesh>
    <mesh position={[0, -0.046, 0.172]} scale={[0.98, 0.36, 0.58]}>
      <sphereGeometry args={[0.048, 10, 8]} />
      <meshStandardMaterial color="#111827" roughness={0.88} />
    </mesh>
  </>
);

/**
 * Fully sculpted 1.80 m Zambian male techwear character rig (Warmablon QA Pass v2).
 * Leg invariant: hipsRef = 0.90, hipOffsetY = -0.04, kneeRef = -0.42, ankleRef = -0.39,
 * shoe outsole bottom = -0.050 inside ankleRef -> exact -0.900 m total matching LEG_RIG.
 */
export const CharacterRig: React.FC<CharacterRigProps> = ({
  refs,
  allowShadows,
  palette,
  initialPos,
}) => {
  const { coat, trim, pants, shoe, accent } = palette;

  return (
    <group ref={refs.groupRef} name="playable-character" position={initialPos}>
      <group ref={refs.bodyRef}>
        <group ref={refs.hipsRef} position={[0, 0.9, 0]}>
          {/* Sculpted Pelvis, Athletic Hips & Tactical Belt */}
          <mesh scale={[1.18, 0.72, 0.82]} castShadow={allowShadows}>
            <sphereGeometry args={[0.135, 18, 14]} />
            <meshStandardMaterial color={pants} roughness={0.78} />
          </mesh>
          <mesh position={[-0.085, -0.02, -0.055]} scale={[0.9, 0.95, 0.8]} castShadow={allowShadows}>
            <sphereGeometry args={[0.085, 12, 10]} />
            <meshStandardMaterial color={pants} roughness={0.8} />
          </mesh>
          <mesh position={[0.085, -0.02, -0.055]} scale={[0.9, 0.95, 0.8]} castShadow={allowShadows}>
            <sphereGeometry args={[0.085, 12, 10]} />
            <meshStandardMaterial color={pants} roughness={0.8} />
          </mesh>
          {/* Rounded Belt & Brushed Brass Buckle */}
          <mesh position={[0, 0.068, 0]} scale={[1.05, 1, 0.72]}>
            <cylinderGeometry args={[0.152, 0.156, 0.04, 20]} />
            <meshStandardMaterial color="#0b0d10" metalness={0.35} roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.068, 0.11]}>
            <boxGeometry args={[0.058, 0.042, 0.016]} />
            <meshStandardMaterial color="#eab308" metalness={0.86} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.068, 0.118]}>
            <boxGeometry args={[0.036, 0.024, 0.006]} />
            <meshStandardMaterial color="#0b0d10" metalness={0.5} roughness={0.4} />
          </mesh>

          {/* Left Leg (exact sole bottom = -0.90 m relative to hips) */}
          <group ref={refs.leftHipRef} position={[-0.098, -0.04, 0]}>
            <mesh position={[0, -0.19, 0]} scale={[1.04, 1, 1.08]} castShadow={allowShadows}>
              <capsuleGeometry args={[0.078, 0.27, 8, 16]} />
              <meshStandardMaterial color={pants} roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.18, 0.028]} scale={[0.76, 1.35, 0.72]}>
              <sphereGeometry args={[0.068, 12, 10]} />
              <meshStandardMaterial color={pants} roughness={0.76} />
            </mesh>
            {/* Cargo pocket + flap seam */}
            <mesh position={[-0.072, -0.18, 0.01]}>
              <boxGeometry args={[0.024, 0.13, 0.098]} />
              <meshStandardMaterial color={trim} roughness={0.82} />
            </mesh>
            <mesh position={[-0.085, -0.125, 0.01]}>
              <boxGeometry args={[0.008, 0.018, 0.094]} />
              <meshStandardMaterial color="#2a323e" roughness={0.65} />
            </mesh>
            {/* Articulated knee panel */}
            <mesh position={[0, -0.415, 0.014]} scale={[0.92, 0.86, 0.86]} castShadow={allowShadows}>
              <sphereGeometry args={[0.06, 12, 10]} />
              <meshStandardMaterial color={trim} roughness={0.72} />
            </mesh>

            <group ref={refs.leftKneeRef} position={[0, -0.42, 0]}>
              <mesh position={[0, -0.185, 0]} scale={[0.96, 1, 1.02]} castShadow={allowShadows}>
                <capsuleGeometry args={[0.056, 0.25, 8, 16]} />
                <meshStandardMaterial color={pants} roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.13, -0.026]} scale={[0.82, 1.4, 0.78]}>
                <sphereGeometry args={[0.056, 12, 10]} />
                <meshStandardMaterial color={pants} roughness={0.78} />
              </mesh>
              <mesh position={[0, -0.328, 0]}>
                <cylinderGeometry args={[0.05, 0.044, 0.042, 14]} />
                <meshStandardMaterial color={trim} roughness={0.82} />
              </mesh>
              <mesh position={[0, -0.365, 0]}>
                <cylinderGeometry args={[0.036, 0.039, 0.058, 14]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.54} />
              </mesh>
              <group ref={refs.leftAnkleRef} position={[0, -0.39, 0]}>
                <Sneaker shoe={shoe} accent={accent} allowShadows={allowShadows} side={-1} />
              </group>
            </group>
          </group>

          {/* Right Leg (exact sole bottom = -0.90 m relative to hips) */}
          <group ref={refs.rightHipRef} position={[0.098, -0.04, 0]}>
            <mesh position={[0, -0.19, 0]} scale={[1.04, 1, 1.08]} castShadow={allowShadows}>
              <capsuleGeometry args={[0.078, 0.27, 8, 16]} />
              <meshStandardMaterial color={pants} roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.18, 0.028]} scale={[0.76, 1.35, 0.72]}>
              <sphereGeometry args={[0.068, 12, 10]} />
              <meshStandardMaterial color={pants} roughness={0.76} />
            </mesh>
            <mesh position={[0.072, -0.18, 0.01]}>
              <boxGeometry args={[0.024, 0.13, 0.098]} />
              <meshStandardMaterial color={trim} roughness={0.82} />
            </mesh>
            <mesh position={[0.085, -0.125, 0.01]}>
              <boxGeometry args={[0.008, 0.018, 0.094]} />
              <meshStandardMaterial color="#2a323e" roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.415, 0.014]} scale={[0.92, 0.86, 0.86]} castShadow={allowShadows}>
              <sphereGeometry args={[0.06, 12, 10]} />
              <meshStandardMaterial color={trim} roughness={0.72} />
            </mesh>

            <group ref={refs.rightKneeRef} position={[0, -0.42, 0]}>
              <mesh position={[0, -0.185, 0]} scale={[0.96, 1, 1.02]} castShadow={allowShadows}>
                <capsuleGeometry args={[0.056, 0.25, 8, 16]} />
                <meshStandardMaterial color={pants} roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.13, -0.026]} scale={[0.82, 1.4, 0.78]}>
                <sphereGeometry args={[0.056, 12, 10]} />
                <meshStandardMaterial color={pants} roughness={0.78} />
              </mesh>
              <mesh position={[0, -0.328, 0]}>
                <cylinderGeometry args={[0.05, 0.044, 0.042, 14]} />
                <meshStandardMaterial color={trim} roughness={0.82} />
              </mesh>
              <mesh position={[0, -0.365, 0]}>
                <cylinderGeometry args={[0.036, 0.039, 0.058, 14]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.54} />
              </mesh>
              <group ref={refs.rightAnkleRef} position={[0, -0.39, 0]}>
                <Sneaker shoe={shoe} accent={accent} allowShadows={allowShadows} side={1} />
              </group>
            </group>
          </group>

          {/* Sculpted Athletic Torso & Tailored Techwear Jacket */}
          <group ref={refs.torsoRef} position={[0, 0.07, 0]}>
            <mesh position={[0, 0.16, 0]} scale={[1.08, 1, 0.74]} castShadow={allowShadows}>
              <cylinderGeometry args={[0.16, 0.142, 0.26, 22]} />
              <meshStandardMaterial color={coat} roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.37, 0.005]} scale={[1.1, 1, 0.76]} castShadow={allowShadows}>
              <cylinderGeometry args={[0.195, 0.158, 0.28, 22]} />
              <meshStandardMaterial color={coat} roughness={0.72} />
            </mesh>
            {/* Sculpted pectoral chest plates */}
            <mesh position={[-0.08, 0.39, 0.095]} scale={[1.12, 0.78, 0.7]}>
              <sphereGeometry args={[0.092, 14, 10]} />
              <meshStandardMaterial color={coat} roughness={0.7} />
            </mesh>
            <mesh position={[0.08, 0.39, 0.095]} scale={[1.12, 0.78, 0.7]}>
              <sphereGeometry args={[0.092, 14, 10]} />
              <meshStandardMaterial color={coat} roughness={0.7} />
            </mesh>
            {/* Broadened shoulder yoke + smooth trapezius neck slope */}
            <mesh position={[0, 0.495, -0.005]} scale={[1.45, 0.46, 0.72]} castShadow={allowShadows}>
              <sphereGeometry args={[0.15, 18, 12]} />
              <meshStandardMaterial color={coat} roughness={0.72} />
            </mesh>
            <mesh position={[-0.082, 0.542, -0.014]} rotation={[0.06, 0, -0.34]} scale={[1.05, 0.72, 0.75]}>
              <sphereGeometry args={[0.064, 12, 10]} />
              <meshStandardMaterial color={coat} roughness={0.74} />
            </mesh>
            <mesh position={[0.082, 0.542, -0.014]} rotation={[0.06, 0, 0.34]} scale={[1.05, 0.72, 0.75]}>
              <sphereGeometry args={[0.064, 12, 10]} />
              <meshStandardMaterial color={coat} roughness={0.74} />
            </mesh>
            {/* Upper back panel */}
            <mesh position={[0, 0.42, -0.105]} scale={[1.05, 0.9, 0.35]}>
              <sphereGeometry args={[0.16, 14, 10]} />
              <meshStandardMaterial color={trim} roughness={0.78} />
            </mesh>
            {/* Lower jacket hem */}
            <mesh position={[0, 0.025, -0.015]} scale={[1.12, 1, 0.78]} castShadow={allowShadows}>
              <cylinderGeometry args={[0.155, 0.172, 0.14, 20]} />
              <meshStandardMaterial color={trim} roughness={0.8} />
            </mesh>
            {/* Center metallic zipper & pull tab */}
            <mesh position={[0, 0.25, 0.148]}>
              <boxGeometry args={[0.014, 0.46, 0.012]} />
              <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.482, 0.158]}>
              <boxGeometry args={[0.018, 0.026, 0.008]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
            </mesh>
            {/* Tailored chest harness seam panels */}
            <mesh position={[-0.085, 0.38, 0.146]} rotation={[0.08, 0.12, 0.22]}>
              <boxGeometry args={[0.062, 0.24, 0.018]} />
              <meshStandardMaterial color={trim} roughness={0.74} />
            </mesh>
            <mesh position={[0.085, 0.38, 0.146]} rotation={[0.08, -0.12, -0.22]}>
              <boxGeometry args={[0.062, 0.24, 0.018]} />
              <meshStandardMaterial color={trim} roughness={0.74} />
            </mesh>
            <mesh position={[-0.1, 0.31, 0.156]}>
              <boxGeometry args={[0.048, 0.008, 0.008]} />
              <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[0.1, 0.31, 0.156]}>
              <boxGeometry args={[0.048, 0.008, 0.008]} />
              <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.25} />
            </mesh>
            {/* Subtle collar & piping */}
            <mesh position={[0, 0.548, -0.01]}>
              <cylinderGeometry args={[0.104, 0.132, 0.092, 20, 1, true]} />
              <meshStandardMaterial color={trim} side={THREE.DoubleSide} roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.592, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.104, 0.009, 8, 24]} />
              <meshStandardMaterial color="#1f2937" roughness={0.62} />
            </mesh>

            {/* Recessed Mind / Mood Chest Core (normalized emissive prevents bloom clipping) */}
            <group position={[0, 0.385, 0.165]}>
              <mesh>
                <torusGeometry args={[0.052, 0.011, 10, 28]} />
                <meshStandardMaterial color="#0b0f14" metalness={0.78} roughness={0.26} />
              </mesh>
              <mesh>
                <torusGeometry args={[0.042, 0.007, 10, 26]} />
                <meshStandardMaterial ref={refs.coreMatRef} color={accent} emissive={accent} emissiveIntensity={1.15} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.016, 12, 12]} />
                <meshStandardMaterial color="#f8fafc" emissive={accent} emissiveIntensity={1.45} />
              </mesh>
            </group>

            {/* Owned Waterproof Hooded Raincoat shell (shown outdoors in rain after purchase at Lusaka Mart) */}
            <group ref={refs.raincoatRef} visible={false} name="player-raincoat-shell">
              <mesh position={[0, 0.24, 0]} scale={[1.18, 1, 0.84]}>
                <cylinderGeometry args={[0.205, 0.195, 0.56, 18]} />
                <meshStandardMaterial color="#eab308" roughness={0.22} metalness={0.08} />
              </mesh>
              <mesh position={[0, -0.1, 0]} scale={[1.14, 1, 0.88]}>
                <cylinderGeometry args={[0.19, 0.24, 0.3, 16]} />
                <meshStandardMaterial color="#eab308" roughness={0.24} metalness={0.06} />
              </mesh>
              <mesh position={[0, 0.3, -0.165]}>
                <boxGeometry args={[0.28, 0.04, 0.012]} />
                <meshStandardMaterial color="#f1f5f9" emissive="#cbd5e1" emissiveIntensity={0.45} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.72, -0.02]}>
                <sphereGeometry args={[0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                <meshStandardMaterial color="#eab308" roughness={0.22} metalness={0.08} side={THREE.DoubleSide} />
              </mesh>
            </group>

            {/* Left Arm + Smartwatch */}
            <group ref={refs.leftShoulderRef} position={[-0.245, 0.475, 0]}>
              <mesh scale={[1.05, 1.08, 0.96]} castShadow={allowShadows}>
                <sphereGeometry args={[0.072, 14, 12]} />
                <meshStandardMaterial color={coat} roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.135, 0]} castShadow={allowShadows}>
                <capsuleGeometry args={[0.052, 0.18, 8, 14]} />
                <meshStandardMaterial color={coat} roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.242, 0]}>
                <cylinderGeometry args={[0.056, 0.052, 0.038, 16]} />
                <meshStandardMaterial color={trim} roughness={0.8} />
              </mesh>
              <group ref={refs.leftElbowRef} position={[0, -0.275, 0]}>
                <mesh castShadow={allowShadows}>
                  <sphereGeometry args={[0.044, 12, 10]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.54} />
                </mesh>
                <mesh position={[0, -0.125, 0]} scale={[1.02, 1, 0.95]} castShadow={allowShadows}>
                  <capsuleGeometry args={[0.041, 0.175, 8, 14]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.52} />
                </mesh>
                <mesh position={[0, -0.218, 0]}>
                  <cylinderGeometry args={[0.036, 0.036, 0.022, 14]} />
                  <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.25} />
                </mesh>
                <mesh position={[-0.034, -0.218, 0.004]} rotation={[0, Math.PI / 2, 0]}>
                  <planeGeometry args={[0.024, 0.018]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.85} />
                </mesh>
                <group position={[0, -0.268, 0]}>
                  <mesh scale={[0.92, 1.25, 0.56]} castShadow={allowShadows}>
                    <sphereGeometry args={[0.037, 12, 10]} />
                    <meshStandardMaterial color={SKIN_WARM} roughness={0.52} />
                  </mesh>
                  {[-0.019, -0.0065, 0.0065, 0.019].map((fx, i) => (
                    <mesh
                      key={i}
                      position={[fx, -0.044 + (i === 0 || i === 3 ? 0.005 : 0), 0.008]}
                      rotation={[0.28, 0, 0]}
                    >
                      <capsuleGeometry args={[0.0062, i === 1 || i === 2 ? 0.038 : 0.031, 4, 8]} />
                      <meshStandardMaterial color={SKIN_WARM} roughness={0.52} />
                    </mesh>
                  ))}
                  <mesh position={[0.031, -0.015, 0.016]} rotation={[0.25, 0, -0.68]}>
                    <capsuleGeometry args={[0.0072, 0.027, 4, 8]} />
                    <meshStandardMaterial color={SKIN_WARM} roughness={0.52} />
                  </mesh>
                </group>
              </group>
            </group>

            {/* Right Arm + Framed Zambian Flag Patch + Minimal Wristband */}
            <group ref={refs.rightShoulderRef} position={[0.245, 0.475, 0]}>
              <mesh scale={[1.05, 1.08, 0.96]} castShadow={allowShadows}>
                <sphereGeometry args={[0.072, 14, 12]} />
                <meshStandardMaterial color={coat} roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.135, 0]} castShadow={allowShadows}>
                <capsuleGeometry args={[0.052, 0.18, 8, 14]} />
                <meshStandardMaterial color={coat} roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.242, 0]}>
                <cylinderGeometry args={[0.056, 0.052, 0.038, 16]} />
                <meshStandardMaterial color={trim} roughness={0.8} />
              </mesh>
              <group position={[0.055, -0.1, 0]} rotation={[0, Math.PI / 2, 0]}>
                <mesh position={[0, 0, -0.002]}>
                  <planeGeometry args={[0.068, 0.058]} />
                  <meshStandardMaterial color="#0b0d10" roughness={0.8} />
                </mesh>
                <mesh>
                  <planeGeometry args={[0.06, 0.05]} />
                  <meshStandardMaterial color="#197b30" />
                </mesh>
                <mesh position={[0.018, -0.007, 0.002]}>
                  <planeGeometry args={[0.01, 0.03]} />
                  <meshStandardMaterial color="#de2010" />
                </mesh>
                <mesh position={[0.028, -0.007, 0.002]}>
                  <planeGeometry args={[0.01, 0.03]} />
                  <meshStandardMaterial color="#0b0b0b" />
                </mesh>
                <mesh position={[0.038, -0.007, 0.002]}>
                  <planeGeometry args={[0.01, 0.03]} />
                  <meshStandardMaterial color="#ef7d10" />
                </mesh>
                <mesh position={[0.028, 0.014, 0.0025]}>
                  <planeGeometry args={[0.022, 0.008]} />
                  <meshStandardMaterial color="#f59e0b" />
                </mesh>
              </group>
              <group ref={refs.rightElbowRef} position={[0, -0.275, 0]}>
                <mesh castShadow={allowShadows}>
                  <sphereGeometry args={[0.044, 12, 10]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.54} />
                </mesh>
                <mesh position={[0, -0.125, 0]} scale={[1.02, 1, 0.95]} castShadow={allowShadows}>
                  <capsuleGeometry args={[0.041, 0.175, 8, 14]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.52} />
                </mesh>
                {/* Minimal brushed-gold & accent braided wristband */}
                <mesh position={[0, -0.216, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.036, 0.005, 8, 18]} />
                  <meshStandardMaterial color="#d97706" metalness={0.78} roughness={0.28} />
                </mesh>
                <mesh position={[0, -0.226, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.0355, 0.0038, 6, 18]} />
                  <meshStandardMaterial color={accent} roughness={0.42} />
                </mesh>
                <group position={[0, -0.268, 0]}>
                  <mesh scale={[0.92, 1.25, 0.56]} castShadow={allowShadows}>
                    <sphereGeometry args={[0.037, 12, 10]} />
                    <meshStandardMaterial color={SKIN_WARM} roughness={0.52} />
                  </mesh>
                  {[-0.019, -0.0065, 0.0065, 0.019].map((fx, i) => (
                    <mesh
                      key={i}
                      position={[fx, -0.044 + (i === 0 || i === 3 ? 0.005 : 0), 0.008]}
                      rotation={[0.28, 0, 0]}
                    >
                      <capsuleGeometry args={[0.0062, i === 1 || i === 2 ? 0.038 : 0.031, 4, 8]} />
                      <meshStandardMaterial color={SKIN_WARM} roughness={0.52} />
                    </mesh>
                  ))}
                  <mesh position={[-0.031, -0.015, 0.016]} rotation={[0.25, 0, 0.68]}>
                    <capsuleGeometry args={[0.0072, 0.027, 4, 8]} />
                    <meshStandardMaterial color={SKIN_WARM} roughness={0.52} />
                  </mesh>
                </group>
                {/* Owned Compact Travel Umbrella held upright when outdoors in rain */}
                <group ref={refs.umbrellaRef} position={[0, -0.25, 0.03]} rotation={[1.38, 0, -0.05]} visible={false} name="player-umbrella">
                  <mesh position={[0, -0.03, 0]}>
                    <cylinderGeometry args={[0.015, 0.015, 0.14, 8]} />
                    <meshStandardMaterial color="#5c3a21" roughness={0.62} />
                  </mesh>
                  <mesh position={[0, 0.44, 0]}>
                    <cylinderGeometry args={[0.01, 0.011, 0.88, 8]} />
                    <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
                  </mesh>
                  <mesh position={[0, 0.85, 0]}>
                    <coneGeometry args={[0.58, 0.25, 10, 1, true]} />
                    <meshStandardMaterial color="#0284c7" roughness={0.24} metalness={0.08} side={THREE.DoubleSide} />
                  </mesh>
                  <mesh position={[0, 1.0, 0]}>
                    <cylinderGeometry args={[0.008, 0.014, 0.08, 6]} />
                    <meshStandardMaterial color="#d4a017" metalness={0.88} roughness={0.25} />
                  </mesh>
                </group>
              </group>
            </group>

            {/* Refined Neck, Sculpted Head, Lifelike Eyes & Organic Tapered Hair */}
            <group position={[0, 0.555, 0]}>
              <mesh position={[0, 0.045, 0]} castShadow={allowShadows}>
                <cylinderGeometry args={[0.052, 0.068, 0.125, 18]} />
                <meshStandardMaterial color={SKIN_COLOR} roughness={0.52} />
              </mesh>
              <group ref={refs.headRef} position={[0, 0.155, 0.01]}>
                {/* Cranium */}
                <mesh scale={[0.91, 1.04, 0.98]} castShadow={allowShadows}>
                  <sphereGeometry args={[0.114, 28, 24]} />
                  <meshStandardMaterial color={SKIN_WARM} roughness={0.5} />
                </mesh>
                {/* Smooth tapered jawline & chin */}
                <mesh position={[0, -0.056, 0.024]} scale={[0.8, 0.72, 0.84]}>
                  <sphereGeometry args={[0.086, 18, 14]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.52} />
                </mesh>
                {/* Subtle cheekbones */}
                <mesh position={[-0.052, -0.006, 0.082]} scale={[0.92, 0.62, 0.68]}>
                  <sphereGeometry args={[0.032, 12, 10]} />
                  <meshStandardMaterial color={SKIN_WARM} roughness={0.48} />
                </mesh>
                <mesh position={[0.052, -0.006, 0.082]} scale={[0.92, 0.62, 0.68]}>
                  <sphereGeometry args={[0.032, 12, 10]} />
                  <meshStandardMaterial color={SKIN_WARM} roughness={0.48} />
                </mesh>
                {/* Soft brow ridge */}
                <mesh position={[0, 0.037, 0.091]} scale={[1.12, 0.3, 0.44]}>
                  <sphereGeometry args={[0.058, 14, 10]} />
                  <meshStandardMaterial color={SKIN_COLOR} roughness={0.52} />
                </mesh>
                {/* Sculpted ears */}
                {[-0.104, 0.104].map((ex, i) => (
                  <group key={i} position={[ex, 0.004, -0.006]}>
                    <mesh scale={[0.4, 1.12, 0.72]}>
                      <sphereGeometry args={[0.025, 12, 10]} />
                      <meshStandardMaterial color={SKIN_COLOR} roughness={0.54} />
                    </mesh>
                    <mesh position={[ex < 0 ? -0.005 : 0.005, 0, 0.002]} scale={[0.28, 0.74, 0.42]}>
                      <sphereGeometry args={[0.017, 8, 8]} />
                      <meshStandardMaterial color={SKIN_DARK} roughness={0.68} />
                    </mesh>
                  </group>
                ))}
                {/* Refined arched eyebrows */}
                <mesh position={[-0.035, 0.04, 0.104]} rotation={[0.08, -0.18, 0.09]}>
                  <capsuleGeometry args={[0.004, 0.027, 4, 8]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.88} />
                </mesh>
                <mesh position={[0.035, 0.04, 0.104]} rotation={[0.08, 0.18, -0.09]}>
                  <capsuleGeometry args={[0.004, 0.027, 4, 8]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.88} />
                </mesh>
                {/* Lifelike eyes with subtle upper/lower lid contour */}
                {[-0.034, 0.034].map((ex, i) => (
                  <group key={i} position={[ex, 0.019, 0.1]}>
                    <mesh scale={[1.18, 0.78, 0.48]}>
                      <sphereGeometry args={[0.0128, 12, 10]} />
                      <meshStandardMaterial color="#f1f5f9" roughness={0.18} />
                    </mesh>
                    <mesh position={[0, 0, 0.0052]}>
                      <sphereGeometry args={[0.0076, 10, 10]} />
                      <meshStandardMaterial color="#2b1b12" roughness={0.14} />
                    </mesh>
                    <mesh position={[0, 0, 0.0078]}>
                      <sphereGeometry args={[0.0045, 8, 8]} />
                      <meshStandardMaterial color="#09090b" roughness={0.08} />
                    </mesh>
                    <mesh position={[0.0028, 0.0028, 0.0104]}>
                      <sphereGeometry args={[0.0016, 6, 6]} />
                      <meshBasicMaterial color="#ffffff" />
                    </mesh>
                    {/* Subtle lower lid crease */}
                    <mesh position={[0, -0.0082, 0.0045]} scale={[1.18, 0.16, 0.46]}>
                      <sphereGeometry args={[0.0128, 10, 6]} />
                      <meshStandardMaterial color={SKIN_DARK} roughness={0.6} />
                    </mesh>
                    {/* Animated upper eyelid */}
                    <mesh
                      ref={i === 0 ? refs.leftLidRef : refs.rightLidRef}
                      position={[0, 0.0065, 0.0058]}
                      scale={[1.24, 0.1, 0.58]}
                    >
                      <sphereGeometry args={[0.0132, 10, 8]} />
                      <meshStandardMaterial color={SKIN_DARK} roughness={0.58} />
                    </mesh>
                  </group>
                ))}
                {/* Seamless nose bridge & tip */}
                <group position={[0, -0.01, 0.109]}>
                  <mesh position={[0, 0.018, -0.004]} rotation={[0.24, 0, 0]} scale={[0.66, 1.1, 0.78]}>
                    <capsuleGeometry args={[0.0105, 0.028, 6, 10]} />
                    <meshStandardMaterial color={SKIN_WARM} roughness={0.5} />
                  </mesh>
                  <mesh position={[0, -0.009, 0.005]} scale={[1.08, 0.7, 0.86]}>
                    <sphereGeometry args={[0.0125, 10, 8]} />
                    <meshStandardMaterial color={SKIN_WARM} roughness={0.48} />
                  </mesh>
                  <mesh position={[-0.0105, -0.013, 0.002]}>
                    <sphereGeometry args={[0.0065, 8, 8]} />
                    <meshStandardMaterial color={SKIN_DARK} roughness={0.66} />
                  </mesh>
                  <mesh position={[0.0105, -0.013, 0.002]}>
                    <sphereGeometry args={[0.0065, 8, 8]} />
                    <meshStandardMaterial color={SKIN_DARK} roughness={0.66} />
                  </mesh>
                </group>
                {/* Natural sculpted lips */}
                <mesh position={[0, -0.05, 0.102]} scale={[1.48, 0.36, 0.52]}>
                  <sphereGeometry args={[0.0155, 12, 8]} />
                  <meshStandardMaterial color="#5c2f22" roughness={0.48} />
                </mesh>
                <mesh position={[0, -0.058, 0.1]} scale={[1.38, 0.42, 0.56]}>
                  <sphereGeometry args={[0.015, 12, 8]} />
                  <meshStandardMaterial color="#6e3829" roughness={0.45} />
                </mesh>
                {/* Clean contoured jawline beard / stubble */}
                <mesh position={[0, -0.082, 0.056]} scale={[0.96, 0.36, 0.78]}>
                  <sphereGeometry args={[0.054, 14, 10]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.94} />
                </mesh>
                <mesh position={[0, -0.064, 0.072]} scale={[0.98, 0.24, 0.62]}>
                  <torusGeometry args={[0.052, 0.012, 8, 18, Math.PI]} />
                  <meshStandardMaterial color={HAIR_FADE} roughness={0.94} />
                </mesh>
                {/* Subtle mustache strip */}
                <mesh position={[0, -0.04, 0.103]} rotation={[0.12, 0, Math.PI / 2]} scale={[0.6, 1, 0.5]}>
                  <capsuleGeometry args={[0.0055, 0.036, 4, 8]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.92} />
                </mesh>
                {/* Organic tapered haircut: smooth crown + soft fade back + curved flush sideburns */}
                <mesh position={[0, 0.05, -0.012]} scale={[0.94, 0.9, 1.0]} castShadow={allowShadows}>
                  <sphereGeometry args={[0.117, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.92} />
                </mesh>
                {/* Slightly raised sculpted top crown */}
                <mesh position={[0, 0.094, 0.008]} scale={[0.92, 0.42, 0.98]} castShadow={allowShadows}>
                  <sphereGeometry args={[0.095, 22, 14]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.9} />
                </mesh>
                {/* Soft low-fade taper wrapping lower back of skull */}
                <mesh position={[0, 0.02, -0.044]} scale={[0.91, 0.72, 0.78]}>
                  <sphereGeometry args={[0.098, 20, 14]} />
                  <meshStandardMaterial color={HAIR_FADE} roughness={0.94} />
                </mesh>
                {/* Crisp forehead hairline edge */}
                <mesh position={[0, 0.072, 0.082]} rotation={[0.42, 0, Math.PI / 2]} scale={[0.45, 1, 0.52]}>
                  <capsuleGeometry args={[0.014, 0.112, 6, 12]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.92} />
                </mesh>
                {/* Curved flush sideburn tapers hugging cheeks */}
                <mesh position={[-0.088, 0.006, 0.028]} rotation={[0.18, 0.18, 0.14]} scale={[0.56, 1, 0.8]}>
                  <capsuleGeometry args={[0.012, 0.054, 6, 10]} />
                  <meshStandardMaterial color={HAIR_FADE} roughness={0.92} />
                </mesh>
                <mesh position={[0.088, 0.006, 0.028]} rotation={[0.18, -0.18, -0.14]} scale={[0.56, 1, 0.8]}>
                  <capsuleGeometry args={[0.012, 0.054, 6, 10]} />
                  <meshStandardMaterial color={HAIR_FADE} roughness={0.92} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
