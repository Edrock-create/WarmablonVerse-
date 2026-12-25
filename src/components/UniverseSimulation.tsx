import React, { Component, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as THREE from 'three';
import { TechwearCharacter } from './TechwearCharacter';
import { Apartment } from './Apartment';
import { gameStore, type CameraMode } from '../store/gameStore';
import { gameInput } from '../gameInput';
import { soundEngine } from '../audio/soundEngine';
import { sceneTimer } from '../utils/sceneTimer';
import { raycastSightDistance } from '../world/collision';

const targetCamPos = new THREE.Vector3();
const targetLookAt = new THREE.Vector3();
const smoothLookAt = new THREE.Vector3(0, 0.8, 0);
const bgDay = new THREE.Color('#dfe0d4');
const bgGolden = new THREE.Color('#dfa984');
const bgRain = new THREE.Color('#6f7c8c');
const bgOvercast = new THREE.Color('#aeb6bf');
const bgNight = new THREE.Color('#162136');
const tempKeyColor = new THREE.Color();
const targetBg = new THREE.Color();

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class CanvasErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#0c1016] text-slate-100 p-6">
          <div className="max-w-sm rounded-xl border border-white/15 bg-[#151c26] p-6 text-center">
            <h2 className="text-lg font-semibold mb-2">Room View Needs a Reload</h2>
            <p className="text-xs text-slate-300 mb-4 break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
            >
              Reload Room
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/** Updates the shared THREE.Timer once per frame before any child animation reads it. */
const TimerDriver: React.FC = () => {
  useEffect(() => {
    sceneTimer.connect();
    sceneTimer.reset();
    return () => {
      sceneTimer.disconnect();
    };
  }, []);

  useFrame(() => {
    sceneTimer.update();
  }, -1);

  return null;
};

/** Sets up procedural RoomEnvironment IBL for realistic metallic and glass reflections */
const EnvironmentSetup: React.FC = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.34;
    return () => {
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
};

/** Dynamic day/night lighting rig */
const LightingRig: React.FC<{ allowShadows: boolean }> = ({ allowShadows }) => {
  const { scene } = useThree();
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    gameStore.tickRealTimeWeather();
    const w = gameStore.weather;
    const { isDay, ceilingLightOn, fanOn, doorOpen, monitorsActive } = gameStore.props;
    const cp = gameStore.characterPos;

    soundEngine.setRaining(w.isRaining);
    soundEngine.updateRoomAmbience(fanOn, isDay, cp.x, cp.z, doorOpen, monitorsActive);

    const alpha = 1 - Math.exp(-2.8 * dt);
    if (w.dayPhase === 'NIGHT') targetBg.copy(bgNight);
    else if (w.dayPhase === 'GOLDEN' || w.dayPhase === 'DAWN' || w.dayPhase === 'DUSK') targetBg.copy(bgGolden);
    else targetBg.copy(bgDay);
    if (w.condition === 'RAIN') targetBg.lerp(bgRain, w.dayPhase === 'NIGHT' ? 0.3 : 0.8);
    else if (w.condition === 'OVERCAST') targetBg.lerp(bgOvercast, w.dayPhase === 'NIGHT' ? 0.25 : 0.72);

    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(targetBg, alpha);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(targetBg, alpha);
      const nearTarget = w.isRaining ? 16 : isDay ? 26 : 19;
      const farTarget = w.isRaining ? 62 : isDay ? 98 : 74;
      scene.fog.near = THREE.MathUtils.damp(scene.fog.near, nearTarget, 2.2, dt);
      scene.fog.far = THREE.MathUtils.damp(scene.fog.far, farTarget, 2.2, dt);
    }

    const weatherDim = w.condition === 'RAIN' ? 0.62 : w.condition === 'OVERCAST' ? 0.78 : 1.0;
    const sunMix = THREE.MathUtils.clamp(w.sunFactor, 0, 1);

    // Smoothly balance IBL & direct lighting across Time, Weather & Room Lights
    const targetEnv = THREE.MathUtils.lerp(ceilingLightOn ? 0.24 : 0.17, 0.35 * weatherDim, sunMix);
    scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity, targetEnv, 3.0, dt);

    if (keyRef.current) {
      const baseIntensity = THREE.MathUtils.lerp(ceilingLightOn ? 0.56 : 0.32, 1.38 * weatherDim, sunMix);
      keyRef.current.intensity = THREE.MathUtils.damp(keyRef.current.intensity, baseIntensity, 3.0, dt);
      const keyCol =
        w.dayPhase === 'GOLDEN' || w.dayPhase === 'DAWN' || w.dayPhase === 'DUSK'
          ? '#ffb982'
          : w.condition === 'RAIN'
            ? '#cbd5e1'
            : w.dayPhase === 'NIGHT'
              ? '#a5c4f0'
              : '#fff4e2';
      keyRef.current.color.lerp(tempKeyColor.set(keyCol), alpha);
    }
    if (hemiRef.current) {
      const targetHemi = THREE.MathUtils.lerp(ceilingLightOn ? 0.34 : 0.22, 0.54 * weatherDim, sunMix);
      hemiRef.current.intensity = THREE.MathUtils.damp(hemiRef.current.intensity, targetHemi, 3.0, dt);
    }
    if (rimRef.current) {
      rimRef.current.intensity = THREE.MathUtils.damp(rimRef.current.intensity, isDay ? 0.32 : 0.4, 3.0, dt);
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} args={['#e2ecf7', '#6b4c3b', 0.52]} />
      <directionalLight
        ref={keyRef}
        position={[4.5, 9.5, 5.5]}
        intensity={1.32}
        color="#fff4e2"
        castShadow={allowShadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-9.5}
        shadow-camera-right={9.5}
        shadow-camera-top={9.5}
        shadow-camera-bottom={-9.5}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight ref={rimRef} position={[-5, 5, -6]} intensity={0.32} color="#c7d8f5" />
      <pointLight position={[3.35, 1.25, -1.6]} intensity={0.95} color="#22d3ee" distance={4.2} decay={2} />
    </>
  );
};

/** Smooth zero-GC camera controller calibrated to the 8.4 x 7.6 m studio */
const CameraRig: React.FC<{ cameraMode: CameraMode }> = ({ cameraMode }) => {
  const { camera, gl } = useThree();
  const orbitRef = useRef<any>(null);
  const lastResetSeq = useRef(gameStore.resetCameraSeq);
  const smoothSafeHoriz = useRef(2.8);

  useEffect(() => {
    const dom = gl.domElement;
    const onWheel = (e: WheelEvent) => {
      if (gameStore.cameraMode === 'FREE' || gameStore.browser.open || gameStore.shopOpen) return;
      gameInput.camZoom = THREE.MathUtils.clamp(
        gameInput.camZoom + Math.sign(e.deltaY) * 0.1,
        0.65,
        1.95
      );
    };
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const cp = gameStore.characterPos;
    const isOutdoors = cp.x < -4.25 || gameStore.action === 'RIDING_BIKE';
    const zoom = gameInput.camZoom;

    if (cameraMode === 'FREE') {
      if (gameStore.resetCameraSeq !== lastResetSeq.current) {
        lastResetSeq.current = gameStore.resetCameraSeq;
        if (orbitRef.current) {
          orbitRef.current.target.set(cp.x, cp.y + 0.85, cp.z);
          camera.position.set(cp.x, 5.2, cp.z + 5.8);
          orbitRef.current.update();
        }
      }
      if (orbitRef.current) {
        const dx = camera.position.x - orbitRef.current.target.x;
        const dz = camera.position.z - orbitRef.current.target.z;
        if (Math.hypot(dx, dz) > 0.05) {
          gameInput.liveCamYaw = Math.atan2(dx, dz);
        }
      }
      return;
    }

    if (gameStore.action === 'RIDING_BIKE') {
      const bx = gameStore.bike.x;
      const bz = gameStore.bike.z;
      const br = gameStore.bike.rotY;
      const followDist = 5.6 * zoom;
      targetCamPos.set(
        bx - Math.sin(br) * followDist,
        2.35 + 0.65 * zoom,
        bz - Math.cos(br) * followDist
      );
      targetLookAt.set(
        bx + Math.sin(br) * 2.8,
        1.15,
        bz + Math.cos(br) * 2.8
      );
    } else if (cameraMode === 'OVERHEAD') {
      if (isOutdoors) {
        // Wider neighborhood framing when walking on the porch, street, or visiting Lusaka Mart
        targetCamPos.set(cp.x + 1.8 * zoom, 7.6 * zoom, cp.z + 9.2 * zoom);
        targetLookAt.set(cp.x - 0.6, 0.85, cp.z);
      } else {
        targetCamPos.set(cp.x * 0.35, 6.8 * zoom, cp.z * 0.25 + 6.9 * zoom);
        targetLookAt.set(cp.x * 0.35, 0.55, cp.z * 0.35 - 0.35);
      }
    } else {
      const yaw = gameInput.look.x;
      const pitch = THREE.MathUtils.clamp(gameInput.look.y + 0.36, 0.14, 1.08);
      const desiredDist = (isOutdoors ? 4.4 : 3.25) * zoom;
      const dirX = Math.sin(yaw);
      const dirZ = Math.cos(yaw);
      const rawHoriz = Math.cos(pitch) * desiredDist;
      // Only clip camera inside interior walls when inside the studio
      const rawSafe = isOutdoors
        ? rawHoriz
        : Math.max(1.15, raycastSightDistance(cp.x, cp.z, dirX, dirZ, rawHoriz) - 0.22);
      smoothSafeHoriz.current = THREE.MathUtils.damp(smoothSafeHoriz.current, rawSafe, 8, dt);
      const safeHoriz = smoothSafeHoriz.current;
      const targetX = cp.x + dirX * safeHoriz;
      const targetZ = cp.z + dirZ * safeHoriz;
      targetCamPos.set(
        isOutdoors ? targetX : THREE.MathUtils.clamp(targetX, -3.95, 3.95),
        Math.max(
          0.95,
          Math.min(isOutdoors ? 6.2 : 2.55, cp.y + 1.15 + Math.sin(pitch) * desiredDist * 0.65)
        ),
        isOutdoors ? targetZ : THREE.MathUtils.clamp(targetZ, -3.55, 5.2)
      );
      targetLookAt.set(cp.x, cp.y + 1.08, cp.z);
    }

    const alpha = 1 - Math.exp(-dt * 6.5);
    camera.position.lerp(targetCamPos, alpha);
    smoothLookAt.lerp(targetLookAt, alpha);
    camera.lookAt(smoothLookAt);

    // Publish live horizontal camera yaw so WASD/joystick always match screen direction
    const camDx = camera.position.x - smoothLookAt.x;
    const camDz = camera.position.z - smoothLookAt.z;
    if (Math.hypot(camDx, camDz) > 0.05) {
      gameInput.liveCamYaw = Math.atan2(camDx, camDz);
    }
  });

  if (cameraMode === 'FREE') {
    return (
      <OrbitControls
        ref={orbitRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={1.8}
        maxDistance={28}
        maxPolarAngle={Math.PI * 0.48}
        target={[0, 0.85, 0]}
      />
    );
  }
  return null;
};

export const UniverseSimulation: React.FC = () => {
  const [cameraMode, setCameraMode] = useState<CameraMode>(gameStore.cameraMode);
  const [contextLost, setContextLost] = useState(false);
  const [isSoftwareGl, setIsSoftwareGl] = useState(false);

  useEffect(() => {
    return gameStore.subscribe(() => {
      setCameraMode(gameStore.cameraMode);
    });
  }, []);

  const allowShadows = !isSoftwareGl;

  if (contextLost) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#0c1016] text-slate-100 p-6">
        <div className="max-w-sm rounded-xl border border-white/15 bg-[#151c26] p-6 text-center">
          <h2 className="text-lg font-semibold mb-2">3D View Paused</h2>
          <p className="text-sm text-slate-300 mb-4">
            The graphics context was interrupted. Tap below to reload the room.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
          >
            Reload Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <CanvasErrorBoundary>
      <div className="fixed inset-0 w-full h-full bg-[#090d16] z-0">
        <Canvas
          camera={{ position: [0, 6.8, 7.0], fov: 44, near: 0.1, far: 180 }}
          shadows={allowShadows}
          dpr={isSoftwareGl ? [1, 1] : [1, 1.75]}
          gl={{
            antialias: !isSoftwareGl,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.94,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl }) => {
            const ctx = gl.getContext();
            const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
            const rendererStr = dbg ? String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
            if (/SwiftShader|llvmpipe|Software/i.test(rendererStr)) {
              setIsSoftwareGl(true);
            }
            const canvas = gl.domElement;
            canvas.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            canvas.addEventListener('webglcontextrestored', () => {
              setContextLost(false);
            });
          }}
        >
          <color attach="background" args={['#dfe0d4']} />
          <fog attach="fog" args={['#dfe0d4', 26, 98]} />

          <TimerDriver />
          <EnvironmentSetup />
          <LightingRig allowShadows={allowShadows} />
          <CameraRig cameraMode={cameraMode} />

          <Apartment allowShadows={allowShadows} />
          <TechwearCharacter allowShadows={allowShadows} />

          {!isSoftwareGl && (
            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur luminanceThreshold={1.45} intensity={0.22} />
              <Vignette eskil={false} offset={0.34} darkness={0.24} />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
};
