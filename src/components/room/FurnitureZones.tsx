import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomTextureSet } from '../../world/textures';
import { ROOM_COORDS } from '../../world/roomLayout';
import { gameStore } from '../../store/gameStore';
import { sceneTimer } from '../../utils/sceneTimer';
import { soundEngine } from '../../audio/soundEngine';
import { characterMind } from '../../mind/characterMind';
import { INTERESTS } from '../../mind/interests';
import { computeStageScores } from '../../mind/designFramework';

interface FurnitureZonesProps {
  textures: RoomTextureSet;
  allowShadows: boolean;
}

/** Standard 42U server rack: 0.68m W x 0.84m D x 2.00m H */
const GPUServerRack = ({ allowShadows }: { allowShadows: boolean }) => {
  const barRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);

  useFrame(() => {
    const t = sceneTimer.getElapsed();
    const awake = gameStore.props.monitorsActive;
    for (let i = 0; i < barRefs.current.length; i++) {
      const mat = barRefs.current[i];
      if (!mat) continue;
      if (!awake) {
        mat.emissiveIntensity = 0.08 + (i === 0 ? Math.sin(t * 1.4) * 0.05 : 0);
        continue;
      }
      const wave = Math.sin(t * (2.6 + i * 0.45) + i * 1.3);
      mat.emissiveIntensity = wave > 0 ? 0.9 + wave * 1.9 : 0.2;
    }
  });

  return (
    <group position={ROOM_COORDS.serverCenter} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 1.0, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
        <boxGeometry args={[0.82, 2.0, 0.66]} />
        <meshStandardMaterial color="#0b0f14" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.0, 0.34]}>
        <boxGeometry args={[0.74, 1.9, 0.02]} />
        <meshPhysicalMaterial color="#0f172a" transparent opacity={0.32} roughness={0.08} metalness={0.2} clearcoat={1} />
      </mesh>
      {Array.from({ length: 7 }).map((_, i) => (
        <group key={i} position={[0, 0.28 + i * 0.24, 0.325]}>
          <mesh>
            <boxGeometry args={[0.68, 0.09, 0.03]} />
            <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[-0.25, 0, 0.018]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.8} />
          </mesh>
          <mesh position={[-0.18, 0, 0.018]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#10b981' : '#f59e0b'}
              emissive={i % 2 === 0 ? '#10b981' : '#f59e0b'}
              emissiveIntensity={1.3}
            />
          </mesh>
          <mesh position={[0.14, 0, 0.018]}>
            <boxGeometry args={[0.26, 0.016, 0.008]} />
            <meshStandardMaterial
              ref={(el) => {
                barRefs.current[i] = el;
              }}
              color="#22d3ee"
              emissive="#06b6d4"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Bedside lamp scaled for a 0.56m tall nightstand */
const BedsideLamp = ({ allowShadows }: { allowShadows: boolean }) => {
  const shadeMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const on = gameStore.props.lampOn;
    if (shadeMatRef.current) {
      shadeMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        shadeMatRef.current.emissiveIntensity,
        on ? 0.85 : 0.05,
        8,
        dt
      );
    }
    if (lightRef.current) {
      lightRef.current.intensity = THREE.MathUtils.damp(lightRef.current.intensity, on ? 2.4 : 0, 8, dt);
    }
  });

  return (
    <group
      position={[0.06, 0.56, -0.04]}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.unlock();
        soundEngine.playLightSwitch();
        gameStore.toggleLamp();
      }}
    >
      <mesh position={[0, 0.045, 0]} castShadow={allowShadows}>
        <cylinderGeometry args={[0.075, 0.095, 0.09, 14]} />
        <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.24, 10]} />
        <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow={allowShadows}>
        <cylinderGeometry args={[0.1, 0.145, 0.2, 16]} />
        <meshStandardMaterial
          ref={shadeMatRef}
          color="#fef3c7"
          emissive="#fbbf24"
          emissiveIntensity={0.85}
          roughness={0.55}
        />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0.36, 0.05]} intensity={2.4} color="#fde68a" distance={4.5} decay={2} />
    </group>
  );
};

/** Live dual 27-inch monitors displaying real-time Mind, Body & Room state with clean disposal */
const DualMonitors = ({ allowShadows }: { allowShadows: boolean }) => {
  const resources = useMemo(() => {
    const c1 = document.createElement('canvas');
    c1.width = 256;
    c1.height = 160;
    const ctx1 = c1.getContext('2d')!;

    const c2 = document.createElement('canvas');
    c2.width = 256;
    c2.height = 160;
    const ctx2 = c2.getContext('2d')!;

    const t1 = new THREE.CanvasTexture(c1);
    t1.colorSpace = THREE.SRGBColorSpace;
    const t2 = new THREE.CanvasTexture(c2);
    t2.colorSpace = THREE.SRGBColorSpace;
    return { ctx1, ctx2, screenTex1: t1, screenTex2: t2 };
  }, []);

  const { ctx1, ctx2, screenTex1, screenTex2 } = resources;
  const drawTimerRef = useRef(1.0); // force initial draw on first frame
  const lastAwakeRef = useRef<boolean | null>(null);
  const lastSiteRef = useRef<string>('');
  const lastModeRef = useRef<string>('');

  useEffect(() => {
    return () => {
      screenTex1.dispose();
      screenTex2.dispose();
    };
  }, [screenTex1, screenTex2]);

  const mat1Ref = useRef<THREE.MeshStandardMaterial>(null);
  const mat2Ref = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const awake = gameStore.props.monitorsActive;
    const action = gameStore.action;
    const designMode = gameStore.browser.app === 'DESIGN' && gameStore.browser.open;
    const browsing = !designMode && (action === 'BROWSING' || gameStore.browser.open);
    const active = action === 'SITTING' || browsing || designMode;
    const activeSiteId = gameStore.browser.activeSiteId;
    const viewMode = designMode ? 'DESIGN' : browsing ? 'WEB' : 'SYS';

    drawTimerRef.current += dt;
    const needRedraw = awake
      ? drawTimerRef.current >= 0.45 ||
        lastAwakeRef.current !== true ||
        lastSiteRef.current !== activeSiteId ||
        lastModeRef.current !== viewMode
      : lastAwakeRef.current !== false;
    if (needRedraw) {
      drawTimerRef.current = 0;
      lastAwakeRef.current = awake;
      lastSiteRef.current = activeSiteId;
      lastModeRef.current = viewMode;

      // Left display: Warmablon Design Core QA, live Web Browser, or Mind & Zone console
      ctx1.fillStyle = awake ? '#0f172a' : '#05080f';
      ctx1.fillRect(0, 0, 256, 160);
      if (awake && designMode) {
        const qa = computeStageScores(gameStore.designCore, {
          lightLevel: characterMind.lightLevel,
          harmony: characterMind.harmony,
        });
        ctx1.fillStyle = '#1c1917';
        ctx1.fillRect(0, 0, 256, 26);
        ctx1.fillStyle = '#fbbf24';
        ctx1.fillRect(0, 24, 256, 3);
        ctx1.font = 'bold 10.5px sans-serif';
        ctx1.fillText('WARMABLON DESIGN CORE', 12, 17);

        ctx1.fillStyle = qa.classification.color;
        ctx1.font = 'bold 42px sans-serif';
        ctx1.fillText(`${qa.overallScore}`, 18, 86);
        ctx1.font = 'bold 12px sans-serif';
        ctx1.fillText(qa.classification.label.toUpperCase(), 92, 68);
        ctx1.fillStyle = '#94a3b8';
        ctx1.font = 'bold 10px sans-serif';
        ctx1.fillText(`STAGE: ${gameStore.designCore.workflowStep}`, 92, 86);

        ctx1.fillStyle = '#1e293b';
        ctx1.fillRect(16, 108, 224, 10);
        ctx1.fillStyle = qa.classification.color;
        ctx1.fillRect(16, 108, Math.round(2.24 * qa.overallScore), 10);

        ctx1.fillStyle = '#cbd5e1';
        ctx1.font = 'bold 9.5px sans-serif';
        ctx1.fillText(
          `REPORTS: ${gameStore.designCore.reports.length}  •  16 CATEGORIES  •  15 STAGES`,
          16,
          140
        );
      } else if (awake && browsing) {
        const page = gameStore.getActiveWebPage();
        const meta = INTERESTS[page.interest];

        // Browser chrome & live address bar
        ctx1.fillStyle = '#1e293b';
        ctx1.fillRect(0, 0, 256, 26);
        ctx1.fillStyle = '#090e15';
        ctx1.fillRect(42, 6, 202, 14);
        ctx1.fillStyle = '#34d399';
        ctx1.beginPath(); ctx1.arc(12, 13, 3.2, 0, Math.PI * 2); ctx1.fill();
        ctx1.fillStyle = '#fbbf24';
        ctx1.beginPath(); ctx1.arc(22, 13, 3.2, 0, Math.PI * 2); ctx1.fill();
        ctx1.fillStyle = '#38bdf8';
        ctx1.beginPath(); ctx1.arc(32, 13, 3.2, 0, Math.PI * 2); ctx1.fill();
        ctx1.fillStyle = '#cbd5e1';
        ctx1.font = 'bold 9.5px sans-serif';
        ctx1.fillText(page.domain, 48, 16);

        // Article accent banner & interest badge
        ctx1.fillStyle = meta.color;
        ctx1.fillRect(0, 26, 256, 5);
        ctx1.fillStyle = '#132032';
        ctx1.fillRect(10, 38, 236, 112);
        ctx1.fillStyle = meta.color;
        ctx1.font = 'bold 10px sans-serif';
        ctx1.fillText(`${meta.shortLabel.toUpperCase()}  •  ${page.tag.toUpperCase()}`, 18, 54);

        // Headline (wrapped simply across two short lines)
        ctx1.fillStyle = '#f8fafc';
        ctx1.font = 'bold 11.5px sans-serif';
        const words = page.title.split(' ');
        let line1 = '';
        let line2 = '';
        for (const w of words) {
          if ((line1 + ' ' + w).trim().length <= 32) {
            line1 = (line1 + ' ' + w).trim();
          } else {
            line2 = (line2 + ' ' + w).trim();
          }
        }
        ctx1.fillText(line1, 18, 74);
        if (line2) ctx1.fillText(line2.slice(0, 34), 18, 89);

        // Clean body paragraph preview lines
        ctx1.fillStyle = '#334155';
        ctx1.fillRect(18, 102, 200, 6);
        ctx1.fillRect(18, 114, 178, 6);
        ctx1.fillRect(18, 126, 150, 6);
        ctx1.fillStyle = meta.color;
        ctx1.fillRect(18, 138, 54, 6);
      } else if (awake) {
        ctx1.fillStyle = '#1e293b';
        ctx1.fillRect(0, 0, 256, 22);
        ctx1.fillStyle = '#34d399';
        ctx1.beginPath(); ctx1.arc(14, 11, 4, 0, Math.PI * 2); ctx1.fill();
        ctx1.fillStyle = '#fbbf24';
        ctx1.beginPath(); ctx1.arc(28, 11, 4, 0, Math.PI * 2); ctx1.fill();
        ctx1.fillStyle = '#38bdf8';
        ctx1.beginPath(); ctx1.arc(42, 11, 4, 0, Math.PI * 2); ctx1.fill();

        ctx1.fillStyle = '#cbd5e1';
        ctx1.font = 'bold 11px sans-serif';
        ctx1.fillText(`${characterMind.mood.toUpperCase()}  •  ${characterMind.zone}`, 58, 15);

        const bars = [
          { label: 'SENSE', val: characterMind.sense, color: '#22d3ee' },
          { label: 'INTEL', val: characterMind.intelligence, color: '#818cf8' },
          { label: 'WISDOM', val: characterMind.wisdom, color: '#fbbf24' },
          { label: 'HARMONY', val: characterMind.harmony, color: '#34d399' },
        ];
        bars.forEach((b, i) => {
          const y = 40 + i * 24;
          ctx1.fillStyle = '#94a3b8';
          ctx1.font = 'bold 10px sans-serif';
          ctx1.fillText(b.label, 14, y + 8);
          ctx1.fillStyle = '#1e293b';
          ctx1.fillRect(72, y, 138, 10);
          ctx1.fillStyle = b.color;
          ctx1.fillRect(72, y, Math.round(1.38 * Math.min(100, b.val)), 10);
          ctx1.fillStyle = '#e2e8f0';
          ctx1.fillText(`${Math.round(b.val)}`, 218, y + 8);
        });

        ctx1.fillStyle = '#064e3b';
        ctx1.fillRect(0, 140, 256, 20);
        ctx1.fillStyle = '#a7f3d0';
        ctx1.font = 'bold 10px sans-serif';
        ctx1.fillText(`LUSAKA STUDIO  •  ${INTERESTS[characterMind.getTopInterest()].shortLabel.toUpperCase()}`, 12, 154);
      } else {
        ctx1.fillStyle = '#334155';
        ctx1.font = 'bold 12px sans-serif';
        ctx1.fillText('STANDBY', 100, 84);
      }
      screenTex1.needsUpdate = true;

      // Right display: live Body & Activity bar chart + browsing count
      ctx2.fillStyle = awake ? '#0c1618' : '#05080f';
      ctx2.fillRect(0, 0, 256, 160);
      if (awake) {
        ctx2.fillStyle = '#132a2e';
        ctx2.fillRect(0, 0, 256, 24);
        ctx2.fillStyle = '#5eead4';
        ctx2.font = 'bold 10.5px sans-serif';
        ctx2.fillText(
          browsing
            ? `WEB ${gameStore.browser.pagesRead} READ  •  ${INTERESTS[characterMind.getTopInterest()].shortLabel.toUpperCase()}`
            : `SCORE ${gameStore.stats.score}  •  STEPS ${gameStore.stats.steps}`,
          12,
          16
        );

        const s = gameStore.stats;
        const chart = [
          { lbl: 'ENG', val: s.energy, col: '#34d399' },
          { lbl: 'HNG', val: s.hunger, col: '#fbbf24' },
          { lbl: 'FIT', val: s.fitness, col: '#38bdf8' },
          { lbl: 'FOC', val: s.focus, col: '#818cf8' },
        ];
        chart.forEach((c, idx) => {
          const x = 24 + idx * 56;
          const h = Math.max(6, Math.round((c.val / 100) * 86));
          ctx2.fillStyle = '#1e293b';
          ctx2.fillRect(x, 42, 34, 86);
          ctx2.fillStyle = c.col;
          ctx2.fillRect(x, 128 - h, 34, h);
          ctx2.fillStyle = '#cbd5e1';
          ctx2.font = 'bold 10px sans-serif';
          ctx2.fillText(c.lbl, x + 6, 146);
        });
      }
      screenTex2.needsUpdate = true;
    }

    const t = sceneTimer.getElapsed();
    const targetGlow = !awake ? 0.08 : active ? 1.15 + Math.sin(t * 3.5) * 0.08 : 0.78;
    if (mat1Ref.current) mat1Ref.current.emissiveIntensity = THREE.MathUtils.damp(mat1Ref.current.emissiveIntensity, targetGlow, 6, dt);
    if (mat2Ref.current) mat2Ref.current.emissiveIntensity = THREE.MathUtils.damp(mat2Ref.current.emissiveIntensity, targetGlow, 6, dt);
  });

  const handleOpenBrowser = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    soundEngine.unlock();
    soundEngine.playUiClick(620);
    gameStore.openBrowser();
  };

  return (
    <group onClick={handleOpenBrowser}>
      <mesh position={[0, 0.77, -0.24]}>
        <boxGeometry args={[0.26, 0.02, 0.16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.94, -0.26]}>
        <cylinderGeometry args={[0.022, 0.026, 0.34, 10]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
      </mesh>
      <group position={[-0.33, 1.07, -0.22]} rotation={[0, 0.22, 0]}>
        <mesh castShadow={allowShadows}>
          <boxGeometry args={[0.62, 0.37, 0.032]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <planeGeometry args={[0.57, 0.33]} />
          <meshStandardMaterial
            ref={mat1Ref}
            map={screenTex1}
            emissiveMap={screenTex1}
            emissive="#ffffff"
            emissiveIntensity={0.78}
          />
        </mesh>
      </group>
      <group position={[0.33, 1.07, -0.22]} rotation={[0, -0.22, 0]}>
        <mesh castShadow={allowShadows}>
          <boxGeometry args={[0.62, 0.37, 0.032]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <planeGeometry args={[0.57, 0.33]} />
          <meshStandardMaterial
            ref={mat2Ref}
            map={screenTex2}
            emissiveMap={screenTex2}
            emissive="#ffffff"
            emissiveIntensity={0.78}
          />
        </mesh>
      </group>
    </group>
  );
};

/** Real fridge: 0.74m W x 0.74m D x 1.85m H with hinged door */
const InteractiveFridge = ({ allowShadows }: { allowShadows: boolean }) => {
  const doorPivotRef = useRef<THREE.Group>(null);
  const insideLightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const open = gameStore.props.fridgeOpen;
    if (doorPivotRef.current) {
      doorPivotRef.current.rotation.y = THREE.MathUtils.damp(
        doorPivotRef.current.rotation.y,
        open ? -1.45 : 0,
        5.5,
        dt
      );
    }
    if (insideLightRef.current) {
      insideLightRef.current.intensity = THREE.MathUtils.damp(
        insideLightRef.current.intensity,
        open ? 2.8 : 0,
        6,
        dt
      );
    }
  });

  return (
    <group position={ROOM_COORDS.fridgeCenter}>
      <mesh position={[0, 0.925, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
        <boxGeometry args={[0.72, 1.85, 0.72]} />
        <meshStandardMaterial color="#d8e0e8" metalness={0.62} roughness={0.28} />
      </mesh>
      {/* Interior glowing panel */}
      <mesh position={[0.355, 0.95, 0]}>
        <boxGeometry args={[0.025, 1.65, 0.6]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.35} roughness={0.35} />
      </mesh>
      {/* Interior shelves */}
      {[0.65, 1.02, 1.38].map((sy, i) => (
        <mesh key={i} position={[0.365, sy, 0]}>
          <boxGeometry args={[0.015, 0.02, 0.56]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.25} />
        </mesh>
      ))}
      <pointLight ref={insideLightRef} position={[0.56, 1.15, 0]} intensity={0} color="#e0f2fe" distance={2.5} decay={2} />
      {/* Hinged door */}
      <group ref={doorPivotRef} position={[0.37, 0.925, -0.35]}>
        <mesh position={[0.025, 0, 0.35]} castShadow={allowShadows}>
          <boxGeometry args={[0.055, 1.82, 0.71]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.72} roughness={0.24} />
        </mesh>
        {/* Fridge handle at ~1.05–1.35 m height */}
        <mesh position={[0.075, 0.14, 0.6]}>
          <cylinderGeometry args={[0.015, 0.015, 0.42, 10]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
};

/** Real electric cooktop flush on 0.90m counter height */
const InteractiveStove = () => {
  const burnerRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const steamRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(() => {
    const t = sceneTimer.getElapsed();
    const dt = sceneTimer.getDelta();
    const active = gameStore.props.stoveActive;
    burnerRefs.current.forEach((mat, i) => {
      if (!mat) return;
      const target = active ? 2.1 + Math.sin(t * 4 + i) * 0.3 : 0.12;
      mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, target, 6, dt);
    });
    steamRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      if (!active) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const cycle = (t * 0.95 + i * 0.25) % 1;
      mesh.position.y = 0.2 + cycle * 0.62;
      mesh.position.x = -0.14 + Math.sin(t * 2 + i * 1.7) * 0.06;
      mesh.position.z = -0.14 + Math.cos(t * 1.6 + i) * 0.05;
      const s = 0.04 + cycle * 0.085;
      mesh.scale.set(s, s, s);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - cycle) * 0.42;
    });
  });

  return (
    <group position={[0.02, 0.905, -0.32]}>
      <mesh>
        <boxGeometry args={[0.56, 0.026, 0.64]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.3} />
      </mesh>
      {[
        [-0.14, -0.15],
        [0.14, -0.15],
        [-0.14, 0.15],
        [0.14, 0.15],
      ].map((pos, idx) => (
        <mesh key={idx} position={[pos[0], 0.016, pos[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.088, 16]} />
          <meshStandardMaterial
            ref={(el) => {
              burnerRefs.current[idx] = el;
            }}
            color="#991b1b"
            emissive="#ef4444"
            emissiveIntensity={0.12}
            roughness={0.4}
          />
        </mesh>
      ))}
      {/* Cooking pot (0.22 m diameter x 0.15 m tall) with lid & wooden spoon */}
      <mesh position={[-0.14, 0.09, -0.15]}>
        <cylinderGeometry args={[0.11, 0.1, 0.15, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[-0.14, 0.17, -0.15]}>
        <cylinderGeometry args={[0.114, 0.114, 0.014, 16]} />
        <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[-0.14, 0.19, -0.15]}>
        <sphereGeometry args={[0.02, 10, 8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      <mesh position={[-0.02, 0.15, -0.1]} rotation={[0.25, 0.3, -0.58]}>
        <cylinderGeometry args={[0.008, 0.011, 0.24, 8]} />
        <meshStandardMaterial color="#b45309" roughness={0.7} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            steamRefs.current[i] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

const ShowerWater = () => {
  const dropRefs = useRef<Array<THREE.Mesh | null>>([]);
  useFrame(() => {
    const active = gameStore.props.showerActive;
    const t = sceneTimer.getElapsed();
    dropRefs.current.forEach((m, i) => {
      if (!m) return;
      m.visible = active;
      if (!active) return;
      const cycle = (t * 2.9 + i * 0.17) % 1;
      const angle = i * 1.1;
      const spread = 0.03 + cycle * 0.18;
      m.position.set(Math.cos(angle) * spread, 1.98 - cycle * 1.85, Math.sin(angle) * spread);
    });
  });

  return (
    <group position={[0.05, 0, 0.18]}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            dropRefs.current[i] = el;
          }}
          visible={false}
        >
          <boxGeometry args={[0.012, 0.12, 0.012]} />
          <meshBasicMaterial color="#bae6fd" transparent opacity={0.65} />
        </mesh>
      ))}
    </group>
  );
};

const SinkWater = () => {
  const streamRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const m = streamRef.current;
    if (!m) return;
    const active = gameStore.props.sinkActive;
    m.visible = active;
    if (active) {
      const t = sceneTimer.getElapsed();
      const s = 0.88 + Math.sin(t * 22) * 0.12;
      m.scale.set(s, 1, s);
    }
  });
  return (
    <mesh ref={streamRef} position={[-0.06, 0.995, 0.46]} visible={false}>
      <cylinderGeometry args={[0.012, 0.016, 0.18, 8]} />
      <meshBasicMaterial color="#bae6fd" transparent opacity={0.72} />
    </mesh>
  );
};

const KeyboardGlow = () => {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    const dt = sceneTimer.getDelta();
    if (!matRef.current) return;
    const target = !gameStore.props.monitorsActive
      ? 0.02
      : gameStore.props.isDay
        ? 0.2
        : 0.65;
    matRef.current.emissiveIntensity = THREE.MathUtils.damp(matRef.current.emissiveIntensity, target, 5, dt);
  });
  return (
    <mesh position={[-0.06, 0.77, 0.14]} rotation={[0.05, 0, 0]}>
      <boxGeometry args={[0.45, 0.008, 0.16]} />
      <meshStandardMaterial ref={matRef} color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.2} />
    </mesh>
  );
};

const HANGING_GARMENTS: Array<{
  x: number;
  color: string;
  trim: string;
  length: number;
  width: number;
  depth: number;
  accent?: string;
}> = [
  { x: -0.6, color: '#161b22', trim: '#22d3ee', length: 0.92, width: 0.075, depth: 0.39, accent: '#22d3ee' },
  { x: -0.49, color: '#f1f5f9', trim: '#cbd5e1', length: 0.68, width: 0.052, depth: 0.36 },
  { x: -0.39, color: '#3b2316', trim: '#f59e0b', length: 0.86, width: 0.072, depth: 0.38, accent: '#f59e0b' },
  { x: -0.28, color: '#0e7490', trim: '#bae6fd', length: 0.66, width: 0.056, depth: 0.36 },
  { x: -0.17, color: '#112a24', trim: '#34d399', length: 0.78, width: 0.068, depth: 0.37, accent: '#34d399' },
  { x: -0.06, color: '#5c4d3a', trim: '#fbbf24', length: 0.84, width: 0.068, depth: 0.37 },
  { x: 0.05, color: '#9a3412', trim: '#fdba74', length: 0.64, width: 0.056, depth: 0.35 },
];

/** Hollow interactive wardrobe with hinged doors, hanging garments, folded stacks & boxes */
const InteractiveWardrobe: React.FC<{ textures: RoomTextureSet; allowShadows: boolean }> = ({
  textures,
  allowShadows,
}) => {
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const openTimerRef = useRef(0);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    if (openTimerRef.current > 0) openTimerRef.current = Math.max(0, openTimerRef.current - dt);
    const wideOpen = gameStore.action === 'CHANGING_OUTFIT' || openTimerRef.current > 0;
    const targetAngle = wideOpen ? 1.52 : 0.72; // Gently ajar at rest so clothes stay visible
    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = THREE.MathUtils.damp(leftDoorRef.current.rotation.y, -targetAngle, 5.2, dt);
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = THREE.MathUtils.damp(rightDoorRef.current.rotation.y, targetAngle, 5.2, dt);
    }
  });

  return (
    <group
      position={ROOM_COORDS.wardrobeCenter}
      rotation={[0, -Math.PI / 2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.unlock();
        soundEngine.playOutfitZip();
        openTimerRef.current = 4.2;
        gameStore.cycleOutfit();
      }}
    >
      {/* Hollow cabinet shell */}
      <mesh position={[0, 1.025, -0.275]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[1.5, 2.05, 0.03]} />
        <meshStandardMaterial color="#421c07" roughness={0.78} />
      </mesh>
      <mesh position={[-0.735, 1.025, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[0.03, 2.05, 0.58]} />
        <meshStandardMaterial map={textures.wood} bumpMap={textures.woodBump} bumpScale={0.018} roughness={0.58} />
      </mesh>
      <mesh position={[0.735, 1.025, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[0.03, 2.05, 0.58]} />
        <meshStandardMaterial map={textures.wood} bumpMap={textures.woodBump} bumpScale={0.018} roughness={0.58} />
      </mesh>
      <mesh position={[0, 2.035, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
        <boxGeometry args={[1.5, 0.03, 0.58]} />
        <meshStandardMaterial map={textures.wood} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.045, 0]} receiveShadow={allowShadows}>
        <boxGeometry args={[1.5, 0.09, 0.58]} />
        <meshStandardMaterial map={textures.wood} roughness={0.6} />
      </mesh>
      {/* Vertical center divider */}
      <mesh position={[0.16, 0.96, -0.01]}>
        <boxGeometry args={[0.025, 1.74, 0.52]} />
        <meshStandardMaterial color="#582609" roughness={0.68} />
      </mesh>
      {/* Full-width top shelf */}
      <mesh position={[0, 1.83, -0.01]}>
        <boxGeometry args={[1.44, 0.024, 0.52]} />
        <meshStandardMaterial color="#582609" roughness={0.68} />
      </mesh>
      {/* Right-bay shelves for folded clothes */}
      {[0.54, 1.0, 1.44].map((sy) => (
        <mesh key={sy} position={[0.445, sy, -0.01]}>
          <boxGeometry args={[0.55, 0.024, 0.51]} />
          <meshStandardMaterial color="#582609" roughness={0.68} />
        </mesh>
      ))}

      {/* Subtle warm interior LED strip under top shelf */}
      <mesh position={[-0.25, 1.812, 0.16]}>
        <boxGeometry args={[0.68, 0.01, 0.02]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.65} />
      </mesh>

      {/* Brushed brass hanging rail */}
      <mesh position={[-0.285, 1.68, -0.02]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.87, 12]} />
        <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.24} />
      </mesh>

      {/* Hanging garments on wooden hangers */}
      {HANGING_GARMENTS.map((g, i) => (
        <group key={i} position={[g.x, 1.68, -0.02]}>
          {/* Metal hook */}
          <mesh position={[0, -0.025, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.06, 6]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.25} />
          </mesh>
          {/* Wooden hanger shoulders */}
          <mesh position={[0, -0.068, 0]}>
            <boxGeometry args={[0.018, 0.024, g.depth - 0.02]} />
            <meshStandardMaterial color="#b45309" roughness={0.62} />
          </mesh>
          {/* Garment body */}
          <mesh position={[0, -0.085 - g.length / 2, 0]} castShadow={allowShadows}>
            <boxGeometry args={[g.width, g.length, g.depth]} />
            <meshStandardMaterial color={g.color} roughness={0.82} />
          </mesh>
          {/* Subtle collar / cuff accent stripe */}
          {g.accent && (
            <mesh position={[0, -0.18, g.depth / 2 + 0.002]}>
              <boxGeometry args={[g.width * 0.72, 0.04, 0.006]} />
              <meshStandardMaterial color={g.accent} roughness={0.6} />
            </mesh>
          )}
        </group>
      ))}

      {/* Folded trousers resting on floor bay beneath shorter garments */}
      <mesh position={[-0.36, 0.125, 0.02]}>
        <boxGeometry args={[0.32, 0.07, 0.34]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.9} />
      </mesh>
      <mesh position={[-0.36, 0.185, 0.02]}>
        <boxGeometry args={[0.3, 0.05, 0.32]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>

      {/* Top shelf: folded chitenge throw & weekend duffel */}
      <mesh position={[-0.36, 1.9, 0.0]}>
        <boxGeometry args={[0.42, 0.11, 0.36]} />
        <meshStandardMaterial map={textures.chitengeBed} roughness={0.88} />
      </mesh>
      <mesh position={[0.34, 1.91, 0.02]} rotation={[0, 0.15, 0]}>
        <boxGeometry args={[0.42, 0.13, 0.28]} />
        <meshStandardMaterial color="#1e293b" roughness={0.78} />
      </mesh>

      {/* Right bay: neatly folded clothes stacks */}
      {/* Shelf y = 1.44 */}
      <mesh position={[0.34, 1.485, 0.0]}>
        <boxGeometry args={[0.24, 0.06, 0.3]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.88} />
      </mesh>
      <mesh position={[0.34, 1.545, 0.0]}>
        <boxGeometry args={[0.23, 0.055, 0.29]} />
        <meshStandardMaterial color="#0f766e" roughness={0.88} />
      </mesh>
      <mesh position={[0.34, 1.6, 0.0]}>
        <boxGeometry args={[0.22, 0.05, 0.28]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.88} />
      </mesh>
      <mesh position={[0.57, 1.48, 0.02]}>
        <boxGeometry args={[0.19, 0.055, 0.26]} />
        <meshStandardMaterial color="#475569" roughness={0.88} />
      </mesh>
      <mesh position={[0.57, 1.535, 0.02]}>
        <boxGeometry args={[0.18, 0.05, 0.25]} />
        <meshStandardMaterial color="#b45309" roughness={0.88} />
      </mesh>

      {/* Shelf y = 1.00 */}
      <mesh position={[0.35, 1.045, 0.0]}>
        <boxGeometry args={[0.25, 0.06, 0.32]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.9} />
      </mesh>
      <mesh position={[0.35, 1.105, 0.0]}>
        <boxGeometry args={[0.24, 0.055, 0.3]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      <mesh position={[0.35, 1.16, 0.0]}>
        <boxGeometry args={[0.23, 0.05, 0.29]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>
      <mesh position={[0.58, 1.05, 0.03]}>
        <boxGeometry args={[0.18, 0.07, 0.26]} />
        <meshStandardMaterial color="#9a3412" roughness={0.86} />
      </mesh>

      {/* Shelf y = 0.54 */}
      <mesh position={[0.44, 0.615, 0.02]}>
        <boxGeometry args={[0.4, 0.12, 0.34]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.86} />
      </mesh>
      <mesh position={[0.44, 0.68, 0.192]}>
        <boxGeometry args={[0.1, 0.025, 0.012]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} />
      </mesh>

      {/* Bottom bay woven storage bin */}
      <mesh position={[0.44, 0.2, 0.02]}>
        <boxGeometry args={[0.42, 0.22, 0.36]} />
        <meshStandardMaterial map={textures.mat} roughness={0.92} />
      </mesh>

      {/* Hinged Left Door */}
      <group ref={leftDoorRef} position={[-0.72, 0, 0.29]}>
        <mesh position={[0.355, 1.045, 0.01]} castShadow={allowShadows} receiveShadow={allowShadows}>
          <boxGeometry args={[0.71, 1.93, 0.022]} />
          <meshStandardMaterial color="#582405" roughness={0.52} />
        </mesh>
        <mesh position={[0.64, 1.05, 0.034]}>
          <cylinderGeometry args={[0.01, 0.01, 0.18, 10]} />
          <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Hinged Right Door */}
      <group ref={rightDoorRef} position={[0.72, 0, 0.29]}>
        <mesh position={[-0.355, 1.045, 0.01]} castShadow={allowShadows} receiveShadow={allowShadows}>
          <boxGeometry args={[0.71, 1.93, 0.022]} />
          <meshStandardMaterial color="#582405" roughness={0.52} />
        </mesh>
        <mesh position={[-0.64, 1.05, 0.034]}>
          <cylinderGeometry args={[0.01, 0.01, 0.18, 10]} />
          <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
};

interface ShoePairSpec {
  x: number;
  y: number;
  upper: string;
  sole: string;
  accent?: string;
  height?: number;
  slide?: boolean;
}

const SHOE_PAIRS: ShoePairSpec[] = [
  // Top tier (y = 0.468)
  { x: -0.22, y: 0.468, upper: '#f1f5f9', sole: '#cbd5e1', accent: '#22d3ee', height: 0.085 },
  { x: 0.22, y: 0.468, upper: '#065f46', sole: '#f8fafc', accent: '#34d399', height: 0.088 },
  // Middle tier (y = 0.278)
  { x: -0.22, y: 0.278, upper: '#92400e', sole: '#1c1917', accent: '#fbbf24', height: 0.078 },
  { x: 0.22, y: 0.278, upper: '#1e293b', sole: '#0f172a', accent: '#64748b', height: 0.118 },
  // Bottom tier (y = 0.088)
  { x: -0.22, y: 0.088, upper: '#c2410c', sole: '#292524', slide: true },
  { x: 0.22, y: 0.088, upper: '#1e3a8a', sole: '#f1f5f9', height: 0.076 },
];

/** Slatted 3-tier timber & steel shoe rack holding 6 pairs of footwear facing into the room */
const ShoeRack: React.FC<{ textures: RoomTextureSet; allowShadows: boolean }> = ({ textures, allowShadows }) => {
  return (
    <group position={ROOM_COORDS.shoeRackCenter}>
      {/* Four matte-black steel corner posts */}
      {[
        [-0.45, -0.13],
        [0.45, -0.13],
        [-0.45, 0.13],
        [0.45, 0.13],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0.26, pz]} castShadow={allowShadows}>
          <boxGeometry args={[0.026, 0.52, 0.026]} />
          <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.34} />
        </mesh>
      ))}

      {/* Three slatted wooden shelves */}
      {[0.08, 0.27, 0.46].map((sy) => (
        <group key={sy} position={[0, sy, 0]}>
          {[-0.1, -0.034, 0.034, 0.1].map((sz) => (
            <mesh key={sz} position={[0, 0, sz]} receiveShadow={allowShadows}>
              <boxGeometry args={[0.92, 0.016, 0.044]} />
              <meshStandardMaterial map={textures.wood} roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Six pairs of sculpted shoes */}
      {SHOE_PAIRS.map((pair, pi) => (
        <group key={pi} position={[pair.x, pair.y, -0.01]}>
          {[-0.068, 0.068].map((ox, si) => (
            <group key={si} position={[ox, 0, 0]} rotation={[0, si === 0 ? 0.08 : -0.08, 0]}>
              {/* Sole */}
              <mesh position={[0, 0.011, 0]} castShadow={allowShadows}>
                <boxGeometry args={[0.082, 0.022, 0.23]} />
                <meshStandardMaterial color={pair.sole} roughness={0.72} />
              </mesh>
              {pair.slide ? (
                /* Open slide strap */
                <mesh position={[0, 0.038, -0.015]}>
                  <boxGeometry args={[0.084, 0.036, 0.085]} />
                  <meshStandardMaterial color={pair.upper} roughness={0.65} />
                </mesh>
              ) : (
                <>
                  {/* Main upper */}
                  <mesh position={[0, 0.022 + (pair.height ?? 0.08) * 0.38, 0.028]}>
                    <boxGeometry args={[0.076, (pair.height ?? 0.08) * 0.76, 0.155]} />
                    <meshStandardMaterial color={pair.upper} roughness={0.62} />
                  </mesh>
                  {/* Toe box */}
                  <mesh position={[0, 0.038, -0.065]}>
                    <boxGeometry args={[0.074, 0.038, 0.078]} />
                    <meshStandardMaterial color={pair.upper} roughness={0.62} />
                  </mesh>
                  {/* Accent side stripe / buckle */}
                  {pair.accent && (
                    <mesh position={[si === 0 ? -0.039 : 0.039, 0.048, 0.01]}>
                      <boxGeometry args={[0.005, 0.016, 0.095]} />
                      <meshStandardMaterial color={pair.accent} roughness={0.48} />
                    </mesh>
                  )}
                </>
              )}
            </group>
          ))}
        </group>
      ))}
    </group>
  );
};

export const FurnitureZones: React.FC<FurnitureZonesProps> = ({ textures, allowShadows }) => {
  return (
    <group>
      {/* === 1. BED AREA (Queen bed: 1.70 m W x 2.10 m L, mattress top = 0.56 m) === */}
      <group position={ROOM_COORDS.bedCenter}>
        <mesh position={[0, 0.16, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[1.7, 0.32, 2.1]} />
          <meshStandardMaterial map={textures.wood} bumpMap={textures.woodBump} bumpScale={0.02} roughness={0.55} />
        </mesh>
        {/* Headboard (1.12 m tall) */}
        <mesh position={[0, 0.56, -1.01]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[1.7, 1.12, 0.1]} />
          <meshStandardMaterial map={textures.wood} roughness={0.55} />
        </mesh>
        {/* Mattress (0.24 m thick -> top at y = 0.56 m) */}
        <mesh position={[0, 0.44, 0.03]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[1.56, 0.24, 1.98]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.82} />
        </mesh>
        {/* Crisp white sheet */}
        <mesh position={[0, 0.45, 0.3]} receiveShadow={allowShadows}>
          <boxGeometry args={[1.59, 0.245, 1.4]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.88} />
        </mesh>
        {/* Chitenge blanket/runner */}
        <mesh position={[0, 0.46, 0.55]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[1.62, 0.25, 0.88]} />
          <meshStandardMaterial map={textures.chitengeBed} bumpMap={textures.chitengeBump} bumpScale={0.015} roughness={0.82} />
        </mesh>
        {/* Two pillows + chitenge accent */}
        <mesh position={[-0.38, 0.61, -0.72]} rotation={[0.18, 0, 0]} castShadow={allowShadows}>
          <boxGeometry args={[0.58, 0.11, 0.38]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
        <mesh position={[0.38, 0.61, -0.72]} rotation={[0.18, 0, 0]} castShadow={allowShadows}>
          <boxGeometry args={[0.58, 0.11, 0.38]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.64, -0.58]} rotation={[0.25, 0.08, 0]} castShadow={allowShadows}>
          <boxGeometry args={[0.34, 0.1, 0.34]} />
          <meshStandardMaterial map={textures.chitengeBed} roughness={0.72} />
        </mesh>
      </group>

      {/* Nightstand (0.52 x 0.46 x 0.56 m) & Bedside Lamp */}
      <group position={ROOM_COORDS.nightstandCenter}>
        <mesh position={[0, 0.28, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[0.52, 0.56, 0.46]} />
          <meshStandardMaterial map={textures.wood} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.36, 0.24]}>
          <sphereGeometry args={[0.02, 10, 10]} />
          <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
        </mesh>
        <BedsideLamp allowShadows={allowShadows} />
        {/* Smartphone (real size: 0.075 x 0.155 m) */}
        <mesh position={[-0.14, 0.566, 0.11]} rotation={[-Math.PI / 2, 0, 0.2]}>
          <boxGeometry args={[0.075, 0.155, 0.01]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>

      {/* === 2. DESK WORKSPACE (Real desk: 1.80m W x 0.78m D x 0.76m H) === */}
      <group position={ROOM_COORDS.deskCenter}>
        <mesh position={[0, 0.74, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[1.8, 0.045, 0.78]} />
          <meshStandardMaterial map={textures.wood} bumpMap={textures.woodBump} bumpScale={0.02} roughness={0.55} />
        </mesh>
        <mesh position={[-0.84, 0.37, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[0.06, 0.74, 0.72]} />
          <meshStandardMaterial map={textures.wood} roughness={0.6} />
        </mesh>
        <mesh position={[0.84, 0.37, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[0.06, 0.74, 0.72]} />
          <meshStandardMaterial map={textures.wood} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.48, -0.34]}>
          <boxGeometry args={[1.64, 0.38, 0.03]} />
          <meshStandardMaterial color="#471d05" roughness={0.7} />
        </mesh>

        {/* Office Chair (seat height 0.46 m, width 0.50 m) */}
        <group position={[0, 0, 0.78]}>
          <mesh position={[0, 0.44, 0]} castShadow={allowShadows} receiveShadow={allowShadows}>
            <boxGeometry args={[0.5, 0.06, 0.48]} />
            <meshStandardMaterial color="#1e293b" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.74, 0.22]} castShadow={allowShadows}>
            <boxGeometry args={[0.48, 0.56, 0.06]} />
            <meshStandardMaterial color="#1e293b" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.03, 0.032, 0.38, 10]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.3} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[0, 0.04, 0]} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
              <boxGeometry args={[0.46, 0.028, 0.038]} />
              <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.35} />
            </mesh>
          ))}
        </group>

        <DualMonitors allowShadows={allowShadows} />

        {/* Desk Mat, Keyboard (0.44m) & Mouse */}
        <mesh position={[0, 0.766, 0.14]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.88, 0.006, 0.38]} />
          <meshStandardMaterial color="#0f172a" roughness={0.9} />
        </mesh>
        <mesh position={[-0.06, 0.778, 0.14]} rotation={[0.05, 0, 0]}>
          <boxGeometry args={[0.44, 0.02, 0.15]} />
          <meshStandardMaterial color="#1e293b" roughness={0.65} />
        </mesh>
        <KeyboardGlow />
        <mesh position={[0.28, 0.778, 0.15]}>
          <boxGeometry args={[0.065, 0.028, 0.11]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </mesh>
        {/* Coffee Mug (real size: 0.085m dia x 0.10m H) */}
        <mesh position={[-0.58, 0.812, 0.16]} castShadow={allowShadows}>
          <cylinderGeometry args={[0.042, 0.038, 0.1, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        {/* Desktop PC Tower (0.22m W x 0.45m H x 0.46m D) */}
        <mesh position={[0.72, 0.988, -0.06]} castShadow={allowShadows}>
          <boxGeometry args={[0.22, 0.45, 0.46]} />
          <meshStandardMaterial color="#0a0a0a" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0.72, 1.08, 0.175]}>
          <sphereGeometry args={[0.042, 10, 10]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.8} />
        </mesh>
        <mesh position={[0.72, 0.92, 0.175]}>
          <sphereGeometry args={[0.042, 10, 10]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* === 3. GPU SERVER RACK === */}
      <GPUServerRack allowShadows={allowShadows} />

      {/* === 4. KITCHENETTE (Waist-height counter: 0.90 m tall) === */}
      <group position={ROOM_COORDS.kitchenCenter}>
        <mesh position={[0, 0.43, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[0.66, 0.86, 1.88]} />
          <meshStandardMaterial map={textures.wood} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.88, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[0.7, 0.045, 1.92]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.12} />
        </mesh>
        {/* Simple sink basin on north half of counter (clickable to toggle tap) */}
        <group
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.unlock();
            gameStore.props.sinkActive = !gameStore.props.sinkActive;
            if (gameStore.props.sinkActive) soundEngine.playWaterTap();
            gameStore.setBanner(gameStore.props.sinkActive ? 'Sink Tap Running' : 'Sink Tap Off', 1200);
            gameStore.emit(true);
          }}
        >
          <mesh position={[0.02, 0.905, 0.46]}>
            <boxGeometry args={[0.42, 0.015, 0.48]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[-0.2, 1.05, 0.46]}>
            <cylinderGeometry args={[0.016, 0.016, 0.28, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh position={[-0.13, 1.12, 0.46]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
        <SinkWater />
        <InteractiveStove />
      </group>

      {/* Interactive Hinged Fridge (1.85 m tall) */}
      <InteractiveFridge allowShadows={allowShadows} />

      {/* === 5. DINING AREA (1.25 x 0.90 x 0.76 m table, 0.46 m chair seats) === */}
      <group
        position={ROOM_COORDS.diningCenter}
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.unlock();
          soundEngine.playUiClick(580);
          gameStore.commandStation('DINING');
        }}
      >
        <mesh position={[0, 0.74, 0]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[1.25, 0.045, 0.9]} />
          <meshStandardMaterial map={textures.wood} roughness={0.5} />
        </mesh>
        {/* Warm tableware: two ceramic plates, cups & central fruit bowl */}
        {[-0.28, 0.28].map((px, i) => (
          <group key={i} position={[px, 0.768, 0]}>
            <mesh>
              <cylinderGeometry args={[0.115, 0.095, 0.016, 18]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.25} />
            </mesh>
            <mesh position={[i === 0 ? -0.14 : 0.14, 0.042, 0.14]}>
              <cylinderGeometry args={[0.036, 0.032, 0.085, 12]} />
              <meshStandardMaterial color={i === 0 ? '#0d9488' : '#b45309'} roughness={0.35} />
            </mesh>
          </group>
        ))}
        <group position={[0, 0.77, -0.02]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.11, 0.068, 0.055, 16]} />
            <meshStandardMaterial color="#78350f" roughness={0.52} />
          </mesh>
          <mesh position={[-0.03, 0.068, 0.02]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.62} />
          </mesh>
          <mesh position={[0.035, 0.072, -0.01]}>
            <sphereGeometry args={[0.038, 10, 10]} />
            <meshStandardMaterial color="#65a30d" roughness={0.58} />
          </mesh>
          <mesh position={[0, 0.085, 0.03]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color="#eab308" roughness={0.6} />
          </mesh>
        </group>
        {[
          [-0.54, -0.37],
          [0.54, -0.37],
          [-0.54, 0.37],
          [0.54, 0.37],
        ].map((pos, idx) => (
          <mesh key={idx} position={[pos[0], 0.36, pos[1]]} castShadow={allowShadows}>
            <cylinderGeometry args={[0.026, 0.026, 0.72, 10]} />
            <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.38} />
          </mesh>
        ))}
        {[
          { z: -0.7, rotY: 0 },
          { z: 0.7, rotY: Math.PI },
        ].map((c, ci) => (
          <group key={ci} position={[0, 0, c.z]} rotation={[0, c.rotY, 0]}>
            <mesh position={[0, 0.45, 0]} castShadow={allowShadows}>
              <boxGeometry args={[0.45, 0.042, 0.44]} />
              <meshStandardMaterial map={textures.wood} roughness={0.58} />
            </mesh>
            <mesh position={[0, 0.69, -0.2]} castShadow={allowShadows}>
              <boxGeometry args={[0.45, 0.46, 0.04]} />
              <meshStandardMaterial map={textures.wood} roughness={0.58} />
            </mesh>
            {[
              [-0.19, -0.19],
              [0.19, -0.19],
              [-0.19, 0.19],
              [0.19, 0.19],
            ].map((pos, idx) => (
              <mesh key={idx} position={[pos[0], 0.22, pos[1]]}>
                <cylinderGeometry args={[0.018, 0.018, 0.44, 8]} />
                <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* === 6. INTERACTIVE WARDROBE (with hanging & folded clothes), SHOE RACK, LAUNDRY & PALM === */}
      <InteractiveWardrobe textures={textures} allowShadows={allowShadows} />
      <ShoeRack textures={textures} allowShadows={allowShadows} />

      <group position={ROOM_COORDS.laundryCenter}>
        <mesh position={[0, 0.28, 0]} castShadow={allowShadows}>
          <cylinderGeometry args={[0.21, 0.17, 0.56, 16]} />
          <meshStandardMaterial map={textures.mat} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.04, 16]} />
          <meshStandardMaterial map={textures.wood} roughness={0.6} />
        </mesh>
      </group>

      <group position={ROOM_COORDS.palmCenter}>
        <mesh position={[0, 0.2, 0]} castShadow={allowShadows}>
          <cylinderGeometry args={[0.2, 0.15, 0.4, 16]} />
          <meshStandardMaterial color="#b45309" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.185, 0.185, 0.03, 14]} />
          <meshStandardMaterial color="#291809" roughness={1} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <group key={idx} position={[0, 0.39, 0]} rotation={[0.42, (idx * Math.PI) / 3, 0]}>
            <mesh position={[0, 0.36, 0]}>
              <boxGeometry args={[0.035, 0.72, 0.012]} />
              <meshStandardMaterial color="#166534" roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.68, 0]} rotation={[0.32, 0, 0]}>
              <boxGeometry args={[0.12, 0.38, 0.008]} />
              <meshStandardMaterial color="#15803d" roughness={0.68} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === 7. BATHROOM ENCLOSURE (x: 2.0..4.2, z: 1.5..3.8, doorway x: 2.02..2.86) === */}
      <group>
        <mesh position={[3.1, 0.012, 2.65]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={allowShadows}>
          <planeGeometry args={[2.2, 2.3]} />
          <meshStandardMaterial map={textures.bathTile} roughness={0.22} metalness={0.08} />
        </mesh>
        {/* North wall east segment (sealed full-height to 2.85 m ceiling) */}
        <mesh position={[3.53, 1.425, 1.48]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[1.34, 2.85, 0.14]} />
          <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.012} roughness={0.92} />
        </mesh>
        {/* West partition wall (sealed full-height to 2.85 m ceiling) */}
        <mesh position={[2.01, 1.425, 2.62]} receiveShadow={allowShadows} castShadow={allowShadows}>
          <boxGeometry args={[0.12, 2.85, 2.36]} />
          <meshStandardMaterial map={textures.plaster} bumpMap={textures.plasterBump} bumpScale={0.012} roughness={0.92} />
        </mesh>
        {/* Structural wooden top coping cap & outer baseboard skirting */}
        <mesh position={[3.53, 2.855, 1.48]}>
          <boxGeometry args={[1.36, 0.03, 0.17]} />
          <meshStandardMaterial map={textures.wood} roughness={0.58} />
        </mesh>
        <mesh position={[2.01, 2.855, 2.62]}>
          <boxGeometry args={[0.16, 0.03, 2.38]} />
          <meshStandardMaterial map={textures.wood} roughness={0.58} />
        </mesh>
        <mesh position={[1.94, 0.06, 2.62]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.03, 0.12, 2.36]} />
          <meshStandardMaterial map={textures.wood} roughness={0.6} />
        </mesh>
        <mesh position={[3.53, 0.06, 1.4]} receiveShadow={allowShadows}>
          <boxGeometry args={[1.34, 0.12, 0.03]} />
          <meshStandardMaterial map={textures.wood} roughness={0.6} />
        </mesh>
        {/* Framed bathroom doorway jambs, overhead transom header & metal threshold */}
        <mesh position={[2.04, 1.24, 1.48]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.06, 2.48, 0.17]} />
          <meshStandardMaterial map={textures.wood} roughness={0.58} />
        </mesh>
        <mesh position={[2.84, 1.24, 1.48]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.06, 2.48, 0.17]} />
          <meshStandardMaterial map={textures.wood} roughness={0.58} />
        </mesh>
        <mesh position={[2.44, 2.52, 1.48]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.88, 0.16, 0.17]} />
          <meshStandardMaterial map={textures.wood} roughness={0.58} />
        </mesh>
        <mesh position={[2.44, 2.72, 1.48]}>
          <boxGeometry args={[0.82, 0.25, 0.14]} />
          <meshStandardMaterial map={textures.plaster} roughness={0.92} />
        </mesh>
        <mesh position={[2.44, 0.015, 1.48]} receiveShadow={allowShadows}>
          <boxGeometry args={[0.78, 0.012, 0.08]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.32} />
        </mesh>
        {/* Realistic Toilet (seat ~0.43 m, tank top ~0.82 m) */}
        <group position={[3.74, 0, 2.02]}>
          <mesh position={[-0.08, 0.21, 0]} castShadow={allowShadows}>
            <cylinderGeometry args={[0.18, 0.14, 0.42, 16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.14} />
          </mesh>
          <mesh position={[0.18, 0.56, 0]} castShadow={allowShadows}>
            <boxGeometry args={[0.2, 0.52, 0.38]} />
            <meshStandardMaterial color="#ffffff" roughness={0.14} />
          </mesh>
        </group>
        {/* Shower stall (1.1m x 1.1m, showerhead at 2.05m) */}
        <group position={[3.45, 0, 3.12]}>
          <mesh position={[0, 0.04, 0]} receiveShadow={allowShadows}>
            <boxGeometry args={[1.1, 0.08, 1.1]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.28} />
          </mesh>
          <mesh position={[-0.55, 1.04, 0]}>
            <boxGeometry args={[0.025, 2.0, 1.06]} />
            <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.34} roughness={0.08} clearcoat={1} />
          </mesh>
          {/* Brushed-metal shower glass floor U-channel, top rail & wall bracket */}
          <mesh position={[-0.55, 0.09, 0]}>
            <boxGeometry args={[0.04, 0.03, 1.08]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.26} />
          </mesh>
          <mesh position={[-0.55, 2.05, 0]}>
            <boxGeometry args={[0.04, 0.032, 1.08]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.26} />
          </mesh>
          <mesh position={[-0.55, 1.06, 0.535]}>
            <boxGeometry args={[0.038, 2.02, 0.035]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.26} />
          </mesh>
          <mesh position={[-0.55, 1.06, -0.535]}>
            <boxGeometry args={[0.034, 2.02, 0.022]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.26} />
          </mesh>
          <mesh position={[-0.55, 2.05, 0.605]}>
            <boxGeometry args={[0.035, 0.035, 0.16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.26} />
          </mesh>
          <mesh position={[0.05, 2.05, 0.25]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.028, 0.12, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
          <ShowerWater />
        </group>
        {/* Bathroom vanity mirror & chitenge towel rail */}
        <group position={[2.09, 1.48, 2.55]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <boxGeometry args={[0.52, 0.68, 0.03]} />
            <meshStandardMaterial map={textures.wood} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <planeGeometry args={[0.44, 0.6]} />
            <meshStandardMaterial color="#dbeafe" metalness={0.94} roughness={0.05} />
          </mesh>
        </group>
        <group position={[2.09, 1.02, 3.15]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.48, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0.03, -0.22, 0]} castShadow={allowShadows}>
            <boxGeometry args={[0.028, 0.44, 0.34]} />
            <meshStandardMaterial map={textures.chitengeBed} roughness={0.86} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
