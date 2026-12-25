import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { gameStore } from '../../store/gameStore';
import { STATION_LIST } from '../../world/roomLayout';
import { raycastSightDistance } from '../../world/collision';
import { characterMind } from '../../mind/characterMind';
import { sceneTimer } from '../../utils/sceneTimer';
import { soundEngine } from '../../audio/soundEngine';

const RING_ACTIVE_COLOR = new THREE.Color('#34d399');
const RING_IDLE_COLOR = new THREE.Color('#fbbf24');

const CONE_SEGMENTS = 28;
const FOV_HALF_RAD = (62 * Math.PI) / 180;

const MAX_PATH_PTS = 24;

/**
 * Normalized station beacon rings (0.24–0.32 m), expanding pulse wave (up to 3.8 m),
 * live A* route preview line, and an optional wall-clipped 3D Vision & Awareness Cone.
 */
export const Effects: React.FC = () => {
  const pulseMeshRef = useRef<THREE.Mesh>(null);
  const pulseMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coneMeshRef = useRef<THREE.Mesh>(null);
  const pinRef = useRef<THREE.Mesh>(null);
  const markerRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const markerActiveRef = useRef<Record<string, boolean>>({});
  const coneTimerRef = useRef(1.0);

  // Preallocated triangle-fan geometry for wall-clipped vision cone (zero GC per frame)
  const coneGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(CONE_SEGMENTS * 3 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  // Preallocated line geometry for live A* path preview (zero GC per frame)
  const pathObj = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_PATH_PTS * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setDrawRange(0, 0);
    const mat = new THREE.LineBasicMaterial({
      color: '#34d399',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    line.renderOrder = 2;
    return { geo, mat, line };
  }, []);

  useEffect(() => {
    return () => {
      coneGeo.dispose();
      pathObj.geo.dispose();
      pathObj.mat.dispose();
    };
  }, [coneGeo, pathObj]);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const t = sceneTimer.getElapsed();

    // Expanding energy pulse ring
    const ev = gameStore.pulseEvent;
    const age = t - ev.startedAt;
    if (pulseMeshRef.current && pulseMatRef.current) {
      if (age >= 0 && age < 1.05) {
        pulseMeshRef.current.visible = true;
        pulseMeshRef.current.position.set(ev.x, 0.032, ev.z);
        const p = age / 1.05;
        const radius = 0.25 + p * 3.6;
        pulseMeshRef.current.scale.set(radius, radius, 1);
        pulseMatRef.current.opacity = (1 - p) * 0.72;
      } else {
        pulseMeshRef.current.visible = false;
      }
    }

    // Live A* route preview line & destination diamond
    const path = gameStore.activePath;
    if (path.length > 0) {
      const cp = gameStore.characterPos;
      const posAttr = pathObj.geo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const yLine = 0.048;
      arr[0] = cp.x;
      arr[1] = yLine;
      arr[2] = cp.z;
      const count = Math.min(path.length, MAX_PATH_PTS - 1);
      for (let i = 0; i < count; i++) {
        const b = (i + 1) * 3;
        arr[b] = path[i].x;
        arr[b + 1] = yLine;
        arr[b + 2] = path[i].z;
      }
      pathObj.geo.setDrawRange(0, count + 1);
      posAttr.needsUpdate = true;
      pathObj.line.visible = true;

      if (pinRef.current) {
        const dest = path[count - 1];
        pinRef.current.visible = true;
        pinRef.current.position.set(dest.x, 0.22 + Math.sin(t * 5) * 0.05, dest.z);
        pinRef.current.rotation.y = t * 2.2;
      }
    } else {
      pathObj.line.visible = false;
      pathObj.geo.setDrawRange(0, 0);
      if (pinRef.current) pinRef.current.visible = false;
    }

    // Optional wall-clipped 3D vision cone
    if (coneMeshRef.current) {
      const show = gameStore.showSightCone;
      coneMeshRef.current.visible = show;
      if (show) {
        coneTimerRef.current += dt;
        if (coneTimerRef.current >= 0.05) {
          coneTimerRef.current = 0;
          const cp = gameStore.characterPos;
          const lookYaw = cp.rotY + cp.headYaw;
          const maxDist = characterMind.lightLevel === 'Dim' ? 5.4 * 0.58 : 5.4;
          const yFloor = Math.max(0.038, cp.y + 0.03);
          const posAttr = coneGeo.getAttribute('position') as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;

          for (let i = 0; i < CONE_SEGMENTS; i++) {
            const a0 = lookYaw - FOV_HALF_RAD + (i / CONE_SEGMENTS) * (FOV_HALF_RAD * 2);
            const a1 = lookYaw - FOV_HALF_RAD + ((i + 1) / CONE_SEGMENTS) * (FOV_HALF_RAD * 2);
            const d0x = Math.sin(a0);
            const d0z = Math.cos(a0);
            const d1x = Math.sin(a1);
            const d1z = Math.cos(a1);
            const r0 = raycastSightDistance(cp.x, cp.z, d0x, d0z, maxDist);
            const r1 = raycastSightDistance(cp.x, cp.z, d1x, d1z, maxDist);

            const base = i * 9;
            arr[base] = cp.x;
            arr[base + 1] = yFloor;
            arr[base + 2] = cp.z;
            arr[base + 3] = cp.x + d0x * r0;
            arr[base + 4] = yFloor;
            arr[base + 5] = cp.z + d0z * r0;
            arr[base + 6] = cp.x + d1x * r1;
            arr[base + 7] = yFloor;
            arr[base + 8] = cp.z + d1z * r1;
          }
          posAttr.needsUpdate = true;
        }
      }
    }

    // Station beacon rings
    const nearby = gameStore.nearbyStation;
    const targetCmd = gameStore.pendingCommand?.station ?? null;
    for (let i = 0; i < STATION_LIST.length; i++) {
      const st = STATION_LIST[i];
      if (st.id === 'CENTER') continue;
      const m = markerRefs.current[st.id];
      if (!m) continue;
      const isActive = st.id === nearby || st.id === targetCmd;
      const mat = m.material as THREE.MeshBasicMaterial;
      const s = isActive ? 1.0 + Math.sin(t * 5) * 0.08 : 0.8;
      m.scale.set(s, s, 1);
      mat.opacity = isActive ? 0.85 : 0.28;
      if (markerActiveRef.current[st.id] !== isActive) {
        markerActiveRef.current[st.id] = isActive;
        mat.color.copy(isActive ? RING_ACTIVE_COLOR : RING_IDLE_COLOR);
      }
    }
  });

  return (
    <group>
      {/* Live A* route preview line & floating destination diamond */}
      <primitive object={pathObj.line} />
      <mesh ref={pinRef} visible={false}>
        <octahedronGeometry args={[0.09, 0]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.88} />
      </mesh>

      {/* Wall-clipped 3D Vision & Awareness Cone (toggleable from Mind panel) */}
      <mesh ref={coneMeshRef} geometry={coneGeo} visible={false} renderOrder={1}>
        <meshBasicMaterial
          color="#22d3ee"
          transparent
          opacity={0.18}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh ref={pulseMeshRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.9, 1.0, 40]} />
        <meshBasicMaterial ref={pulseMatRef} color="#22d3ee" transparent opacity={0.6} depthWrite={false} />
      </mesh>

      {STATION_LIST.filter((s) => s.id !== 'CENTER').map((st) => (
        <mesh
          key={st.id}
          ref={(el) => {
            markerRefs.current[st.id] = el;
          }}
          position={[st.standX, 0.03, st.standZ]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.unlock();
            soundEngine.playUiClick(600);
            gameStore.commandStation(st.id);
          }}
        >
          <ringGeometry args={[0.24, 0.3, 24]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};
