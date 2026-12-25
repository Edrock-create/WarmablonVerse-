import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Camera,
  Zap,
  Target,
  Bot,
  Gamepad2,
  ArrowUp,
  ArrowDown,
  Crosshair,
  MessageSquare,
  Home,
  Bike,
  Cpu,
  Cloud,
  CloudRain,
  Sun,
  Wind,
  Store,
  Footprints,
} from 'lucide-react';
import { gameInput } from '../gameInput';
import { gameStore, type CameraMode, type GameSnapshot } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';
import { STATIONS } from '../world/roomLayout';

const ACTION_LABELS: Record<GameSnapshot['action'], string> = {
  IDLE: 'Idle',
  WALKING: 'Walking',
  JUMPING: 'Airborne',
  CROUCHING: 'Crouching',
  SITTING: 'Coding',
  BROWSING: 'Browsing',
  SLEEPING: 'Sleeping',
  PUSHUPS: 'Push-ups',
  COOKING: 'Cooking',
  EATING: 'Eating',
  WASHING: 'Washing',
  OPENING_FRIDGE: 'Fridge',
  SHOWERING: 'Showering',
  CHANGING_OUTFIT: 'Outfit',
  STRETCHING: 'Stretching',
  PULSING: 'Pulse',
  RIDING_BIKE: 'Cycling',
};

/**
 * Clean minimal HUD: ONLY movement controls, action buttons, and a PC Memory trigger.
 * All activities, stats, goals, mind thoughts, interests, voice settings, and weather overrides
 * live inside the room Computer Memory (open via the PC button or B hotkey).
 */
export const TouchControls: React.FC = () => {
  const [snap, setSnap] = useState<GameSnapshot>(() => gameStore.getSnapshot());
  const [crouchUi, setCrouchUi] = useState(false);
  const [runUi, setRunUi] = useState(gameInput.runToggle);

  const joystickAreaRef = useRef<HTMLDivElement>(null);
  const stickPointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef({ x: 0, y: 0 });
  const [stickPos, setStickPos] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const maxRadius = 34;

  useEffect(() => {
    return gameStore.subscribe(() => {
      setSnap(gameStore.getSnapshot());
    });
  }, []);

  // Keyboard controls (WASD / Arrows / Shift / E / Space / G / K / R / C / T / M / B / L)
  useEffect(() => {
    const keys = new Set<string>();

    const syncMove = () => {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      gameInput.keyboard.x = x;
      gameInput.keyboard.y = y;
      gameInput.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const crouchKey = keys.has('KeyG') || keys.has('ControlLeft') || keys.has('ControlRight');
      gameInput.crouch = crouchKey;
      setCrouchUi(crouchKey);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      soundEngine.unlock();
      voiceEngine.unlock();

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keys.add(e.code);
      syncMove();

      if (e.repeat) return;

      if (e.code === 'Space') {
        gameInput.actions.jumpQueued = true;
      } else if (e.code === 'KeyE') {
        gameInput.actions.interactQueued = true;
      } else if (e.code === 'KeyF') {
        gameInput.actions.pulseQueued = true;
      } else if (e.code === 'KeyI') {
        gameInput.actions.mindCheckQueued = true;
      } else if (e.code === 'KeyK') {
        gameStore.toggleBikeRide();
      } else if (e.code === 'KeyV') {
        gameStore.toggleSightCone();
        soundEngine.playUiClick(640);
      } else if (e.code === 'KeyM') {
        gameStore.setMuted(soundEngine.toggleMute());
      } else if (e.code === 'KeyT') {
        gameStore.speakCurrentThought();
      } else if (e.code === 'KeyR') {
        gameStore.cycleRoofMode();
        soundEngine.playUiClick(590);
      } else if (e.code === 'KeyC') {
        const order: CameraMode[] = ['OVERHEAD', 'FOLLOW', 'FREE'];
        const next = order[(order.indexOf(gameStore.cameraMode) + 1) % order.length];
        gameStore.setCameraMode(next);
        soundEngine.playUiClick(580);
      } else if (e.code === 'KeyL') {
        gameStore.toggleLights();
        soundEngine.playLightSwitch();
      } else if (e.code === 'KeyO') {
        if (gameStore.shopOpen) {
          gameStore.closeShop();
        } else {
          gameStore.openShop();
        }
        soundEngine.playUiClick(640);
      } else if (e.code === 'KeyB' || e.code === 'Digit0') {
        if (gameStore.browser.open) {
          gameStore.closeBrowser();
        } else {
          gameStore.openBrowser(undefined, 'MEMORY');
        }
        soundEngine.playUiClick(620);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      syncMove();
    };

    const onBlur = () => {
      keys.clear();
      syncMove();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!joystickAreaRef.current) return;
    const rect = joystickAreaRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setStickPos({ x: dx, y: dy });
    gameInput.movement.x = dx / maxRadius;
    gameInput.movement.y = dy / maxRadius;
  };

  const onStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== null) return;
    soundEngine.unlock();
    stickPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setStickActive(true);
    updateJoystick(e.clientX, e.clientY);
  };

  const onStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerId.current) return;
    updateJoystick(e.clientX, e.clientY);
  };

  const onStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerId.current) return;
    stickPointerId.current = null;
    setStickActive(false);
    setStickPos({ x: 0, y: 0 });
    gameInput.movement.x = 0;
    gameInput.movement.y = 0;
  };

  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    soundEngine.unlock();
    lookPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    lastLookPos.current = { x: e.clientX, y: e.clientY };
  };

  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    const dx = e.clientX - lastLookPos.current.x;
    const dy = e.clientY - lastLookPos.current.y;
    gameInput.look.x -= dx * 0.0065;
    gameInput.look.y = Math.max(-0.25, Math.min(0.65, gameInput.look.y + dy * 0.004));
    lastLookPos.current = { x: e.clientX, y: e.clientY };
  };

  const onLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    lookPointerId.current = null;
  };

  const cycleCamera = () => {
    soundEngine.unlock();
    const order: CameraMode[] = ['OVERHEAD', 'FOLLOW', 'FREE'];
    const next = order[(order.indexOf(snap.cameraMode) + 1) % order.length];
    gameStore.setCameraMode(next);
    soundEngine.playUiClick(580);
  };

  const nearbyStationInfo = snap.nearbyStation ? STATIONS[snap.nearbyStation] : null;
  const WeatherIcon = snap.weather.isRaining
    ? CloudRain
    : snap.weather.condition === 'WINDY'
      ? Wind
      : snap.weather.condition === 'CLEAR'
        ? Sun
        : Cloud;

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden"
      onPointerDown={() => {
        soundEngine.unlock();
        voiceEngine.unlock();
      }}
    >
      {/* Follow-camera look pad (full right side height behind controls) */}
      {snap.cameraMode === 'FOLLOW' && snap.action !== 'RIDING_BIKE' && (
        <div
          className="absolute top-0 right-0 w-1/2 h-full pointer-events-auto touch-none"
          onPointerDown={onLookDown}
          onPointerMove={onLookMove}
          onPointerUp={onLookUp}
          onPointerCancel={onLookUp}
        />
      )}

      {/* Minimal Top Bar: Compact Time/Weather chip (opens Computer Memory) + Essential Controls */}
      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
        <button
          title="Open Computer Memory (B)"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.playUiClick(620);
            gameStore.openBrowser(undefined, 'MEMORY');
          }}
          className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/15 bg-[#0e141c]/90 hover:bg-[#16202c] text-slate-100 text-xs font-medium transition-colors"
        >
          <span className="text-emerald-400 font-semibold">{ACTION_LABELS[snap.action]}</span>
          <span className="text-white/25">·</span>
          <span className="tabular-nums text-slate-200">{snap.weather.timeLabel}</span>
          <span className="hidden sm:inline text-white/25">·</span>
          <span className="hidden sm:inline-flex items-center gap-1 text-amber-300 tabular-nums">
            <WeatherIcon className="w-3.5 h-3.5" />
            <span>
              {snap.weather.conditionLabel} {snap.weather.temperatureC}°C
            </span>
          </span>
          <span className="text-white/25">·</span>
          <span className="text-emerald-300 font-semibold tabular-nums">K {snap.walletK}</span>
        </button>

        {/* Center Transient Banner */}
        {snap.statusBanner && (
          <div className="hidden md:block px-3.5 py-1.5 rounded-lg border border-emerald-400/30 bg-[#0e141c]/92 text-emerald-200 text-xs font-medium tracking-wide">
            {snap.statusBanner}
          </div>
        )}

        {/* Right: Essential Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            title="Toggle Auto / Manual mode"
            onClick={() => {
              soundEngine.unlock();
              gameStore.setControlMode(snap.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO');
              soundEngine.playUiClick(560);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#0e141c]/90 hover:bg-[#16202c] text-xs font-medium text-slate-100 transition-colors"
          >
            {snap.controlMode === 'AUTO' ? (
              <>
                <Bot className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Auto</span>
              </>
            ) : (
              <>
                <Gamepad2 className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden sm:inline">Manual</span>
              </>
            )}
          </button>

          <button
            title="Cycle House Roof: Auto / Full On / Cutaway Off (R)"
            onClick={() => {
              soundEngine.unlock();
              gameStore.cycleRoofMode();
              soundEngine.playUiClick(590);
            }}
            className={`p-1.5 rounded-lg border bg-[#0e141c]/90 hover:bg-[#16202c] transition-colors ${
              snap.roofMode === 'ON'
                ? 'border-amber-400/55 text-amber-300'
                : snap.roofMode === 'AUTO'
                  ? 'border-emerald-400/40 text-emerald-300'
                  : 'border-white/15 text-slate-400'
            }`}
          >
            <Home className="w-4 h-4" />
          </button>

          <button
            title="Switch Camera (C)"
            onClick={cycleCamera}
            className="p-1.5 rounded-lg border border-white/15 bg-[#0e141c]/90 hover:bg-[#16202c] text-amber-300 transition-colors"
          >
            <Camera className="w-4 h-4" />
          </button>

          {snap.cameraMode === 'FREE' && (
            <button
              title="Center Camera on Character"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick(620);
                gameStore.requestCameraReset();
              }}
              className="p-1.5 rounded-lg border border-amber-400/40 bg-[#0e141c]/90 hover:bg-[#16202c] text-amber-300 transition-colors"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          )}

          <button
            title="Toggle Character Voice"
            onClick={() => {
              soundEngine.unlock();
              gameStore.toggleVoice();
            }}
            className={`p-1.5 rounded-lg border bg-[#0e141c]/90 hover:bg-[#16202c] transition-colors ${
              snap.voiceEnabled && !snap.muted
                ? 'border-cyan-400/45 text-cyan-300'
                : 'border-white/15 text-slate-500'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
          </button>

          <button
            title="Mute / Unmute Sound (M)"
            onClick={() => {
              gameStore.setMuted(soundEngine.toggleMute());
            }}
            className="p-1.5 rounded-lg border border-white/15 bg-[#0e141c]/90 hover:bg-[#16202c] text-slate-100 transition-colors"
          >
            {snap.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          <button
            title="Open Computer Memory, Web & Design QA (B)"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playUiClick(640);
              gameStore.openBrowser(undefined, 'MEMORY');
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-xs font-medium transition-colors"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PC</span>
          </button>
        </div>
      </div>

      {/* Live Spoken Subtitle Caption */}
      {snap.speechText && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-[min(88vw,480px)] px-3.5 py-2 rounded-xl border border-cyan-400/35 bg-[#0a0f18]/92 text-slate-100 text-xs leading-snug flex items-center gap-2 shadow-lg pointer-events-none">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              snap.isSpeaking ? 'bg-cyan-400 animate-pulse' : 'bg-slate-500'
            }`}
          />
          <span>“{snap.speechText}”</span>
        </div>
      )}

      {/* Left Virtual Movement Joystick */}
      <div className="absolute bottom-6 left-5 sm:left-7 pointer-events-auto touch-none flex flex-col items-center gap-1.5">
        <div
          ref={joystickAreaRef}
          onPointerDown={onStickDown}
          onPointerMove={onStickMove}
          onPointerUp={onStickUp}
          onPointerCancel={onStickUp}
          className="w-24 h-24 rounded-full border border-white/20 bg-[#0e141c]/82 flex items-center justify-center relative"
        >
          <div
            className="w-9 h-9 rounded-full bg-emerald-400 border border-emerald-200"
            style={{
              transform: `translate(${stickPos.x}px, ${stickPos.y}px)`,
              transition: stickActive ? 'none' : 'transform 0.16s ease-out',
            }}
          />
        </div>
        <span className="text-[10px] font-medium tracking-wider uppercase text-slate-200/75">
          {snap.action === 'RIDING_BIKE' ? 'Steer' : 'Move'}
        </span>
      </div>

      {/* Right Action Buttons ONLY: Bike, Crouch, Jump/Bell, Use/Park, Pulse */}
      <div className="absolute bottom-6 right-5 sm:right-7 pointer-events-auto touch-none flex flex-col items-end gap-2">
        {nearbyStationInfo && snap.action !== 'RIDING_BIKE' && (
          <div className="px-2.5 py-1 rounded-md border border-emerald-400/35 bg-[#0e141c]/92 text-[11px] text-emerald-200 font-medium">
            {nearbyStationInfo.prompt} (E)
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <button
            title="Toggle Run / Sprint (Shift)"
            onPointerDown={(e) => {
              e.stopPropagation();
              soundEngine.unlock();
              const next = !gameInput.runToggle;
              gameInput.runToggle = next;
              setRunUi(next);
              soundEngine.playUiClick(next ? 680 : 480);
            }}
            className={`px-2.5 py-1.5 rounded-full border flex items-center gap-1 active:scale-95 transition-all text-[10.5px] font-semibold ${
              runUi
                ? 'bg-emerald-600 border-emerald-200 text-white'
                : 'bg-[#151e29]/92 border-white/20 text-slate-200'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>Run</span>
          </button>

          <button
            title="Open Lusaka Mart Shop (O)"
            onPointerDown={(e) => {
              e.stopPropagation();
              soundEngine.unlock();
              soundEngine.playUiClick(650);
              gameStore.openShop();
            }}
            className="px-2.5 py-1.5 rounded-full border border-amber-400/55 bg-[#151e29]/92 hover:bg-amber-500/20 flex items-center gap-1 active:scale-95 transition-all text-[10.5px] font-semibold text-amber-200"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Shop</span>
          </button>

          <button
            title={snap.action === 'RIDING_BIKE' ? 'Park Bike & Return (K)' : 'Ride Bicycle Outside (K)'}
            onPointerDown={(e) => {
              e.stopPropagation();
              soundEngine.unlock();
              gameStore.toggleBikeRide();
            }}
            className={`px-3 py-1.5 rounded-full border flex items-center gap-1.5 active:scale-95 transition-all text-[10.5px] font-semibold ${
              snap.action === 'RIDING_BIKE'
                ? 'bg-teal-600 border-teal-200 text-white'
                : 'bg-[#151e29]/92 border-teal-400/55 text-teal-200'
            }`}
          >
            <Bike className="w-3.5 h-3.5" />
            <span>{snap.action === 'RIDING_BIKE' ? 'Park' : 'Bike'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            title="Crouch / Squat (G or Ctrl)"
            onPointerDown={(e) => {
              e.stopPropagation();
              soundEngine.unlock();
              const next = !gameInput.crouch;
              gameInput.crouch = next;
              setCrouchUi(next);
              soundEngine.playUiClick(next ? 420 : 560);
            }}
            className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center active:scale-95 transition-all ${
              crouchUi
                ? 'bg-sky-600 border-sky-200 text-white'
                : 'bg-[#151e29]/92 border-sky-400/50 text-sky-300'
            }`}
          >
            <ArrowDown className="w-4 h-4" />
            <span className="text-[8px] leading-none mt-0.5 font-medium">Crouch</span>
          </button>

          <button
            title={snap.action === 'RIDING_BIKE' ? 'Bell & Hop (Space)' : 'Jump (Space)'}
            onPointerDown={(e) => {
              e.stopPropagation();
              soundEngine.unlock();
              gameInput.actions.jumpQueued = true;
            }}
            className="w-12 h-12 rounded-full bg-[#151e29]/92 border border-amber-400/60 flex flex-col items-center justify-center active:scale-95 transition-transform text-amber-300"
          >
            <ArrowUp className="w-4 h-4" />
            <span className="text-[8px] leading-none mt-0.5 font-medium">
              {snap.action === 'RIDING_BIKE' ? 'Bell' : 'Jump'}
            </span>
          </button>

          <button
            title={snap.action === 'RIDING_BIKE' ? 'Dismount (E)' : 'Interact / Use (E)'}
            onPointerDown={(e) => {
              e.stopPropagation();
              soundEngine.unlock();
              gameInput.actions.interactQueued = true;
            }}
            className="w-12 h-12 rounded-full bg-[#151e29]/92 border border-emerald-400/60 flex flex-col items-center justify-center active:scale-95 transition-transform text-emerald-300"
          >
            <Target className="w-4 h-4" />
            <span className="text-[8px] leading-none mt-0.5 font-medium">
              {snap.action === 'RIDING_BIKE' ? 'Park' : 'Use'}
            </span>
          </button>

          <button
            title="Energy Pulse (F)"
            onPointerDown={(e) => {
              e.stopPropagation();
              soundEngine.unlock();
              gameInput.actions.pulseQueued = true;
            }}
            className="w-12 h-12 rounded-full bg-emerald-600 border border-emerald-300 flex flex-col items-center justify-center active:scale-95 transition-transform text-white"
          >
            <Zap className="w-4 h-4" />
            <span className="text-[8px] leading-none mt-0.5 font-semibold">Pulse</span>
          </button>
        </div>
      </div>
    </div>
  );
};
