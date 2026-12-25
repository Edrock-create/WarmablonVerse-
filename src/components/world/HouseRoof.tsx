import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM_SIZE } from '../../world/roomLayout';
import { gameStore } from '../../store/gameStore';
import { sceneTimer } from '../../utils/sceneTimer';

interface HouseRoofProps {
  allowShadows: boolean;
  roofTex: THREE.CanvasTexture;
}

/**
 * Builds a true rectangular hipped roof BufferGeometry with counter-clockwise
 * outward normals and clean per-slope UV coordinates for terracotta tile textures.
 */
function buildHippedRoofGeometry(
  halfW: number,
  halfD: number,
  ridgeHalfW: number,
  height: number
): THREE.BufferGeometry {
  // Base eaves corners (y = 0)
  const FL = new THREE.Vector3(-halfW, 0, halfD); // Front-Left (South-West)
  const FR = new THREE.Vector3(halfW, 0, halfD); // Front-Right (South-East)
  const BR = new THREE.Vector3(halfW, 0, -halfD); // Back-Right (North-East)
  const BL = new THREE.Vector3(-halfW, 0, -halfD); // Back-Left (North-West)
  // Ridge endpoints (y = height)
  const RL = new THREE.Vector3(-ridgeHalfW, height, 0);
  const RR = new THREE.Vector3(ridgeHalfW, height, 0);

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ua: [number, number], ub: [number, number], uc: [number, number]) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  // South slope (trapezoid: FL, FR, RR, RL) — facing +Z/+Y
  pushTri(FL, FR, RR, [0, 0], [3.2, 0], [2.2, 1.4]);
  pushTri(FL, RR, RL, [0, 0], [2.2, 1.4], [1.0, 1.4]);

  // North slope (trapezoid: BR, BL, RL, RR) — facing -Z/+Y
  pushTri(BR, BL, RL, [0, 0], [3.2, 0], [2.2, 1.4]);
  pushTri(BR, RL, RR, [0, 0], [2.2, 1.4], [1.0, 1.4]);

  // West hip triangle (BL, FL, RL) — facing -X/+Y
  pushTri(BL, FL, RL, [0, 0], [2.6, 0], [1.3, 1.4]);

  // East hip triangle (FR, BR, RR) — facing +X/+Y
  pushTri(FR, BR, RR, [0, 0], [2.6, 0], [1.3, 1.4]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Complete Lusaka hipped terracotta roof + smart cutaway South front wall.
 * - RoofMode 'ON': always shows full closed 4-wall house with pitched roof.
 * - RoofMode 'OFF': always keeps cutaway open for interior view.
 * - RoofMode 'AUTO': open in OVERHEAD & FOLLOW interior views; automatically
 *   closes into a full realistic house when zoomed outside in FREE Orbit.
 */
export const HouseRoof: React.FC<HouseRoofProps> = ({ allowShadows, roofTex }) => {
  const { camera } = useThree();
  const roofGroupRef = useRef<THREE.Group>(null);
  const southWallRef = useRef<THREE.Group>(null);
  const visibleRef = useRef(false);

  const W = ROOM_SIZE.width; // 8.4
  const D = ROOM_SIZE.depth; // 7.6
  const H = ROOM_SIZE.height; // 2.85
  const T = ROOM_SIZE.wallThickness; // 0.2
  const frontZ = D / 2 + T / 2; // +3.9

  const halfW = W / 2 + T + 0.56; // 4.96 overhang
  const halfD = D / 2 + T + 0.56; // 4.56 overhang
  const ridgeHalfW = 1.65;
  const roofH = 1.92;

  const roofGeo = useMemo(
    () => buildHippedRoofGeometry(halfW, halfD, ridgeHalfW, roofH),
    [halfW, halfD, ridgeHalfW, roofH]
  );

  // Precompute hip ridge beam transforms connecting each corner to its ridge endpoint
  const hipBeams = useMemo(() => {
    const corners: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(-halfW, 0, halfD), new THREE.Vector3(-ridgeHalfW, roofH, 0)],
      [new THREE.Vector3(halfW, 0, halfD), new THREE.Vector3(ridgeHalfW, roofH, 0)],
      [new THREE.Vector3(halfW, 0, -halfD), new THREE.Vector3(ridgeHalfW, roofH, 0)],
      [new THREE.Vector3(-halfW, 0, -halfD), new THREE.Vector3(-ridgeHalfW, roofH, 0)],
    ];
    const up = new THREE.Vector3(0, 1, 0);
    return corners.map(([a, b]) => {
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
      const euler = new THREE.Euler().setFromQuaternion(quat);
      return { pos: [mid.x, mid.y + 0.03, mid.z] as [number, number, number], rot: [euler.x, euler.y, euler.z] as [number, number, number], len };
    });
  }, [halfW, halfD, ridgeHalfW, roofH]);

  useEffect(() => {
    return () => {
      roofGeo.dispose();
    };
  }, [roofGeo]);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const mode = gameStore.roofMode;
    let shouldShow = false;

    if (mode === 'ON') {
      shouldShow = true;
    } else if (mode === 'OFF') {
      shouldShow = false;
    } else {
      // AUTO: keep gameplay interior open while inside; close full house outdoors, riding bike, or zoomed out in FREE
      if (gameStore.action === 'RIDING_BIKE' || gameStore.characterPos.x < -4.35) {
        shouldShow = true;
      } else if (gameStore.cameraMode === 'FREE') {
        const distOut = Math.hypot(camera.position.x, camera.position.z);
        shouldShow = distOut > 6.8 || camera.position.y > 4.2;
      } else {
        shouldShow = false;
      }
    }

    if (shouldShow !== visibleRef.current) {
      visibleRef.current = shouldShow;
    }

    // Smooth vertical glide so roof lifts off cleanly rather than jarring 1-frame pop
    const liftY = shouldShow ? 0 : 12;
    if (roofGroupRef.current) {
      roofGroupRef.current.position.y = THREE.MathUtils.damp(
        roofGroupRef.current.position.y,
        H + 0.04 + liftY,
        9.5,
        dt
      );
      roofGroupRef.current.visible = roofGroupRef.current.position.y < H + 8.5;
    }
    if (southWallRef.current) {
      southWallRef.current.visible = shouldShow;
    }
  });

  // Exact slope angle along North/South faces: atan2(roofH, halfD)
  const northSouthSlope = Math.atan2(roofH, halfD);

  return (
    <group name="house-roof-system">
      {/* === FULL HIPPED TERRACOTTA ROOF === */}
      <group ref={roofGroupRef} position={[0, H + 12.04, 0]} visible={false}>
        {/* Soffit under-eaves ceiling slab resting cleanly atop parapet beam */}
        <mesh position={[0, -0.02, 0]} receiveShadow={allowShadows}>
          <boxGeometry args={[halfW * 2, 0.09, halfD * 2]} />
          <meshStandardMaterial color="#4a382c" roughness={0.85} />
        </mesh>

        {/* Continuous slate fascia & rainwater gutter band on all 4 sides */}
        <mesh position={[0, -0.04, halfD + 0.04]}>
          <boxGeometry args={[halfW * 2 + 0.14, 0.12, 0.1]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.38} />
        </mesh>
        <mesh position={[0, -0.04, -halfD - 0.04]}>
          <boxGeometry args={[halfW * 2 + 0.14, 0.12, 0.1]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.38} />
        </mesh>
        <mesh position={[halfW + 0.04, -0.04, 0]}>
          <boxGeometry args={[0.1, 0.12, halfD * 2 + 0.12]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.38} />
        </mesh>
        <mesh position={[-halfW - 0.04, -0.04, 0]}>
          <boxGeometry args={[0.1, 0.12, halfD * 2 + 0.12]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.38} />
        </mesh>

        {/* True rectangular hipped terracotta roof shell */}
        <mesh geometry={roofGeo} castShadow={allowShadows} receiveShadow={allowShadows}>
          <meshStandardMaterial
            map={roofTex}
            color="#ad5134"
            roughness={0.78}
            metalness={0.08}
          />
        </mesh>

        {/* Horizontal center ridge cap beam */}
        <mesh position={[0, roofH + 0.04, 0]} castShadow={allowShadows}>
          <boxGeometry args={[ridgeHalfW * 2 + 0.14, 0.12, 0.24]} />
          <meshStandardMaterial color="#6e2e1b" roughness={0.72} />
        </mesh>

        {/* 4 angled hip flashing ridge caps */}
        {hipBeams.map((hb, i) => (
          <mesh key={i} position={hb.pos} rotation={hb.rot}>
            <boxGeometry args={[0.14, hb.len, 0.14]} />
            <meshStandardMaterial color="#6e2e1b" roughness={0.72} />
          </mesh>
        ))}

        {/* Brick chimney stack cleanly seated on South-West slope above kitchen */}
        <group position={[-2.15, 0.72, 1.95]}>
          <mesh position={[0, 0.52, 0]} castShadow={allowShadows}>
            <boxGeometry args={[0.64, 1.38, 0.64]} />
            <meshStandardMaterial color="#9e6448" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.24, 0]}>
            <boxGeometry args={[0.78, 0.12, 0.78]} />
            <meshStandardMaterial color="#6e655c" roughness={0.86} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.14, 0.16, 0.22, 12]} />
            <meshStandardMaterial color="#3b3532" roughness={0.84} />
          </mesh>
        </group>

        {/* Rooftop Solar PV Array (4 monocrystalline panels facing North sun) */}
        <group position={[-0.35, 0.92, -2.42]} rotation={[-northSouthSlope, 0, 0]}>
          {/* Aluminum mounting rails */}
          {[-0.4, 0.4].map((ry) => (
            <mesh key={ry} position={[0, 0.05, ry]}>
              <boxGeometry args={[3.8, 0.04, 0.06]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
            </mesh>
          ))}
          {[-1.4, -0.46, 0.46, 1.4].map((px) => (
            <group key={px} position={[px, 0.09, 0]}>
              <mesh castShadow={allowShadows}>
                <boxGeometry args={[0.88, 0.04, 1.46]} />
                <meshStandardMaterial color="#172554" metalness={0.62} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.022, 0]}>
                <boxGeometry args={[0.82, 0.008, 1.4]} />
                <meshStandardMaterial color="#1e3a8a" metalness={0.75} roughness={0.15} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Solar Water Heater seated cleanly on North-East slope */}
        <group position={[2.35, 0.87, -2.55]} rotation={[-northSouthSlope, 0, 0]}>
          <mesh>
            <boxGeometry args={[1.28, 0.05, 1.08]} />
            <meshStandardMaterial color="#1e3a5f" metalness={0.65} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.24, -0.58]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.19, 0.19, 1.34, 14]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.72} roughness={0.26} />
          </mesh>
        </group>

        {/* Compact Satellite TV Dish near East hip ridge */}
        <group position={[2.4, 1.38, 1.55]}>
          <mesh position={[0, -0.15, 0]}>
            <cylinderGeometry args={[0.032, 0.038, 0.55, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
          </mesh>
          <group position={[0, 0.16, 0]} rotation={[-0.65, 0.75, 0]}>
            <mesh>
              <cylinderGeometry args={[0.38, 0.08, 0.12, 16]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.42} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.45, 6]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
        </group>

        {/* Plumbing vent stack over bathroom */}
        <mesh position={[3.35, 0.9, 2.35]}>
          <cylinderGeometry args={[0.045, 0.045, 0.8, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.65} metalness={0.25} />
        </mesh>
      </group>

      {/* === SMART FULL SOUTH FRONT WALL (with sliding glass patio window when roof is closed!) === */}
      <group ref={southWallRef} visible={false} name="smart-south-wall">
        {/* Left solid wall section (x: -4.4..-1.35 -> w 3.05, center -2.875) */}
        <mesh position={[-2.875, H / 2, frontZ]} castShadow={allowShadows} receiveShadow={allowShadows}>
          <boxGeometry args={[3.05, H, T]} />
          <meshStandardMaterial color="#ece5d6" roughness={0.92} />
        </mesh>
        {/* Right solid wall section (x: 1.35..4.4 -> w 3.05, center 2.875) */}
        <mesh position={[2.875, H / 2, frontZ]} castShadow={allowShadows} receiveShadow={allowShadows}>
          <boxGeometry args={[3.05, H, T]} />
          <meshStandardMaterial color="#ece5d6" roughness={0.92} />
        </mesh>
        {/* Header beam over sliding glass patio doors (x: -1.35..1.35, y: 2.22..2.85) */}
        <mesh position={[0, 2.535, frontZ]} castShadow={allowShadows}>
          <boxGeometry args={[2.7, 0.63, T]} />
          <meshStandardMaterial color="#ece5d6" roughness={0.92} />
        </mesh>
        {/* Exterior sandstone base weather skirt matching back/side walls */}
        <mesh position={[-2.875, 0.16, frontZ + 0.12]}>
          <boxGeometry args={[3.05, 0.34, 0.06]} />
          <meshStandardMaterial color="#a69d8e" roughness={0.92} />
        </mesh>
        <mesh position={[2.875, 0.16, frontZ + 0.12]}>
          <boxGeometry args={[3.05, 0.34, 0.06]} />
          <meshStandardMaterial color="#a69d8e" roughness={0.92} />
        </mesh>
        {/* South-East & South-West full-height corner pilaster extensions */}
        {[-W / 2 - T / 2 - 0.06, W / 2 + T / 2 + 0.06].map((cx, i) => (
          <mesh key={i} position={[cx, H / 2 + 0.03, frontZ + 0.06]}>
            <boxGeometry args={[0.24, H + 0.06, 0.24]} />
            <meshStandardMaterial color="#cec6b8" roughness={0.86} />
          </mesh>
        ))}
        {/* Sliding glass patio door frame, center divider & warm lintel hood */}
        <mesh position={[0, 2.28, frontZ + 0.14]}>
          <boxGeometry args={[2.98, 0.1, 0.2]} />
          <meshStandardMaterial color="#bfb7aa" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.12, frontZ]}>
          <boxGeometry args={[0.07, 2.16, 0.1]} />
          <meshStandardMaterial color="#3b2f26" roughness={0.55} />
        </mesh>
        <mesh position={[-1.34, 1.12, frontZ]}>
          <boxGeometry args={[0.07, 2.18, 0.16]} />
          <meshStandardMaterial color="#3b2f26" roughness={0.55} />
        </mesh>
        <mesh position={[1.34, 1.12, frontZ]}>
          <boxGeometry args={[0.07, 2.18, 0.16]} />
          <meshStandardMaterial color="#3b2f26" roughness={0.55} />
        </mesh>
        {/* Clear sliding patio door glass */}
        <mesh position={[0, 1.14, frontZ]}>
          <boxGeometry args={[2.64, 2.08, 0.03]} />
          <meshPhysicalMaterial
            color="#bae6fd"
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.12}
            clearcoat={1}
            clearcoatRoughness={0.06}
          />
        </mesh>
        {/* Parapet top beam cap matching Back/Left/Right */}
        <mesh position={[0, H + 0.035, frontZ]}>
          <boxGeometry args={[W + T * 2 + 0.12, 0.07, T + 0.12]} />
          <meshStandardMaterial color="#4a5565" roughness={0.72} metalness={0.18} />
        </mesh>
      </group>
    </group>
  );
};
