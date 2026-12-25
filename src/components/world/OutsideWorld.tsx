import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createOutsideTextures, type OutsideTextureSet } from '../../world/outsideTextures';
import { gameStore } from '../../store/gameStore';
import { sceneTimer } from '../../utils/sceneTimer';
import { HouseRoof } from './HouseRoof';
import { WorldLife } from './WorldLife';
import { CornerShop } from './CornerShop';

interface OutsideWorldProps {
  allowShadows: boolean;
}

/** Deterministic PRNG for repeatable, clean neighborhood placement */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Shared ground elevation function.
 * Flat plateau around the studio, garden compound, and West road;
 * rises smoothly into rolling Lusaka hills toward the horizon.
 */
export function terrainHeightAt(x: number, z: number): number {
  const base = -0.05;
  // Keep road corridor completely flat along x = -17.2 +/- 5.5
  const roadDist = Math.abs(x - -17.2);
  const roadFlat = THREE.MathUtils.smoothstep(roadDist, 5.2, 13.5);
  // Keep main neighborhood block flat inside radius 24
  const radial = Math.hypot(x, z);
  const hillMask = THREE.MathUtils.smoothstep(radial, 24, 52) * roadFlat;
  if (hillMask <= 0.001) return base;

  const wave =
    Math.sin(x * 0.055 + 0.6) * Math.cos(z * 0.05 - 0.3) * 4.4 +
    Math.sin((x + z) * 0.032) * 2.6 +
    Math.cos(x * 0.11 - z * 0.09) * 1.1;
  return base + Math.max(0, wave + 2.4) * hillMask;
}

/** Reusable module-level helpers (zero GC inside useFrame) */
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _skyDayTop = new THREE.Color('#3b82c4');
const _skyDayMid = new THREE.Color('#8ec5e8');
const _skyDayHorizon = new THREE.Color('#e8e4d8');
const _skyGoldenTop = new THREE.Color('#3d5a8a');
const _skyGoldenMid = new THREE.Color('#c87b58');
const _skyGoldenHorizon = new THREE.Color('#f4b47c');
const _skyDawnTop = new THREE.Color('#2c436e');
const _skyDawnMid = new THREE.Color('#877ca8');
const _skyDawnHorizon = new THREE.Color('#eab396');
const _skyOvercastTop = new THREE.Color('#5a6778');
const _skyOvercastMid = new THREE.Color('#8794a4');
const _skyOvercastHorizon = new THREE.Color('#b6bec7');
const _skyRainTop = new THREE.Color('#333e4d');
const _skyRainMid = new THREE.Color('#526072');
const _skyRainHorizon = new THREE.Color('#778392');
const _skyNightTop = new THREE.Color('#060c1a');
const _skyNightMid = new THREE.Color('#101d38');
const _skyNightHorizon = new THREE.Color('#1f2c42');
const _tmpSkyTop = new THREE.Color();
const _tmpSkyMid = new THREE.Color();
const _tmpSkyHor = new THREE.Color();

/** Dynamic gradient sky dome with Sun, Moon, Stars, drifting Clouds & circling Birds */
const SkyAtmosphere: React.FC = () => {
  const skyMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: _skyDayTop.clone() },
        uMid: { value: _skyDayMid.clone() },
        uHorizon: { value: _skyDayHorizon.clone() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
          col = mix(col, uTop, smoothstep(0.28, 0.92, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  const starGeo = useMemo(() => {
    const rand = seededRandom(7129);
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(0.18 + rand() * 0.8);
      const r = 108;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const starMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: '#e2e8f0',
        size: 0.75,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    []
  );

  const cloudData = useMemo(
    () => [
      { x: -34, y: 24, z: -48, scale: 1.5, speed: 0.65 },
      { x: -4, y: 27, z: -56, scale: 1.8, speed: 0.48 },
      { x: 28, y: 23, z: -44, scale: 1.35, speed: 0.72 },
      { x: 52, y: 28, z: -18, scale: 1.6, speed: 0.52 },
      { x: -56, y: 25, z: -10, scale: 1.7, speed: 0.58 },
      { x: -20, y: 31, z: -72, scale: 2.0, speed: 0.42 },
      { x: 18, y: 29, z: -66, scale: 1.65, speed: 0.5 },
    ],
    []
  );

  const cloudRefs = useRef<Array<THREE.Group | null>>([]);
  const cloudMats = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.96,
        metalness: 0,
        transparent: true,
        opacity: 0.9,
      }),
    []
  );
  const sunRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Group>(null);
  const birdRefs = useRef<Array<THREE.Group | null>>([]);

  const birdSpecs = useMemo(
    () => [
      { radius: 18, height: 10.5, speed: 0.28, phase: 0.2, cx: -2, cz: -14 },
      { radius: 22, height: 12.2, speed: 0.24, phase: 1.5, cx: 4, cz: -18 },
      { radius: 16, height: 9.4, speed: 0.31, phase: 2.7, cx: -8, cz: -12 },
      { radius: 25, height: 13.8, speed: 0.21, phase: 3.9, cx: 10, cz: -20 },
      { radius: 20, height: 11.2, speed: 0.26, phase: 4.8, cx: -14, cz: -16 },
      { radius: 15, height: 8.8, speed: 0.34, phase: 5.7, cx: 1, cz: -10 },
    ],
    []
  );

  useEffect(() => {
    return () => {
      skyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      cloudMats.dispose();
    };
  }, [skyMat, starGeo, starMat, cloudMats]);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const t = sceneTimer.getElapsed();
    const w = gameStore.weather;
    const isDay = !w.lightsNeeded;
    const lerpA = 1 - Math.exp(-2.4 * dt);

    // Choose base palette from real-time day phase
    if (w.dayPhase === 'DAWN') {
      _tmpSkyTop.copy(_skyDawnTop);
      _tmpSkyMid.copy(_skyDawnMid);
      _tmpSkyHor.copy(_skyDawnHorizon);
    } else if (w.dayPhase === 'GOLDEN' || w.dayPhase === 'DUSK') {
      _tmpSkyTop.copy(_skyGoldenTop);
      _tmpSkyMid.copy(_skyGoldenMid);
      _tmpSkyHor.copy(_skyGoldenHorizon);
    } else if (w.dayPhase === 'NIGHT') {
      _tmpSkyTop.copy(_skyNightTop);
      _tmpSkyMid.copy(_skyNightMid);
      _tmpSkyHor.copy(_skyNightHorizon);
    } else {
      _tmpSkyTop.copy(_skyDayTop);
      _tmpSkyMid.copy(_skyDayMid);
      _tmpSkyHor.copy(_skyDayHorizon);
    }

    // Blend smoothly toward overcast or rain palettes when weather demands it
    if (w.condition === 'RAIN') {
      const m = w.dayPhase === 'NIGHT' ? 0.35 : 0.85;
      _tmpSkyTop.lerp(_skyRainTop, m);
      _tmpSkyMid.lerp(_skyRainMid, m);
      _tmpSkyHor.lerp(_skyRainHorizon, m);
    } else if (w.condition === 'OVERCAST') {
      const m = w.dayPhase === 'NIGHT' ? 0.25 : 0.72;
      _tmpSkyTop.lerp(_skyOvercastTop, m);
      _tmpSkyMid.lerp(_skyOvercastMid, m);
      _tmpSkyHor.lerp(_skyOvercastHorizon, m);
    }

    skyMat.uniforms.uTop.value.lerp(_tmpSkyTop, lerpA);
    skyMat.uniforms.uMid.value.lerp(_tmpSkyMid, lerpA);
    skyMat.uniforms.uHorizon.value.lerp(_tmpSkyHor, lerpA);

    const starTarget = w.dayPhase === 'NIGHT' && w.condition !== 'RAIN' && w.condition !== 'OVERCAST' ? 0.92 : w.dayPhase === 'DUSK' ? 0.32 : 0;
    starMat.opacity = THREE.MathUtils.damp(starMat.opacity, starTarget, 2.2, dt);

    const cloudCol = w.condition === 'RAIN' ? '#64748b' : w.condition === 'OVERCAST' ? '#cbd5e1' : isDay ? '#f8fafc' : '#24324c';
    const cloudOp = w.condition === 'RAIN' ? 0.94 : w.condition === 'OVERCAST' ? 0.96 : isDay ? 0.88 : 0.34;
    cloudMats.color.lerp(_color.set(cloudCol), lerpA);
    cloudMats.opacity = THREE.MathUtils.damp(cloudMats.opacity, cloudOp, 2.2, dt);

    // Move sun along a realistic East -> West solar arc based on real-time hour
    const arcT = THREE.MathUtils.clamp((w.hourFloat - 6) / 12.5, -0.25, 1.25);
    const sunX = 76 - arcT * 152;
    const sunY = Math.sin(w.sunElevationRad) * 58;
    if (sunRef.current) {
      sunRef.current.position.x = THREE.MathUtils.damp(sunRef.current.position.x, sunX, 1.5, dt);
      sunRef.current.position.y = THREE.MathUtils.damp(sunRef.current.position.y, sunY, 1.8, dt);
      sunRef.current.visible = w.sunElevationRad > -0.15 && w.condition !== 'RAIN';
    }
    if (moonRef.current) {
      const moonTargetY = w.sunElevationRad < 0.05 ? 28 + Math.abs(w.sunElevationRad) * 24 : -22;
      moonRef.current.position.y = THREE.MathUtils.damp(moonRef.current.position.y, moonTargetY, 1.8, dt);
      moonRef.current.visible = moonRef.current.position.y > -8 && w.condition !== 'RAIN';
    }

    // Wind-driven cloud drift
    const windMult = Math.max(0.55, w.windKmh / 9);
    for (let i = 0; i < cloudData.length; i++) {
      const grp = cloudRefs.current[i];
      if (!grp) continue;
      grp.position.x += cloudData[i].speed * windMult * dt;
      if (grp.position.x > 78) grp.position.x = -78;
    }

    // Gentle soaring birds (daytime clear/cloudy, roost in rain or night)
    const showBirds = isDay && !w.isRaining;
    for (let i = 0; i < birdSpecs.length; i++) {
      const b = birdRefs.current[i];
      if (!b) continue;
      b.visible = showBirds;
      if (!showBirds) continue;
      const spec = birdSpecs[i];
      const ang = t * spec.speed + spec.phase;
      const x = spec.cx + Math.cos(ang) * spec.radius;
      const z = spec.cz + Math.sin(ang) * spec.radius;
      const y = spec.height + Math.sin(t * 0.9 + spec.phase) * 0.65;
      b.position.set(x, y, z);
      b.rotation.y = -ang;
      const flap = Math.sin(t * 7.2 + spec.phase * 2) * 0.36;
      if (b.children[0]) b.children[0].rotation.z = flap;
      if (b.children[1]) b.children[1].rotation.z = -flap;
    }
  });

  return (
    <group name="sky-atmosphere">
      <mesh material={skyMat} frustumCulled={false}>
        <sphereGeometry args={[124, 24, 16]} />
      </mesh>

      <points geometry={starGeo} material={starMat} />

      {/* Warm daytime sun */}
      <mesh ref={sunRef} position={[26, 34, -76]}>
        <sphereGeometry args={[4.2, 20, 16]} />
        <meshBasicMaterial color="#fff7d6" />
      </mesh>

      {/* Evening moon */}
      <group ref={moonRef} position={[-24, -22, -74]}>
        <mesh>
          <sphereGeometry args={[2.8, 18, 14]} />
          <meshBasicMaterial color="#f1f5f9" />
        </mesh>
      </group>

      {/* Layered drifting 3D clouds */}
      {cloudData.map((c, i) => (
        <group
          key={i}
          ref={(el) => {
            cloudRefs.current[i] = el;
          }}
          position={[c.x, c.y, c.z]}
          scale={c.scale}
        >
          <mesh position={[0, 0, 0]} material={cloudMats}>
            <sphereGeometry args={[3.4, 12, 10]} />
          </mesh>
          <mesh position={[-3.0, -0.5, 0.4]} material={cloudMats}>
            <sphereGeometry args={[2.5, 10, 8]} />
          </mesh>
          <mesh position={[3.2, -0.6, -0.2]} material={cloudMats}>
            <sphereGeometry args={[2.7, 10, 8]} />
          </mesh>
          <mesh position={[1.4, 1.3, 0.3]} material={cloudMats}>
            <sphereGeometry args={[2.2, 10, 8]} />
          </mesh>
          <mesh position={[-1.5, 1.0, -0.3]} material={cloudMats}>
            <sphereGeometry args={[2.0, 10, 8]} />
          </mesh>
        </group>
      ))}

      {/* Soaring silhouette birds */}
      {birdSpecs.map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            birdRefs.current[i] = el;
          }}
        >
          <mesh position={[-0.24, 0, 0]}>
            <boxGeometry args={[0.48, 0.03, 0.14]} />
            <meshBasicMaterial color="#1f2937" />
          </mesh>
          <mesh position={[0.24, 0, 0]}>
            <boxGeometry args={[0.48, 0.03, 0.14]} />
            <meshBasicMaterial color="#1f2937" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Continuous rolling terrain extending smoothly to the horizon fog */
const RollingTerrain: React.FC<{ textures: OutsideTextureSet; allowShadows: boolean }> = ({
  textures,
  allowShadows,
}) => {
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(168, 168, 72, 72);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, terrainHeightAt(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
    };
  }, [terrainGeo]);

  return (
    <mesh geometry={terrainGeo} receiveShadow={allowShadows} name="outside-terrain">
      <meshStandardMaterial
        map={textures.grass}
        color="#c6d0a6"
        roughness={0.96}
        metalness={0}
      />
    </mesh>
  );
};

/** Composite flat-top Acacia or blooming purple Jacaranda tree */
const HeroTree: React.FC<{
  position: [number, number, number];
  variant: 'acacia' | 'jacaranda';
  scale?: number;
  allowShadows: boolean;
}> = ({ position, variant, scale = 1, allowShadows }) => {
  const canopyRef = useRef<THREE.Group>(null);
  const phase = useMemo(() => position[0] * 0.7 + position[2] * 0.5, [position]);

  useFrame(() => {
    if (!canopyRef.current) return;
    const t = sceneTimer.getElapsed();
    canopyRef.current.rotation.z = Math.sin(t * 0.65 + phase) * 0.018;
    canopyRef.current.rotation.x = Math.cos(t * 0.5 + phase) * 0.012;
  });

  const foliageMain = variant === 'jacaranda' ? '#7b5fc7' : '#3d6e35';
  const foliageHi = variant === 'jacaranda' ? '#9e84df' : '#558b43';
  const foliageDeep = variant === 'jacaranda' ? '#5e43a3' : '#2d5328';

  return (
    <group position={position} scale={scale}>
      {/* Tapered trunk & root flare */}
      <mesh position={[0, 0.25, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
        <cylinderGeometry args={[0.18, 0.3, 0.5, 8]} />
        <meshStandardMaterial color="#4e3929" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow={allowShadows}>
        <cylinderGeometry args={[0.11, 0.2, 2.3, 8]} />
        <meshStandardMaterial color="#5c4431" roughness={0.94} />
      </mesh>
      {/* Spreading structural branches */}
      {[
        [0.45, 2.75, 0.15, 0.2, -0.58],
        [-0.42, 2.72, -0.18, -0.22, 0.56],
        [0.05, 2.85, 0.42, 0.55, 0.08],
      ].map(([bx, by, bz, rx, rz], idx) => (
        <mesh key={idx} position={[bx, by, bz]} rotation={[rx, 0, rz]}>
          <cylinderGeometry args={[0.045, 0.09, 1.4, 6]} />
          <meshStandardMaterial color="#5c4431" roughness={0.94} />
        </mesh>
      ))}
      {/* Layered canopy with gentle breeze sway */}
      <group ref={canopyRef} position={[0, 3.15, 0]}>
        <mesh position={[0, 0.25, 0]} scale={[1.85, 0.56, 1.65]} castShadow={allowShadows}>
          <dodecahedronGeometry args={[1.05, 1]} />
          <meshStandardMaterial color={foliageMain} roughness={0.9} />
        </mesh>
        <mesh position={[-1.05, -0.04, 0.35]} scale={[1.15, 0.42, 1.05]} castShadow={allowShadows}>
          <dodecahedronGeometry args={[0.92, 1]} />
          <meshStandardMaterial color={foliageDeep} roughness={0.92} />
        </mesh>
        <mesh position={[1.12, 0.06, -0.3]} scale={[1.22, 0.44, 1.05]} castShadow={allowShadows}>
          <dodecahedronGeometry args={[0.9, 1]} />
          <meshStandardMaterial color={foliageHi} roughness={0.88} />
        </mesh>
        <mesh position={[0.15, 0.58, 0.2]} scale={[1.15, 0.36, 1.0]}>
          <dodecahedronGeometry args={[0.85, 1]} />
          <meshStandardMaterial color={foliageHi} roughness={0.86} />
        </mesh>
      </group>
    </group>
  );
};

/** Composite Lusaka-style bungalow house with hipped terracotta roof, eaves, porch, glowing windows */
const NeighborHouse: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  depth?: number;
  height?: number;
  wallColor: string;
  roofColor: string;
  roofTex: THREE.CanvasTexture;
  allowShadows: boolean;
}> = ({
  position,
  rotationY = 0,
  width = 8.4,
  depth = 6.8,
  height = 3.05,
  wallColor,
  roofColor,
  roofTex,
  allowShadows,
}) => {
  const winMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    if (!winMatRef.current) return;
    const dt = sceneTimer.getDelta();
    const isDay = gameStore.props.isDay;
    winMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
      winMatRef.current.emissiveIntensity,
      isDay ? 0.04 : 0.95,
      2.6,
      dt
    );
  });

  const roofH = 2.0;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Concrete plinth foundation & damp-proof weather skirt */}
      <mesh position={[0, 0.14, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[width + 0.42, 0.28, depth + 0.42]} />
        <meshStandardMaterial color="#8b8880" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.36, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[width + 0.12, 0.24, depth + 0.12]} />
        <meshStandardMaterial color="#a69d8e" roughness={0.9} />
      </mesh>
      {/* Main plastered walls */}
      <mesh position={[0, height / 2 + 0.22, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      {/* Corner masonry pilasters / quoins */}
      {[
        [-width / 2, -depth / 2],
        [width / 2, -depth / 2],
        [-width / 2, depth / 2],
        [width / 2, depth / 2],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, height / 2 + 0.22, cz]}>
          <boxGeometry args={[0.28, height + 0.04, 0.28]} />
          <meshStandardMaterial color="#d9d1c2" roughness={0.86} />
        </mesh>
      ))}
      {/* Roof eaves soffit, fascia trim & outer rainwater gutter */}
      <mesh position={[0, height + 0.26, 0]} castShadow={allowShadows}>
        <boxGeometry args={[width + 1.02, 0.12, depth + 1.02]} />
        <meshStandardMaterial color="#4a382c" roughness={0.8} />
      </mesh>
      <mesh position={[0, height + 0.21, depth / 2 + 0.54]}>
        <boxGeometry args={[width + 1.06, 0.08, 0.08]} />
        <meshStandardMaterial color="#334155" metalness={0.62} roughness={0.4} />
      </mesh>
      <mesh position={[0, height + 0.21, -depth / 2 - 0.54]}>
        <boxGeometry args={[width + 1.06, 0.08, 0.08]} />
        <meshStandardMaterial color="#334155" metalness={0.62} roughness={0.4} />
      </mesh>
      {/* Pitched hipped terracotta/slate roof */}
      <mesh
        position={[0, height + 0.32 + roofH / 2, 0]}
        rotation={[0, Math.PI / 4, 0]}
        scale={[1, 1, depth / width]}
        castShadow={allowShadows}
      >
        <coneGeometry args={[width * 0.78, roofH, 4]} />
        <meshStandardMaterial map={roofTex} color={roofColor} roughness={0.78} metalness={0.08} />
      </mesh>
      {/* Roof apex ridge cap finial */}
      <mesh position={[0, height + 0.32 + roofH, 0]}>
        <boxGeometry args={[0.45, 0.12, 0.45]} />
        <meshStandardMaterial color="#47281c" roughness={0.72} />
      </mesh>
      {/* Small chimney stack / vent pipe */}
      <mesh position={[-width * 0.28, height + 1.48, -depth * 0.16]} castShadow={allowShadows}>
        <boxGeometry args={[0.52, 0.95, 0.52]} />
        <meshStandardMaterial color="#b5aca0" roughness={0.88} />
      </mesh>
      <mesh position={[-width * 0.28, height + 1.98, -depth * 0.16]}>
        <boxGeometry args={[0.64, 0.08, 0.64]} />
        <meshStandardMaterial color="#6b635a" roughness={0.84} />
      </mesh>
      {/* Small roof solar water heater panel + tank */}
      <group position={[width * 0.2, height + 1.05, depth * 0.12]} rotation={[0.42, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.4, 0.06, 0.9]} />
          <meshStandardMaterial color="#1e3a5f" metalness={0.6} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.2, -0.52]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 1.35, 10]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.35} />
        </mesh>
      </group>
      {/* Front covered stoep / porch with masonry plinth columns & entry step */}
      <mesh position={[0, 0.1, depth / 2 + 0.78]} receiveShadow={allowShadows}>
        <boxGeometry args={[3.4, 0.2, 1.56]} />
        <meshStandardMaterial color="#9c968b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.04, depth / 2 + 1.72]} receiveShadow={allowShadows}>
        <boxGeometry args={[1.8, 0.08, 0.36]} />
        <meshStandardMaterial color="#b0aaa0" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.38, depth / 2 + 0.75]} rotation={[0.1, 0, 0]} castShadow={allowShadows}>
        <boxGeometry args={[3.6, 0.1, 1.66]} />
        <meshStandardMaterial map={roofTex} color={roofColor} roughness={0.76} />
      </mesh>
      <mesh position={[0, 2.24, depth / 2 + 1.48]}>
        <boxGeometry args={[3.5, 0.1, 0.12]} />
        <meshStandardMaterial color="#59351e" roughness={0.74} />
      </mesh>
      {[-1.42, 1.42].map((px) => (
        <group key={px} position={[px, 0, depth / 2 + 1.36]}>
          {/* Masonry plinth base + cap */}
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[0.36, 0.56, 0.36]} />
            <meshStandardMaterial color="#cfc6b8" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.66, 0]}>
            <boxGeometry args={[0.42, 0.06, 0.42]} />
            <meshStandardMaterial color="#a69d8e" roughness={0.86} />
          </mesh>
          <mesh position={[0, 1.48, 0]}>
            <boxGeometry args={[0.16, 1.6, 0.16]} />
            <meshStandardMaterial color="#59351e" roughness={0.68} />
          </mesh>
        </group>
      ))}
      {/* Front door with architrave & lintel */}
      <mesh position={[0, 1.25, depth / 2 + 0.02]}>
        <boxGeometry args={[1.04, 2.08, 0.08]} />
        <meshStandardMaterial color="#59321b" roughness={0.62} />
      </mesh>
      <mesh position={[0, 2.34, depth / 2 + 0.07]}>
        <boxGeometry args={[1.28, 0.1, 0.14]} />
        <meshStandardMaterial color="#d2ccc2" roughness={0.86} />
      </mesh>
      {/* Front framed windows with sills, lintels & cross mullions */}
      {[-width * 0.29, width * 0.29].map((wx) => (
        <group key={`fw-${wx}`} position={[wx, 1.72, depth / 2 + 0.02]}>
          <mesh>
            <boxGeometry args={[1.6, 1.18, 0.08]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[1.4, 1.0]} />
            <meshStandardMaterial
              ref={wx > 0 ? winMatRef : undefined}
              color="#7aa2c2"
              emissive="#fbbf24"
              emissiveIntensity={0.04}
              roughness={0.22}
              metalness={0.4}
            />
          </mesh>
          {/* Window cross mullions */}
          <mesh position={[0, 0, 0.055]}>
            <boxGeometry args={[0.04, 1.02, 0.03]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.05, 0.055]}>
            <boxGeometry args={[1.42, 0.04, 0.03]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.6} />
          </mesh>
          {/* Stone sill & lintel hood */}
          <mesh position={[0, -0.62, 0.08]}>
            <boxGeometry args={[1.76, 0.07, 0.18]} />
            <meshStandardMaterial color="#cbc4b8" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.64, 0.08]}>
            <boxGeometry args={[1.78, 0.09, 0.18]} />
            <meshStandardMaterial color="#bfb7aa" roughness={0.84} />
          </mesh>
        </group>
      ))}
      {/* Rear windows with sills & mullions */}
      {[-width * 0.28, width * 0.28].map((wx) => (
        <group key={`bw-${wx}`} position={[wx, 1.72, -depth / 2 - 0.025]} rotation={[0, Math.PI, 0]}>
          <mesh>
            <boxGeometry args={[1.42, 1.08, 0.06]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[1.28, 0.94]} />
            <meshStandardMaterial
              color="#6488a8"
              emissive="#f59e0b"
              emissiveIntensity={0.08}
              roughness={0.26}
              metalness={0.3}
            />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <boxGeometry args={[0.04, 0.96, 0.025]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.56, 0.06]}>
            <boxGeometry args={[1.56, 0.06, 0.14]} />
            <meshStandardMaterial color="#cbc4b8" roughness={0.86} />
          </mesh>
        </group>
      ))}
      {/* Side windows so orbiting around houses feels finished from every angle */}
      {[-1, 1].map((side) => (
        <group
          key={`sw-${side}`}
          position={[side * (width / 2 + 0.02), 1.72, 0]}
          rotation={[0, side * (Math.PI / 2), 0]}
        >
          <mesh>
            <boxGeometry args={[1.5, 1.1, 0.06]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[1.34, 0.94]} />
            <meshStandardMaterial
              color="#7195b3"
              emissive="#f59e0b"
              emissiveIntensity={0.06}
              roughness={0.25}
              metalness={0.35}
            />
          </mesh>
          <mesh position={[0, -0.57, 0.06]}>
            <boxGeometry args={[1.64, 0.06, 0.14]} />
            <meshStandardMaterial color="#cbc4b8" roughness={0.86} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Composite sleek neighborhood street car cruising calmly along the West paved road */
const CruisingCar: React.FC<{
  laneX: number;
  direction: 1 | -1;
  startZ: number;
  speed: number;
  bodyColor: string;
}> = ({ laneX, direction, startZ, speed, bodyColor }) => {
  const carRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<Array<THREE.Mesh | null>>([]);
  const headMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    if (carRef.current) {
      carRef.current.position.z += direction * speed * dt;
      if (carRef.current.position.z > 68) carRef.current.position.z = -68;
      if (carRef.current.position.z < -68) carRef.current.position.z = 68;
    }
    for (let i = 0; i < 4; i++) {
      const w = wheelRefs.current[i];
      if (w) w.rotation.x += dt * speed * 3.1;
    }
    if (headMatRef.current) {
      const isDay = gameStore.props.isDay;
      headMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        headMatRef.current.emissiveIntensity,
        isDay ? 0.15 : 1.5,
        3.5,
        dt
      );
    }
  });

  return (
    <group
      ref={carRef}
      position={[laneX, -0.02, startZ]}
      rotation={[0, direction === 1 ? 0 : Math.PI, 0]}
    >
      {/* Lower chassis */}
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[1.72, 0.56, 4.1]} />
        <meshStandardMaterial color={bodyColor} metalness={0.55} roughness={0.32} />
      </mesh>
      {/* Cabin greenhouse */}
      <mesh position={[0, 1.06, -0.18]}>
        <boxGeometry args={[1.5, 0.54, 2.25]} />
        <meshStandardMaterial color={bodyColor} metalness={0.55} roughness={0.3} />
      </mesh>
      {/* Tinted windshields */}
      <mesh position={[0, 1.05, 0.96]} rotation={[-0.24, 0, 0]}>
        <boxGeometry args={[1.38, 0.44, 0.04]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.12} />
      </mesh>
      <mesh position={[0, 1.05, -1.32]} rotation={[0.24, 0, 0]}>
        <boxGeometry args={[1.36, 0.42, 0.04]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.12} />
      </mesh>
      {/* Front headlights */}
      {[-0.6, 0.6].map((hx) => (
        <mesh key={`hl-${hx}`} position={[hx, 0.58, 2.06]}>
          <boxGeometry args={[0.3, 0.14, 0.04]} />
          <meshStandardMaterial
            ref={hx > 0 ? headMatRef : undefined}
            color="#fff7ed"
            emissive="#fef08a"
            emissiveIntensity={0.15}
          />
        </mesh>
      ))}
      {/* Rear taillights */}
      {[-0.62, 0.62].map((tx) => (
        <mesh key={`tl-${tx}`} position={[tx, 0.62, -2.06]}>
          <boxGeometry args={[0.32, 0.13, 0.04]} />
          <meshStandardMaterial color="#991b1b" emissive="#ef4444" emissiveIntensity={0.65} />
        </mesh>
      ))}
      {/* 4 Wheels */}
      {[
        [-0.86, 0.32, 1.28],
        [0.86, 0.32, 1.28],
        [-0.86, 0.32, -1.28],
        [0.86, 0.32, -1.28],
      ].map(([wx, wy, wz], idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            wheelRefs.current[idx] = el;
          }}
          position={[wx, wy, wz]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.32, 0.32, 0.22, 14]} />
          <meshStandardMaterial color="#18181b" roughness={0.88} />
        </mesh>
      ))}
    </group>
  );
};

/** Warm evening streetlamp lining the West neighborhood road */
const StreetLamp: React.FC<{ position: [number, number, number]; side: 1 | -1 }> = ({
  position,
  side,
}) => {
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const isDay = gameStore.props.isDay;
    if (bulbMatRef.current) {
      bulbMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        bulbMatRef.current.emissiveIntensity,
        isDay ? 0.08 : 1.85,
        2.8,
        dt
      );
    }
    if (lightRef.current) {
      lightRef.current.intensity = THREE.MathUtils.damp(
        lightRef.current.intensity,
        isDay ? 0 : 3.2,
        2.8,
        dt
      );
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.14, 0.18, 0.5, 10]} />
        <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[0.055, 0.09, 4.6, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[side * 0.55, 4.95, 0]} rotation={[0, 0, side * -0.18]}>
        <boxGeometry args={[1.15, 0.08, 0.08]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[side * 1.04, 4.8, 0]}>
        <boxGeometry args={[0.42, 0.1, 0.24]} />
        <meshStandardMaterial
          ref={bulbMatRef}
          color="#fef3c7"
          emissive="#f59e0b"
          emissiveIntensity={0.08}
        />
      </mesh>
      <pointLight
        ref={lightRef}
        position={[side * 1.04, 4.45, 0]}
        color="#fcd34d"
        intensity={0}
        distance={11}
        decay={2}
      />
    </group>
  );
};

/** Instanced outer savanna grove, boulders, and garden shrubs for rich density with minimal draw calls */
const InstancedNature: React.FC<{ allowShadows: boolean }> = ({ allowShadows }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);

  const placement = useMemo(() => {
    const rand = seededRandom(4409);
    const trees: Array<{ x: number; y: number; z: number; s: number; rot: number; tint: string }> = [];
    const greens = ['#3f6a34', '#4d7c3e', '#587536', '#335c2c', '#6a56a8']; // hint of jacaranda in the distance

    let attempts = 0;
    while (trees.length < 74 && attempts < 600) {
      attempts++;
      const angle = rand() * Math.PI * 2;
      const dist = 16 + rand() * 48;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      // Keep studio compound clear
      if (x > -14 && x < 13 && z > -12 && z < 9.5) continue;
      // Keep West paved street corridor clear
      if (Math.abs(x - -17.2) < 5.4) continue;
      // Keep Overhead front-south camera sightline open
      if (x > -7.5 && x < 7.5 && z > 4.5 && z < 20) continue;
      // Keep immediate footprints of neighbor houses clear
      const nearHouse =
        (Math.abs(x - -29) < 6 && (Math.abs(z - -22) < 5.5 || Math.abs(z - -4) < 5.5 || Math.abs(z - 14) < 5.5)) ||
        (Math.abs(x - -7.5) < 6 && Math.abs(z - -22) < 5.5) ||
        (Math.abs(x - 6.5) < 6 && Math.abs(z - -24) < 5.5) ||
        (Math.abs(x - 22) < 6 && Math.abs(z - -2.5) < 5.5);
      if (nearHouse) continue;

      const y = terrainHeightAt(x, z);
      const s = 0.78 + rand() * 0.82;
      trees.push({
        x,
        y,
        z,
        s,
        rot: rand() * Math.PI * 2,
        tint: greens[Math.floor(rand() * (rand() > 0.88 ? 5 : 4))],
      });
    }

    const rocks: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number }> = [];
    for (let i = 0; i < 30; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 14 + rand() * 44;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (Math.abs(x - -17.2) < 4.5 || (x > -12.5 && x < 12 && z > -11 && z < 8.5)) continue;
      rocks.push({
        x,
        y: terrainHeightAt(x, z) + 0.14,
        z,
        sx: 0.45 + rand() * 0.75,
        sy: 0.25 + rand() * 0.35,
        sz: 0.4 + rand() * 0.65,
        rot: rand() * Math.PI * 2,
      });
    }

    // Lush low perimeter shrubs hugging compound walls & front garden curb (<= 0.65m tall)
    const shrubs: Array<{ x: number; y: number; z: number; s: number; tint: string }> = [];
    const shrubColors = ['#3c6e37', '#4a7f41', '#2f5a2c', '#b83c72', '#c85b3a'];
    // North inner lawn edge
    for (let i = 0; i < 12; i++) {
      shrubs.push({
        x: -10.4 + i * 1.9 + (rand() - 0.5) * 0.5,
        y: -0.05,
        z: -10.05 + (rand() - 0.5) * 0.35,
        s: 0.42 + rand() * 0.26,
        tint: shrubColors[i % 4 === 0 ? 3 : i % 3],
      });
    }
    // South foreground border (very low so sightlines stay wide open!)
    for (let i = 0; i < 16; i++) {
      const sx = -10.8 + i * 1.45 + (rand() - 0.5) * 0.4;
      shrubs.push({
        x: sx,
        y: -0.05,
        z: 7.15 + (rand() - 0.5) * 0.3,
        s: 0.28 + rand() * 0.18,
        tint: shrubColors[i % 5 === 0 ? 4 : i % 3],
      });
    }
    // East wall shrubs
    for (let i = 0; i < 9; i++) {
      shrubs.push({
        x: 10.65 + (rand() - 0.5) * 0.3,
        y: -0.05,
        z: -9.2 + i * 1.9,
        s: 0.4 + rand() * 0.24,
        tint: shrubColors[i % 3 === 0 ? 3 : i % 3],
      });
    }
    // West walkway border flowers
    for (let i = 0; i < 8; i++) {
      shrubs.push({
        x: -6.8 - (i % 4) * 1.25,
        y: -0.05,
        z: i < 4 ? -1.95 : 0.4,
        s: 0.28 + rand() * 0.14,
        tint: shrubColors[i % 2 === 0 ? 3 : 1],
      });
    }

    return { trees, rocks, shrubs };
  }, []);

  useEffect(() => {
    if (trunkRef.current && canopyRef.current) {
      placement.trees.forEach((tr, i) => {
        _dummy.position.set(tr.x, tr.y + 1.45 * tr.s, tr.z);
        _dummy.rotation.set(0, tr.rot, 0);
        _dummy.scale.set(tr.s, tr.s, tr.s);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tr.x, tr.y + 3.2 * tr.s, tr.z);
        _dummy.rotation.set(0, tr.rot, 0);
        _dummy.scale.set(tr.s * 1.8, tr.s * 0.65, tr.s * 1.65);
        _dummy.updateMatrix();
        canopyRef.current!.setMatrixAt(i, _dummy.matrix);
        canopyRef.current!.setColorAt(i, _color.set(tr.tint));
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      trunkRef.current.computeBoundingSphere();
      canopyRef.current.instanceMatrix.needsUpdate = true;
      if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true;
      canopyRef.current.computeBoundingSphere();
    }

    if (rockRef.current) {
      placement.rocks.forEach((rk, i) => {
        _dummy.position.set(rk.x, rk.y, rk.z);
        _dummy.rotation.set(0, rk.rot, 0);
        _dummy.scale.set(rk.sx, rk.sy, rk.sz);
        _dummy.updateMatrix();
        rockRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      rockRef.current.instanceMatrix.needsUpdate = true;
      rockRef.current.computeBoundingSphere();
    }

    if (shrubRef.current) {
      placement.shrubs.forEach((sh, i) => {
        _dummy.position.set(sh.x, sh.y + sh.s * 0.42, sh.z);
        _dummy.rotation.set(0, i * 0.9, 0);
        _dummy.scale.set(sh.s * 1.25, sh.s * 0.85, sh.s * 1.15);
        _dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(i, _dummy.matrix);
        shrubRef.current!.setColorAt(i, _color.set(sh.tint));
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
      if (shrubRef.current.instanceColor) shrubRef.current.instanceColor.needsUpdate = true;
      shrubRef.current.computeBoundingSphere();
    }
  }, [placement]);

  return (
    <group name="instanced-nature">
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, placement.trees.length]}
        castShadow={allowShadows}
      >
        <cylinderGeometry args={[0.16, 0.28, 3.0, 6]} />
        <meshStandardMaterial color="#594230" roughness={0.95} />
      </instancedMesh>
      <instancedMesh
        ref={canopyRef}
        args={[undefined, undefined, placement.trees.length]}
        castShadow={allowShadows}
      >
        <dodecahedronGeometry args={[1.05, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={rockRef} args={[undefined, undefined, placement.rocks.length]}>
        <dodecahedronGeometry args={[0.75, 0]} />
        <meshStandardMaterial color="#7d786f" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={shrubRef} args={[undefined, undefined, placement.shrubs.length]}>
        <dodecahedronGeometry args={[0.8, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.92} />
      </instancedMesh>
    </group>
  );
};

/** Front-door porch sconce lighting up gently in the evening */
const PorchSconce: React.FC = () => {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const isDay = gameStore.props.isDay;
    if (matRef.current) {
      matRef.current.emissiveIntensity = THREE.MathUtils.damp(
        matRef.current.emissiveIntensity,
        isDay ? 0.08 : 1.7,
        3.0,
        dt
      );
    }
    if (lightRef.current) {
      lightRef.current.intensity = THREE.MathUtils.damp(
        lightRef.current.intensity,
        isDay ? 0 : 2.8,
        3.0,
        dt
      );
    }
  });

  return (
    <group position={[-4.46, 1.72, -0.14]}>
      <mesh>
        <boxGeometry args={[0.08, 0.22, 0.14]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.32} />
      </mesh>
      <mesh position={[-0.04, 0, 0]}>
        <boxGeometry args={[0.06, 0.14, 0.09]} />
        <meshStandardMaterial
          ref={matRef}
          color="#fef3c7"
          emissive="#f59e0b"
          emissiveIntensity={0.08}
        />
      </mesh>
      <pointLight
        ref={lightRef}
        position={[-0.25, -0.05, 0]}
        color="#fcd34d"
        intensity={0}
        distance={6.5}
        decay={2}
      />
    </group>
  );
};

/** Complete grounded exterior Lusaka virtual world surrounding the studio */
export const OutsideWorld: React.FC<OutsideWorldProps> = ({ allowShadows }) => {
  const { gl } = useThree();
  const textures = useMemo(
    () => createOutsideTextures(gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  return (
    <group name="outside-world-root">
      {/* Dynamic sky dome, sun, moon, stars, clouds & soaring birds */}
      <SkyAtmosphere />

      {/* Continuous horizon terrain */}
      <RollingTerrain textures={textures} allowShadows={allowShadows} />

      {/* Studio exterior concrete foundation slab */}
      <mesh position={[0, -0.14, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[9.15, 0.22, 8.35]} />
        <meshStandardMaterial color="#7e7c76" roughness={0.92} />
      </mesh>

      {/* Studio perimeter exterior paving apron */}
      <mesh position={[0, -0.035, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[10.4, 0.03, 9.5]} />
        <meshStandardMaterial map={textures.paving} roughness={0.88} />
      </mesh>

      {/* === WEST FRONT ENTRANCE PORCH / STOEP (outside door at x=-4.2, z=-0.78) === */}
      <group name="entrance-porch">
        {/* Porch floor deck flush below door sill with bullnose outer coping */}
        <mesh position={[-5.35, -0.02, -0.78]} receiveShadow={allowShadows}>
          <boxGeometry args={[2.0, 0.04, 2.75]} />
          <meshStandardMaterial map={textures.paving} roughness={0.84} />
        </mesh>
        {/* Two-step entrance landing with flanking low cheek curbs */}
        <mesh position={[-6.5, -0.025, -0.78]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.38, 0.045, 1.55]} />
          <meshStandardMaterial color="#b4aea2" roughness={0.88} />
        </mesh>
        {[-1.56, 0.0].map((sz) => (
          <mesh key={`cheek-${sz}`} position={[-6.46, 0.14, sz]}>
            <boxGeometry args={[0.32, 0.34, 0.18]} />
            <meshStandardMaterial color="#cfc6b8" roughness={0.88} />
          </mesh>
        ))}
        {/* Two architectural columns: masonry plinth bases + beveled caps + timber posts + knee braces */}
        {[-1.96, 0.4].map((cz) => (
          <group key={cz} position={[-6.16, 0, cz]}>
            <mesh position={[0, 0.24, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
              <boxGeometry args={[0.36, 0.52, 0.36]} />
              <meshStandardMaterial color="#cfc6b8" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.52, 0]}>
              <boxGeometry args={[0.42, 0.055, 0.42]} />
              <meshStandardMaterial color="#a69d8e" roughness={0.86} />
            </mesh>
            <mesh position={[0, 1.42, 0]} castShadow={allowShadows}>
              <boxGeometry args={[0.15, 1.76, 0.15]} />
              <meshStandardMaterial color="#59351e" roughness={0.68} />
            </mesh>
            {/* Diagonal timber knee brace supporting outer header beam */}
            <mesh position={[0.24, 2.08, 0]} rotation={[0, 0, -0.78]}>
              <boxGeometry args={[0.09, 0.48, 0.1]} />
              <meshStandardMaterial color="#4a2b17" roughness={0.7} />
            </mesh>
          </group>
        ))}
        {/* Horizontal porch header beam */}
        <mesh position={[-6.16, 2.28, -0.78]} castShadow={allowShadows}>
          <boxGeometry args={[0.16, 0.14, 2.86]} />
          <meshStandardMaterial color="#4a2b17" roughness={0.72} />
        </mesh>
        {/* Exposed under-roof timber rafters */}
        {[-1.85, -1.32, -0.78, -0.24, 0.3].map((rz) => (
          <mesh key={rz} position={[-5.36, 2.38, rz]} rotation={[0, 0, 0.14]}>
            <boxGeometry args={[2.08, 0.08, 0.08]} />
            <meshStandardMaterial color="#59351e" roughness={0.74} />
          </mesh>
        ))}
        {/* Sloped terracotta porch roof canopy with outer fascia & rain gutter */}
        <mesh position={[-5.4, 2.48, -0.78]} rotation={[0, 0, 0.14]} castShadow={allowShadows}>
          <boxGeometry args={[2.24, 0.09, 3.08]} />
          <meshStandardMaterial map={textures.roofTile} color="#a44d32" roughness={0.78} />
        </mesh>
        <mesh position={[-6.46, 2.31, -0.78]}>
          <boxGeometry args={[0.08, 0.12, 3.1]} />
          <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.38} />
        </mesh>
        {/* Porch rain downpipe down north post corner to garden planter */}
        <mesh position={[-6.46, 1.15, -2.26]}>
          <cylinderGeometry args={[0.036, 0.036, 2.32, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.38} />
        </mesh>
        {/* Exterior brass porch sconce */}
        <PorchSconce />
        {/* Brass house number plaque mounted beside exterior doorway */}
        <group position={[-4.45, 1.62, -1.48]}>
          <mesh>
            <boxGeometry args={[0.025, 0.18, 0.24]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.32} />
          </mesh>
          <mesh position={[-0.015, 0, 0]}>
            <boxGeometry args={[0.008, 0.12, 0.16]} />
            <meshStandardMaterial color="#d4a017" metalness={0.88} roughness={0.22} />
          </mesh>
        </group>
        {/* Interlocking walkway to compound gate & West road */}
        <mesh position={[-9.5, -0.035, -0.78]} receiveShadow={allowShadows}>
          <boxGeometry args={[6.2, 0.03, 1.65]} />
          <meshStandardMaterial map={textures.paving} roughness={0.88} />
        </mesh>
        {/* Exterior sidewalk connector crossing to road curb */}
        <mesh position={[-13.0, -0.032, -0.78]} receiveShadow={allowShadows}>
          <boxGeometry args={[1.6, 0.035, 2.2]} />
          <meshStandardMaterial color="#a6a29a" roughness={0.9} />
        </mesh>
        {/* Two terracotta entry planters flanking porch */}
        {[-1.92, 0.36].map((pz, idx) => (
          <group key={idx} position={[-6.72, -0.04, pz]}>
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.24, 0.17, 0.44, 12]} />
              <meshStandardMaterial color="#b45a36" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.54, 0]}>
              <dodecahedronGeometry args={[0.28, 1]} />
              <meshStandardMaterial color="#3d6e35" roughness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Solar garden path bollard lights lining walkway from porch to gate */}
        {[-7.4, -9.2, -10.9].map((bx, i) => (
          <React.Fragment key={i}>
            {[-1.72, 0.16].map((bz) => (
              <group key={`${i}-${bz}`} position={[bx, -0.04, bz]}>
                <mesh position={[0, 0.28, 0]}>
                  <cylinderGeometry args={[0.045, 0.055, 0.56, 8]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.34} />
                </mesh>
                <mesh position={[0, 0.54, 0]}>
                  <cylinderGeometry args={[0.048, 0.048, 0.1, 8]} />
                  <meshStandardMaterial
                    color="#fef3c7"
                    emissive="#f59e0b"
                    emissiveIntensity={0.85}
                  />
                </mesh>
              </group>
            ))}
          </React.Fragment>
        ))}

        {/* Gate intercom keypad & steel mailbox on north gate pier */}
        <group position={[-12.24, 1.18, -2.2]}>
          <mesh>
            <boxGeometry args={[0.08, 0.24, 0.16]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
          </mesh>
          <mesh position={[-0.045, 0.05, 0]}>
            <boxGeometry args={[0.01, 0.06, 0.06]} />
            <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.7} />
          </mesh>
        </group>
        <group position={[-12.25, 1.24, 0.62]}>
          <mesh>
            <boxGeometry args={[0.24, 0.28, 0.32]} />
            <meshStandardMaterial color="#1f2937" metalness={0.72} roughness={0.35} />
          </mesh>
          <mesh position={[-0.125, 0.06, 0]}>
            <boxGeometry args={[0.01, 0.035, 0.22]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
          </mesh>
        </group>
      </group>

      {/* Complete Hipped Terracotta Roof & Smart South Patio Wall */}
      <HouseRoof allowShadows={allowShadows} roofTex={textures.roofTile} />

      {/* South patio stepping terrace right outside the sliding glass patio doors */}
      <mesh position={[0, -0.032, 5.2]} receiveShadow={allowShadows}>
        <boxGeometry args={[5.4, 0.035, 2.1]} />
        <meshStandardMaterial map={textures.paving} roughness={0.88} />
      </mesh>

      {/* === EAST COURTYARD DETAILS (AC condenser, JoJo rainwater tank & stand) === */}
      <group name="east-courtyard">
        {/* Split-AC condenser outside right wall */}
        <group position={[4.76, 0, -1.55]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.56, 0.08, 0.96]} />
            <meshStandardMaterial color="#888580" roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow={allowShadows}>
            <boxGeometry args={[0.38, 0.64, 0.82]} />
            <meshStandardMaterial color="#d8dde3" roughness={0.48} metalness={0.25} />
          </mesh>
          <mesh position={[0.195, 0.42, 0.12]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.22, 16]} />
            <meshStandardMaterial color="#1f2937" roughness={0.7} />
          </mesh>
        </group>

        {/* East courtyard T-post outdoor clothesline */}
        <group position={[7.4, -0.05, 1.8]}>
          {[-1.4, 1.4].map((cz) => (
            <group key={cz} position={[0, 0, cz]}>
              <mesh position={[0, 0.92, 0]}>
                <cylinderGeometry args={[0.03, 0.035, 1.84, 8]} />
                <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
              </mesh>
              <mesh position={[0, 1.82, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.025, 0.025, 0.9, 8]} />
                <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
              </mesh>
            </group>
          ))}
          {[-0.3, 0, 0.3].map((lx) => (
            <mesh key={lx} position={[lx, 1.82, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 2.8, 4]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
            </mesh>
          ))}
        </group>

        {/* Elevated JoJo rainwater storage tank on steel stand */}
        <group position={[8.1, -0.05, -4.6]}>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[1.65, 0.12, 1.65]} />
            <meshStandardMaterial color="#7d7b74" roughness={0.92} />
          </mesh>
          {[
            [-0.62, 0.78, -0.62],
            [0.62, 0.78, -0.62],
            [-0.62, 0.78, 0.62],
            [0.62, 0.78, 0.62],
          ].map(([lx, ly, lz], i) => (
            <mesh key={i} position={[lx, ly, lz]}>
              <boxGeometry args={[0.08, 1.45, 0.08]} />
              <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.38} />
            </mesh>
          ))}
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[1.45, 0.08, 1.45]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.38, 0]} castShadow={allowShadows}>
            <cylinderGeometry args={[0.72, 0.72, 1.68, 18]} />
            <meshStandardMaterial color="#1e4032" roughness={0.62} />
          </mesh>
          <mesh position={[0, 3.25, 0]}>
            <cylinderGeometry args={[0.2, 0.22, 0.1, 12]} />
            <meshStandardMaterial color="#142b21" roughness={0.7} />
          </mesh>
        </group>
      </group>

      {/* === BACKYARD GARDEN (Directly visible through the studio back window!) === */}
      <group name="backyard-garden">
        {/* Garden bench facing studio window */}
        <group position={[0.45, -0.05, -6.95]}>
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[1.55, 0.06, 0.5]} />
            <meshStandardMaterial color="#6e4124" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.74, -0.22]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[1.55, 0.42, 0.05]} />
            <meshStandardMaterial color="#6e4124" roughness={0.68} />
          </mesh>
          {[-0.65, 0.65].map((bx) => (
            <mesh key={bx} position={[bx, 0.24, 0]}>
              <boxGeometry args={[0.08, 0.48, 0.48]} />
              <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.4} />
            </mesh>
          ))}
        </group>

        {/* Stepping stones leading from side yard toward bench */}
        {[-2.2, -1.35, -0.5, 0.35].map((sx, i) => (
          <mesh key={i} position={[sx, -0.032, -5.75 + (i % 2) * 0.18]} receiveShadow={allowShadows}>
            <cylinderGeometry args={[0.28, 0.31, 0.04, 8]} />
            <meshStandardMaterial color="#a8a296" roughness={0.9} />
          </mesh>
        ))}

        {/* Hero flowering Jacaranda & iconic flat-top Acacia visible out the window */}
        <HeroTree position={[-3.3, -0.05, -7.8]} variant="jacaranda" scale={1.1} allowShadows={allowShadows} />
        <HeroTree position={[3.6, -0.05, -8.3]} variant="acacia" scale={1.18} allowShadows={allowShadows} />
        <HeroTree position={[8.6, -0.05, -8.0]} variant="jacaranda" scale={0.95} allowShadows={allowShadows} />
        <HeroTree position={[-9.2, -0.05, -6.2]} variant="acacia" scale={0.92} allowShadows={allowShadows} />
      </group>

      {/* === PERIMETER COMPOUND WALL (low south curb keeps overhead view 100% open) === */}
      <group name="compound-wall">
        {/* North wall */}
        <mesh position={[-0.3, 0.68, -10.8]} castShadow={allowShadows} receiveShadow={allowShadows}>
          <boxGeometry args={[23.6, 1.48, 0.24]} />
          <meshStandardMaterial map={textures.gardenWall} roughness={0.9} />
        </mesh>
        <mesh position={[-0.3, 1.45, -10.8]}>
          <boxGeometry args={[23.75, 0.08, 0.32]} />
          <meshStandardMaterial color="#b4aba0" roughness={0.86} />
        </mesh>
        {/* East wall */}
        <mesh position={[11.4, 0.68, -1.5]} castShadow={allowShadows} receiveShadow={allowShadows}>
          <boxGeometry args={[0.24, 1.48, 18.7]} />
          <meshStandardMaterial map={textures.gardenWall} roughness={0.9} />
        </mesh>
        <mesh position={[11.4, 1.45, -1.5]}>
          <boxGeometry args={[0.32, 0.08, 18.8]} />
          <meshStandardMaterial color="#b4aba0" roughness={0.86} />
        </mesh>
        {/* West wall split for front entrance gate */}
        <mesh position={[-12.0, 0.68, -6.5]} castShadow={allowShadows} receiveShadow={allowShadows}>
          <boxGeometry args={[0.24, 1.48, 8.6]} />
          <meshStandardMaterial map={textures.gardenWall} roughness={0.9} />
        </mesh>
        <mesh position={[-12.0, 0.68, 4.22]} castShadow={allowShadows} receiveShadow={allowShadows}>
          <boxGeometry args={[0.24, 1.48, 7.2]} />
          <meshStandardMaterial map={textures.gardenWall} roughness={0.9} />
        </mesh>
        {/* Gate piers */}
        {[-2.2, 0.62].map((gz) => (
          <mesh key={gz} position={[-12.0, 0.85, gz]} castShadow={allowShadows}>
            <boxGeometry args={[0.42, 1.82, 0.42]} />
            <meshStandardMaterial color="#cfc4b2" roughness={0.88} />
          </mesh>
        ))}
        {/* Open wrought-iron decorative gate leaf */}
        <group position={[-12.0, 0, -2.0]} rotation={[0, 1.25, 0]}>
          <mesh position={[0, 0.78, 0.68]}>
            <boxGeometry args={[0.04, 1.38, 1.32]} />
            <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.34} wireframe />
          </mesh>
          <mesh position={[0, 1.46, 0.68]}>
            <boxGeometry args={[0.06, 0.06, 1.34]} />
            <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.32} />
          </mesh>
        </group>
        {/* Low South garden curb (keeps Overhead camera unobstructed!) */}
        <mesh position={[-0.3, 0.16, 7.8]} receiveShadow={allowShadows}>
          <boxGeometry args={[23.6, 0.42, 0.24]} />
          <meshStandardMaterial map={textures.gardenWall} roughness={0.9} />
        </mesh>
        <mesh position={[-0.3, 0.39, 7.8]}>
          <boxGeometry args={[23.72, 0.06, 0.3]} />
          <meshStandardMaterial color="#b4aba0" roughness={0.86} />
        </mesh>
      </group>

      {/* === WEST PAVED NEIGHBORHOOD STREET (x = -17.2) === */}
      <group name="neighborhood-street">
        {/* Main asphalt carriageway */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-17.2, -0.025, 0]} receiveShadow={allowShadows}>
          <planeGeometry args={[6.4, 152]} />
          <meshStandardMaterial map={textures.asphalt} roughness={0.86} metalness={0.04} />
        </mesh>
        {/* Raised sidewalks & concrete curbs */}
        {[-13.55, -20.85].map((sx) => (
          <mesh key={sx} position={[sx, 0.015, 0]} receiveShadow={allowShadows}>
            <boxGeometry args={[1.1, 0.075, 152]} />
            <meshStandardMaterial color="#b5afa4" roughness={0.9} />
          </mesh>
        ))}

        {/* Warm evening streetlights lining the road */}
        {[-44, -22, 0, 22, 44].map((lz, i) => (
          <StreetLamp
            key={lz}
            position={[i % 2 === 0 ? -13.45 : -20.95, -0.04, lz]}
            side={i % 2 === 0 ? -1 : 1}
          />
        ))}

        {/* Gently cruising composite cars on opposite lanes */}
        <CruisingCar laneX={-15.65} direction={1} startZ={-34} speed={4.2} bodyColor="#c2410c" />
        <CruisingCar laneX={-18.75} direction={-1} startZ={26} speed={3.8} bodyColor="#e2e8f0" />
      </group>

      {/* === NEIGHBORING LUSAKA BUNGALOWS === */}
      <group name="neighbor-houses">
        {/* North row (visible out the studio window & overhead horizon) */}
        <NeighborHouse
          position={[-6.8, -0.05, -22.5]}
          rotationY={0}
          width={8.8}
          depth={6.8}
          wallColor="#eadbc4"
          roofColor="#b05638"
          roofTex={textures.roofTile}
          allowShadows={allowShadows}
        />
        <NeighborHouse
          position={[6.8, -0.05, -24.2]}
          rotationY={-0.08}
          width={9.2}
          depth={7.2}
          wallColor="#f0ebe0"
          roofColor="#5b6778"
          roofTex={textures.roofTile}
          allowShadows={allowShadows}
        />
        <NeighborHouse
          position={[19.5, -0.05, -18.5]}
          rotationY={-0.25}
          width={8.2}
          depth={6.4}
          wallColor="#e6d3ba"
          roofColor="#9a432a"
          roofTex={textures.roofTile}
          allowShadows={allowShadows}
        />

        {/* West row across the paved street (visible out the front door & orbit!) */}
        <NeighborHouse
          position={[-28.8, -0.05, -16.5]}
          rotationY={Math.PI / 2}
          width={8.6}
          depth={6.6}
          wallColor="#e8dfd0"
          roofColor="#9b462b"
          roofTex={textures.roofTile}
          allowShadows={allowShadows}
        />
        <NeighborHouse
          position={[-29.2, -0.05, -0.6]}
          rotationY={Math.PI / 2}
          width={9.0}
          depth={7.0}
          wallColor="#d9c6ab"
          roofColor="#4f5b6b"
          roofTex={textures.roofTile}
          allowShadows={allowShadows}
        />
        <NeighborHouse
          position={[-28.5, -0.05, 16.5]}
          rotationY={Math.PI / 2}
          width={8.4}
          depth={6.5}
          wallColor="#ede5d8"
          roofColor="#a85234"
          roofTex={textures.roofTile}
          allowShadows={allowShadows}
        />

        {/* East neighbor */}
        <NeighborHouse
          position={[22.5, -0.05, -1.8]}
          rotationY={-Math.PI / 2}
          width={8.6}
          depth={6.8}
          wallColor="#efe6d5"
          roofColor="#9a432a"
          roofTex={textures.roofTile}
          allowShadows={allowShadows}
        />
      </group>

      {/* Instanced savanna trees, boulders & garden flowerbeds */}
      <InstancedNature allowShadows={allowShadows} />

      {/* Interactive Lusaka Mart corner shop across the paved street */}
      <CornerShop allowShadows={allowShadows} />

      {/* Living neighborhood cyclists, sidewalk pedestrians, parked & rideable bicycle, and rain */}
      <WorldLife allowShadows={allowShadows} />
    </group>
  );
};
