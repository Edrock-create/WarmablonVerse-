import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getMoveVector, gameInput } from '../gameInput';
import { gameStore, type CharacterAction } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';
import { getSurfaceAt, STATIONS, type StationId } from '../world/roomLayout';
import {
  angleDiff,
  buildPathWaypoints,
  findNearbyStation,
  resolveRoomCollision,
} from '../world/collision';
import { sceneTimer } from '../utils/sceneTimer';
import {
  characterMind,
  OBSTACLE_BUMP_LINES,
  STATION_VOICE_LINES,
  WALL_BUMP_LINES,
} from '../mind/characterMind';
import {
  EARTH_PHYSICS,
  getFloorFriction,
  getGroundHeightAt,
  solveCrouchAngles,
  solveGroundedHipsY,
  stepVerticalPhysics,
  type VerticalBodyState,
} from '../physics/earthPhysics';
import { CharacterRig, type CharacterRigRefs } from './character/CharacterRig';

const CORE_CYAN = new THREE.Color('#22d3ee');
const CORE_EMERALD = new THREE.Color('#34d399');
const CORE_INDIGO = new THREE.Color('#818cf8');
const CORE_AMBER = new THREE.Color('#f59e0b');
const CORE_TARGET = new THREE.Color('#22d3ee');

const tmpPos = { x: 0, z: 0 };

function damp(cur: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.damp(cur, target, lambda, dt);
}

interface TechwearCharacterProps {
  allowShadows: boolean;
}

/**
 * Stabilized 1.80 m Zambian male techwear character controller driven by real Earth gravity
 * (9.80665 m/s²), surface friction, exact support-foot grounding IK, live A* pathfinding,
 * and smooth pose transitions. Visual geometry lives in ./character/CharacterRig.tsx.
 */
export const TechwearCharacter: React.FC<TechwearCharacterProps> = ({ allowShadows }) => {
  const [outfitIndex, setOutfitIndex] = useState(gameStore.props.outfitIndex);

  useEffect(() => {
    return gameStore.subscribe(() => {
      setOutfitIndex((prev) =>
        prev === gameStore.props.outfitIndex ? prev : gameStore.props.outfitIndex
      );
    });
  }, []);

  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const hipsRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const leftHipRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const leftAnkleRef = useRef<THREE.Group>(null);
  const rightHipRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const rightAnkleRef = useRef<THREE.Group>(null);

  const leftShoulderRef = useRef<THREE.Group>(null);
  const leftElbowRef = useRef<THREE.Group>(null);
  const rightShoulderRef = useRef<THREE.Group>(null);
  const rightElbowRef = useRef<THREE.Group>(null);

  const headRef = useRef<THREE.Group>(null);
  const leftLidRef = useRef<THREE.Mesh>(null);
  const rightLidRef = useRef<THREE.Mesh>(null);
  const raincoatRef = useRef<THREE.Group>(null);
  const umbrellaRef = useRef<THREE.Group>(null);

  const rigRefs: CharacterRigRefs = {
    groupRef,
    bodyRef,
    hipsRef,
    torsoRef,
    coreMatRef,
    leftHipRef,
    leftKneeRef,
    leftAnkleRef,
    rightHipRef,
    rightKneeRef,
    rightAnkleRef,
    leftShoulderRef,
    leftElbowRef,
    rightShoulderRef,
    rightElbowRef,
    headRef,
    leftLidRef,
    rightLidRef,
    raincoatRef,
    umbrellaRef,
  };

  // Restore saved position cleanly (clamped against furniture)
  const initialSpawn = useRef<[number, number, number] | null>(null);
  if (initialSpawn.current === null) {
    if (gameStore.savedSpawn) {
      tmpPos.x = gameStore.savedSpawn.x;
      tmpPos.z = gameStore.savedSpawn.z;
      resolveRoomCollision(tmpPos);
      initialSpawn.current = [tmpPos.x, getGroundHeightAt(tmpPos.x, tmpPos.z), tmpPos.z];
    } else {
      initialSpawn.current = [0.35, 0.024, -0.45];
    }
  }

  const brain = useRef({
    x: initialSpawn.current[0],
    z: initialSpawn.current[2],
    vx: 0,
    vz: 0,
    rotY: 0,
    leanZ: 0,
    crouchBlend: 0,
    action: 'IDLE' as CharacterAction,
    targetStation: null as StationId | null,
    waypoints: [] as Array<{ x: number; z: number }>,
    actionTimer: 0,
    actionDuration: 3.5,
    lastCmdSeq: 0,
    lastResetPosSeq: gameStore.resetPosSeq,
    walkPhase: 0,
    lastStepSign: 1,
    pushupPhase: 0,
    lastPushupHalf: 0,
    sfxTimer: 0,
    pulseTimer: 0,
    mindGlowTimer: 0,
    mindTickTimer: 0,
    blinkTimer: 2.8,
    blinkPhase: 0,
    prevNearby: null as StationId | null,
    readoutTimer: 0,
    browseTimer: 0,
    bumpCooldown: 0,
    bumpRecoil: 0,
    voiceReflectTimer: 26,
    pendingReason: '' as string,
    exitBlendTimer: 0,
    wasOutdoors: false,
    lastEmitKey: '',
    vert: {
      y: initialSpawn.current[1],
      vy: 0,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      landingSquash: 0,
      landingVel: 0,
      impactSpeed: 0,
    } as VerticalBodyState,
  });

  const enterStationAction = (stationId: StationId, elapsed: number) => {
    const b = brain.current;
    gameStore.props.fridgeOpen = false;
    gameStore.props.stoveActive = false;
    gameStore.props.sinkActive = false;
    gameStore.props.showerActive = false;

    b.actionTimer = 0;
    b.vx = 0;
    b.vz = 0;
    b.waypoints.length = 0;
    gameStore.activePath = [];
    b.targetStation = stationId;

    switch (stationId) {
      case 'SWITCH': {
        gameStore.toggleLights();
        soundEngine.playLightSwitch();
        b.action = 'IDLE';
        b.actionDuration = 1.8;
        break;
      }
      case 'LAMP': {
        gameStore.toggleLamp();
        soundEngine.playLightSwitch();
        b.action = 'IDLE';
        b.actionDuration = 1.8;
        break;
      }
      case 'DOOR': {
        const opening = !gameStore.props.doorOpen;
        soundEngine.playDoorSwing(opening);
        gameStore.toggleDoor();
        b.action = 'IDLE';
        b.actionDuration = 1.8;
        break;
      }
      case 'WARDROBE': {
        soundEngine.playOutfitZip();
        gameStore.cycleOutfit();
        b.action = 'CHANGING_OUTFIT';
        b.actionDuration = 2.6;
        b.rotY = STATIONS.WARDROBE.facingY;
        break;
      }
      case 'DESK': {
        const shouldBrowse = gameStore.browser.open || Math.random() < 0.62;
        b.action = shouldBrowse ? 'BROWSING' : 'SITTING';
        b.actionDuration = shouldBrowse ? 12 : 10;
        b.browseTimer = 3.2;
        b.rotY = Math.PI;
        b.x = 2.85;
        b.z = -2.54;
        b.vert.y = 0;
        b.vert.vy = 0;
        b.vert.grounded = true;
        gameStore.props.monitorsActive = true;
        if (shouldBrowse) {
          const page = gameStore.browseNextForInterest(undefined, elapsed, false);
          gameStore.setBanner(`Browsing ${page.domain} at the desk`, 2200);
        } else {
          gameStore.setBanner('Coding at the desk', 1800);
        }
        break;
      }
      case 'BED': {
        b.action = 'SLEEPING';
        b.actionDuration = 10;
        b.rotY = 0;
        b.x = -3.22;
        b.z = -2.62;
        b.vert.y = 0.56;
        b.vert.vy = 0;
        b.vert.grounded = true;
        gameStore.props.monitorsActive = false;
        soundEngine.playSleepChime();
        gameStore.setBanner('Resting on the bed', 2000);
        break;
      }
      case 'STOVE': {
        b.action = 'COOKING';
        b.actionDuration = 9;
        b.rotY = STATIONS.STOVE.facingY;
        gameStore.props.stoveActive = true;
        soundEngine.playSizzleBurst();
        gameStore.setBanner('Cooking on the stove', 1800);
        break;
      }
      case 'SINK': {
        b.action = 'WASHING';
        b.actionDuration = 5.5;
        b.rotY = STATIONS.SINK.facingY;
        gameStore.props.sinkActive = true;
        soundEngine.playWaterTap();
        gameStore.setBanner('Washing hands at the sink', 1700);
        break;
      }
      case 'DINING': {
        b.action = 'EATING';
        b.actionDuration = 7.5;
        b.rotY = STATIONS.DINING.facingY;
        soundEngine.playEatCrunch();
        gameStore.setBanner('Enjoying a meal at the table', 1800);
        break;
      }
      case 'FRIDGE': {
        b.action = 'OPENING_FRIDGE';
        b.actionDuration = 6.5;
        b.rotY = STATIONS.FRIDGE.facingY;
        gameStore.props.fridgeOpen = true;
        soundEngine.playFridgeDoor(true);
        gameStore.setBanner('Grabbing a snack from the fridge', 1800);
        break;
      }
      case 'PUSHUPS': {
        b.action = 'PUSHUPS';
        b.actionDuration = 9;
        b.pushupPhase = 0;
        b.lastPushupHalf = 0;
        gameStore.setBanner('Push-up set (tap Move to stand)', 2000);
        break;
      }
      case 'SHOWER': {
        b.action = 'SHOWERING';
        b.actionDuration = 7.5;
        b.x = STATIONS.SHOWER.standX;
        b.z = STATIONS.SHOWER.standZ;
        b.rotY = Math.PI * 0.2;
        b.vert.y = getGroundHeightAt(b.x, b.z);
        b.vert.vy = 0;
        b.vert.grounded = true;
        gameStore.props.showerActive = true;
        soundEngine.playShowerSplash();
        gameStore.setBanner('Freshening up in the shower', 1800);
        break;
      }
      case 'SHOP': {
        gameStore.openShop();
        b.action = 'IDLE';
        b.actionDuration = 1.8;
        break;
      }
      case 'BIKE_SPOT': {
        gameStore.startBikeRide();
        b.action = 'IDLE';
        b.actionDuration = 1.2;
        break;
      }
      case 'CENTER':
      default: {
        b.action = 'STRETCHING';
        b.actionDuration = 5.5;
        gameStore.setBanner('Stretching on the reed mat', 1600);
        break;
      }
    }

    if (elapsed >= 0 && b.action !== 'IDLE') {
      gameStore.stats.score += 5;
    }
    characterMind.recordVisit(stationId, elapsed, b.pendingReason || undefined);
    const voicePool = STATION_VOICE_LINES[stationId];
    if (voicePool && voicePool.length > 0 && elapsed > 0.5) {
      const line = voicePool[Math.floor(Math.random() * voicePool.length)];
      voiceEngine.speak(line, { cooldownMs: 5200, register: gameStore.getVocalRegister() });
    }
    b.pendingReason = '';
    gameStore.clearPendingCommand();
    gameStore.saveProgress();
    gameStore.action = b.action;
    gameStore.emit(true);
  };

  const exitCurrentAction = () => {
    const b = brain.current;
    if (gameStore.props.fridgeOpen) {
      gameStore.props.fridgeOpen = false;
      soundEngine.playFridgeDoor(false);
    }
    if (gameStore.props.stoveActive) gameStore.props.stoveActive = false;
    if (gameStore.props.sinkActive) gameStore.props.sinkActive = false;
    if (gameStore.props.showerActive) gameStore.props.showerActive = false;

    if (b.action === 'SLEEPING') {
      tmpPos.x = STATIONS.BED.standX;
      tmpPos.z = STATIONS.BED.standZ;
      resolveRoomCollision(tmpPos);
      b.x = tmpPos.x;
      b.z = tmpPos.z;
      b.vert.y = getGroundHeightAt(b.x, b.z);
      b.vert.vy = 0;
      b.vert.grounded = true;
      b.exitBlendTimer = 0.45;
      gameStore.props.monitorsActive = true;
    } else if (b.action === 'SITTING' || b.action === 'BROWSING') {
      tmpPos.x = STATIONS.DESK.standX;
      tmpPos.z = STATIONS.DESK.standZ;
      resolveRoomCollision(tmpPos);
      b.x = tmpPos.x;
      b.z = tmpPos.z;
      b.vert.y = getGroundHeightAt(b.x, b.z);
      b.vert.vy = 0;
      b.vert.grounded = true;
      b.exitBlendTimer = 0.35;
    }
    b.action = 'IDLE';
    gameStore.action = 'IDLE';
    gameStore.emit(true);
  };

  const sendToStation = (stationId: StationId) => {
    const b = brain.current;
    const st = STATIONS[stationId];
    exitCurrentAction();
    b.targetStation = stationId;
    const path = buildPathWaypoints(b.x, b.z, st.standX, st.standZ);
    if (path.length === 0) {
      b.targetStation = null;
      b.waypoints = [];
      gameStore.activePath = [];
      voiceEngine.speak("That path is blocked by solid walls right now. I'll stay on this side.", {
        cooldownMs: 5000,
        register: 'FOCUSED',
      });
      gameStore.setBanner('Path blocked — staying clear of walls', 1800);
      gameStore.clearPendingCommand();
      gameStore.emit(true);
      return;
    }
    b.waypoints = path;
    gameStore.activePath = [...path];
    b.action = 'WALKING';
    b.actionTimer = 0;
    gameStore.action = 'WALKING';
    gameStore.emit(true);
  };

  const triggerPulse = (elapsed: number) => {
    const b = brain.current;
    soundEngine.playPulseWave();
    gameStore.triggerPulse(b.x, b.z, elapsed);
    if (b.action !== 'SLEEPING' && b.action !== 'SITTING' && b.action !== 'BROWSING' && b.action !== 'PUSHUPS') {
      b.pulseTimer = 0.7;
    }
    gameStore.setBanner('Energy Pulse! +10 pts', 1300);
  };

  useFrame(() => {
    const dt = sceneTimer.getDelta();
    const t = sceneTimer.getElapsed();
    const b = brain.current;

    // 0a. Hide indoor standing rig while player rides the outdoor bicycle
    if (gameStore.action === 'RIDING_BIKE') {
      if (groupRef.current) groupRef.current.visible = false;
      gameStore.tickRealTimeWeather();
      return;
    }
    if (groupRef.current && !groupRef.current.visible) {
      groupRef.current.visible = true;
    }

    // 0. Handle full progress reset returning character to the center reed mat
    if (gameStore.resetPosSeq !== b.lastResetPosSeq) {
      b.lastResetPosSeq = gameStore.resetPosSeq;
      b.x = 0.35;
      b.z = -0.45;
      b.vx = 0;
      b.vz = 0;
      b.rotY = 0;
      b.action = 'IDLE';
      b.waypoints.length = 0;
      gameStore.activePath = [];
      b.targetStation = null;
      b.vert.y = getGroundHeightAt(b.x, b.z);
      b.vert.vy = 0;
      b.vert.grounded = true;
      b.exitBlendTimer = 0;
      gameStore.action = 'IDLE';
      if (groupRef.current) {
        groupRef.current.position.set(b.x, b.vert.y, b.z);
        groupRef.current.rotation.y = 0;
      }
      gameStore.emit(true);
    }

    // 1. Station command queue
    if (gameStore.pendingCommand && gameStore.pendingCommand.seq !== b.lastCmdSeq) {
      b.lastCmdSeq = gameStore.pendingCommand.seq;
      sendToStation(gameStore.pendingCommand.station);
    }

    // 2. Pulse trigger (F / Pulse button)
    if (gameInput.actions.pulseQueued) {
      gameInput.actions.pulseQueued = false;
      soundEngine.unlock();
      characterMind.grantInsight('SENSE', 1.4, 'Centered awareness radiating outward.', t);
      triggerPulse(t);
    }

    // 2b. Mind Check / Insight trigger (I / Reflect button)
    if (gameInput.actions.mindCheckQueued) {
      gameInput.actions.mindCheckQueued = false;
      soundEngine.unlock();
      soundEngine.playGoalChime();
      const rec = characterMind.chooseNextStation(b.x, b.z, gameStore.stats, gameStore.props, t);
      characterMind.grantInsight('SENSE', 1.2, `Noticed ${characterMind.seenStations.length} area(s) in ${characterMind.zone}.`, t);
      characterMind.grantInsight('WISDOM', 1.8, rec.reason, t);
      b.mindGlowTimer = 1.6;
      gameStore.stats.score += 8;
      gameStore.setBanner(`Insight: ${rec.reason}`, 3200);
      voiceEngine.speak(rec.reason, {
        priority: true,
        cooldownMs: 1200,
        register: gameStore.getVocalRegister(),
      });
      gameStore.emit(true);
    }

    // 3. Movement input switches cleanly from Auto -> Manual
    const move = getMoveVector();
    if (move.mag > 0.14 && gameStore.controlMode === 'AUTO') {
      gameStore.setControlMode('MANUAL');
    }

    // 4. Jump request (Space / Jump button)
    const jumpQueued = gameInput.actions.jumpQueued;
    if (jumpQueued) {
      gameInput.actions.jumpQueued = false;
      soundEngine.unlock();
      if (b.action === 'SLEEPING' || b.action === 'SITTING' || b.action === 'BROWSING' || b.action === 'PUSHUPS') {
        exitCurrentAction();
      }
      if (gameStore.controlMode === 'AUTO') {
        gameStore.setControlMode('MANUAL');
      }
    }

    // 5. Proximity station check
    const nearby = findNearbyStation(b.x, b.z);
    const nearbyId = nearby?.id ?? null;
    if (nearbyId !== b.prevNearby) {
      b.prevNearby = nearbyId;
      gameStore.nearbyStation = nearbyId;
      gameStore.emit(true);
    }

    // 6. Interact (E / Use button)
    if (gameInput.actions.interactQueued) {
      gameInput.actions.interactQueued = false;
      soundEngine.unlock();
      if (b.action !== 'IDLE' && b.action !== 'WALKING' && b.action !== 'CROUCHING') {
        exitCurrentAction();
      } else if (nearbyId) {
        enterStationAction(nearbyId, t);
      } else {
        b.action = 'STRETCHING';
        b.actionTimer = 0;
        b.actionDuration = 2.4;
        gameStore.action = 'STRETCHING';
        soundEngine.playGoalChime();
        gameStore.stats.score += 5;
        gameStore.setBanner('Balance & Stretch! +5 pts', 1300);
        gameStore.emit(true);
      }
    }

    // 7. Determine desired horizontal velocity
    const surface = getSurfaceAt(b.x, b.z);
    const friction = getFloorFriction(surface);
    let desiredVx = 0;
    let desiredVz = 0;
    let followingPath = false;

    if (gameStore.controlMode === 'MANUAL' && move.mag > 0.1) {
      if (
        b.action === 'SLEEPING' ||
        b.action === 'SITTING' ||
        b.action === 'BROWSING' ||
        b.action === 'PUSHUPS' ||
        b.action === 'COOKING' ||
        b.action === 'EATING' ||
        b.action === 'WASHING' ||
        b.action === 'CHANGING_OUTFIT' ||
        b.action === 'OPENING_FRIDGE' ||
        b.action === 'SHOWERING' ||
        b.action === 'STRETCHING'
      ) {
        exitCurrentAction();
      }
      b.waypoints.length = 0;
      gameStore.activePath = [];
      b.targetStation = null;
      gameStore.clearPendingCommand();

      const camYaw = gameInput.liveCamYaw;
      const cosY = Math.cos(camYaw);
      const sinY = Math.sin(camYaw);
      const dirX = move.x * cosY + move.y * sinY;
      const dirZ = -move.x * sinY + move.y * cosY;

      const isRunning = gameInput.sprint || gameInput.runToggle;
      const dimFactor = characterMind.lightLevel === 'Dim' && b.x > -4.2 ? 0.84 : 1.0;
      const wetFactor = surface === 'bath' ? 0.92 : 1.0;
      const speedCap = (gameInput.crouch
        ? EARTH_PHYSICS.WALK_SPEED * 0.56
        : isRunning
          ? EARTH_PHYSICS.SPRINT_SPEED
          : EARTH_PHYSICS.WALK_SPEED) * dimFactor * wetFactor;

      desiredVx = dirX * speedCap * move.mag;
      desiredVz = dirZ * speedCap * move.mag;
    } else if (b.action === 'WALKING' && b.waypoints.length > 0) {
      followingPath = true;
      const wp = b.waypoints[0];
      const dx = wp.x - b.x;
      const dz = wp.z - b.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.14) {
        b.waypoints.shift();
        gameStore.activePath = [...b.waypoints];
        if (b.waypoints.length === 0 && b.targetStation) {
          enterStationAction(b.targetStation, t);
        }
      } else {
        const dimFactor = characterMind.lightLevel === 'Dim' ? 0.84 : 1.0;
        const navSpeed = Math.min(EARTH_PHYSICS.WALK_SPEED * dimFactor, Math.max(0.55, dist * 3.0));
        desiredVx = (dx / dist) * navSpeed;
        desiredVz = (dz / dist) * navSpeed;
      }
    }

    // Apply acceleration + surface friction
    const accel = b.vert.grounded ? EARTH_PHYSICS.ACCEL_GROUND : EARTH_PHYSICS.ACCEL_AIR;
    const prevVx = b.vx;
    const prevVz = b.vz;
    if (desiredVx !== 0 || desiredVz !== 0) {
      const rate = 1 - Math.exp(-accel * dt);
      b.vx += (desiredVx - b.vx) * rate;
      b.vz += (desiredVz - b.vz) * rate;
    } else {
      const drag = b.vert.grounded ? friction : 1.4;
      const decay = Math.exp(-drag * dt);
      b.vx *= decay;
      b.vz *= decay;
      if (Math.hypot(b.vx, b.vz) < 0.025) {
        b.vx = 0;
        b.vz = 0;
      }
    }

    // Integrate horizontal motion with substepped anti-tunneling collision resolution
    if (b.bumpCooldown > 0) b.bumpCooldown -= dt;
    if (b.bumpRecoil > 0) b.bumpRecoil = Math.max(0, b.bumpRecoil - dt * 4);
    const speed = Math.hypot(b.vx, b.vz);
    if (speed > 0.01 && b.action !== 'SLEEPING' && b.action !== 'SITTING' && b.action !== 'BROWSING') {
      const moveX = b.vx * dt;
      const moveZ = b.vz * dt;
      const moveDist = Math.hypot(moveX, moveZ);
      const maxSubstep = 0.036; // smaller than half of thinnest wall/shower glass (0.08 m)
      const steps = Math.max(1, Math.ceil(moveDist / maxSubstep));
      const sx = moveX / steps;
      const sz = moveZ / steps;
      let hitAny = false;
      let hitWallAny = false;
      let hitLabelAny: string | null = null;

      for (let i = 0; i < steps; i++) {
        const nextX = b.x + sx;
        const nextZ = b.z + sz;
        tmpPos.x = nextX;
        tmpPos.z = nextZ;
        const col = resolveRoomCollision(tmpPos, undefined, gameStore.props.doorOpen);
        if (col.hit) {
          hitAny = true;
          if (col.hitWall) hitWallAny = true;
          if (col.hitLabel && !hitLabelAny) hitLabelAny = col.hitLabel;
          if (Math.abs(tmpPos.x - nextX) > 0.001) b.vx *= 0.08;
          if (Math.abs(tmpPos.z - nextZ) > 0.001) b.vz *= 0.08;
        }
        b.x = tmpPos.x;
        b.z = tmpPos.z;
      }

      const nowOutdoors = b.x < -4.35;
      if (nowOutdoors !== b.wasOutdoors) {
        b.wasOutdoors = nowOutdoors;
        if (nowOutdoors) {
          const line = gameStore.weather.isRaining
            ? 'Stepped outside into the Lusaka rain. Lusaka Mart is just across the street.'
            : 'Stepped outside onto the porch. Fresh air out here — Lusaka Mart is across the road.';
          gameStore.setBanner(gameStore.weather.isRaining ? 'Outdoors · Rainy Lusaka street' : 'Outdoors · Lusaka street', 2400);
          voiceEngine.speak(line, { cooldownMs: 8000, register: gameStore.getVocalRegister() });
        } else {
          gameStore.setBanner('Back inside the studio', 1600);
        }
      }

      if (hitAny && speed > 0.85 && b.bumpCooldown <= 0 && !followingPath) {
        b.bumpCooldown = 7.5;
        b.bumpRecoil = 0.14;
        soundEngine.playWallBump(hitWallAny);
        const bumpLine = hitWallAny
          ? WALL_BUMP_LINES[Math.floor(Math.random() * WALL_BUMP_LINES.length)]
          : OBSTACLE_BUMP_LINES(hitLabelAny ?? 'furniture');
        characterMind.addThought('SENSE', bumpLine, t);
        voiceEngine.speak(bumpLine, { cooldownMs: 4200, register: 'REFLEX' });
        gameStore.setBanner(hitWallAny ? 'Solid wall — cannot walk through' : `Bumped ${hitLabelAny ?? 'object'}`, 1600);
        gameStore.emit(true);
      }

      const targetYaw = Math.atan2(b.vx, b.vz);
      const turnDelta = angleDiff(b.rotY, targetYaw);
      b.rotY += turnDelta * (1 - Math.exp(-10 * dt));

      const accMag = Math.hypot(b.vx - prevVx, b.vz - prevVz) / Math.max(dt, 0.001);
      const targetLean = THREE.MathUtils.clamp(-turnDelta * 0.08 * Math.min(1, speed), -0.09, 0.09);
      b.leanZ = damp(b.leanZ, targetLean + (accMag > 12 ? 0.02 : 0), 8, dt);
    } else {
      b.leanZ = damp(b.leanZ, 0, 10, dt);
    }

    // 8. Real Earth Vertical Physics (g = 9.80665 m/s²)
    const isLockedPose = b.action === 'SLEEPING' || b.action === 'SITTING' || b.action === 'BROWSING';
    if (!isLockedPose) {
      const groundY = getGroundHeightAt(b.x, b.z);
      const vRes = stepVerticalPhysics(
        b.vert,
        groundY,
        dt,
        jumpQueued && b.action !== 'PUSHUPS'
      );
      if (vRes.jumped) {
        soundEngine.playJump();
        gameStore.stats.score += 3;
        gameStore.setBanner('Jump!', 700);
        if (Math.random() < 0.45) {
          voiceEngine.speak('Yep, Earth gravity still works in here.', {
            cooldownMs: 8000,
            register: 'EXERTION',
          });
        }
        gameStore.emit(true);
      }
      if (vRes.landed && vRes.impactSpeed > 0.9) {
        soundEngine.playLand(surface, vRes.impactSpeed);
      }
    }

    const isAirborne = !b.vert.grounded && !isLockedPose;
    const isMoving = speed > 0.12 && !isLockedPose;
    const isBusy =
      isLockedPose ||
      b.action === 'PUSHUPS' ||
      b.action === 'COOKING' ||
      b.action === 'EATING' ||
      b.action === 'WASHING' ||
      b.action === 'CHANGING_OUTFIT' ||
      b.action === 'OPENING_FRIDGE' ||
      b.action === 'SHOWERING' ||
      b.action === 'STRETCHING';

    if (!isBusy) {
      const nextAct: CharacterAction = isAirborne
        ? 'JUMPING'
        : gameInput.crouch && b.vert.grounded
          ? 'CROUCHING'
          : isMoving
            ? 'WALKING'
            : 'IDLE';
      if (nextAct !== b.action && !followingPath) {
        b.action = nextAct;
        gameStore.action = nextAct;
        gameStore.emit(true);
      }
    }

    // 9. Wise autonomous decisions
    b.actionTimer += dt;
    if (b.action !== 'WALKING' && b.action !== 'IDLE' && b.action !== 'JUMPING' && b.action !== 'CROUCHING') {
      gameStore.applyActivityTick(b.action, dt);
      if (gameStore.controlMode === 'AUTO' && b.actionTimer >= b.actionDuration) {
        const decision = characterMind.chooseNextStation(b.x, b.z, gameStore.stats, gameStore.props, t);
        b.pendingReason = decision.reason;
        characterMind.addThought(decision.pillar, decision.reason, t);
        gameStore.setBanner(decision.reason, 2200);
        sendToStation(decision.station);
      }
    } else if (gameStore.controlMode === 'AUTO' && b.action === 'IDLE' && b.actionTimer >= 2.0) {
      const decision = characterMind.chooseNextStation(b.x, b.z, gameStore.stats, gameStore.props, t);
      b.pendingReason = decision.reason;
      characterMind.addThought(decision.pillar, decision.reason, t);
      gameStore.setBanner(decision.reason, 2200);
      sendToStation(decision.station);
    }

    // 10. Activity-synced sound effects
    b.sfxTimer -= dt;
    if (isMoving && b.vert.grounded) {
      const prevSin = Math.sin(b.walkPhase);
      b.walkPhase += dt * Math.max(2.0, speed * 4.4);
      const currSin = Math.sin(b.walkPhase);
      if ((prevSin < 0 && currSin >= 0) || (prevSin > 0 && currSin <= 0)) {
        const sign = currSin >= 0 ? 1 : -1;
        if (sign !== b.lastStepSign) {
          b.lastStepSign = sign;
          soundEngine.playFootstep(surface, (gameInput.sprint || gameInput.runToggle) && !gameInput.crouch);
          gameStore.addStep();
        }
      }
    } else if (b.action === 'SITTING' && b.sfxTimer <= 0) {
      soundEngine.playKeyClick();
      b.sfxTimer = 0.14 + Math.random() * 0.22;
    } else if (b.action === 'BROWSING' && b.sfxTimer <= 0) {
      soundEngine.playKeyClick();
      b.sfxTimer = 0.28 + Math.random() * 0.45;
    } else if (b.action === 'COOKING' && b.sfxTimer <= 0) {
      soundEngine.playSizzleBurst();
      b.sfxTimer = 1.6 + Math.random() * 0.8;
    } else if (b.action === 'EATING' && b.sfxTimer <= 0) {
      soundEngine.playEatCrunch();
      b.sfxTimer = 0.9 + Math.random() * 0.5;
    } else if (b.action === 'WASHING' && b.sfxTimer <= 0) {
      soundEngine.playWaterTap();
      b.sfxTimer = 0.42;
    } else if (b.action === 'SHOWERING' && b.sfxTimer <= 0) {
      soundEngine.playShowerSplash();
      b.sfxTimer = 0.36;
    }

    if (b.pulseTimer > 0) b.pulseTimer -= dt;
    if (b.mindGlowTimer > 0) b.mindGlowTimer -= dt;

    // 10a. While browsing online at the desk, autonomously explore pages matching player interests
    if (b.action === 'BROWSING' && !gameStore.browser.open) {
      b.browseTimer -= dt;
      if (b.browseTimer <= 0) {
        b.browseTimer = 3.6 + Math.random() * 1.6;
        gameStore.browseNextForInterest(undefined, t, false);
      }
    }

    // 10b. Cognitive tick & gentle day-night cycle
    gameStore.tickDayCycle(dt);
    b.mindTickTimer += dt;
    if (b.mindTickTimer >= 0.18) {
      const mindDt = b.mindTickTimer;
      b.mindTickTimer = 0;
      characterMind.tick(
        mindDt,
        t,
        b.x,
        b.z,
        b.rotY,
        headRef.current?.rotation.y ?? 0,
        b.action,
        gameStore.stats,
        gameStore.props
      );
      gameStore.saveProgress(false);
    }

    // 10c. Occasional natural spoken self-aware reflection
    b.voiceReflectTimer -= dt;
    if (b.voiceReflectTimer <= 0 && b.action !== 'SLEEPING') {
      b.voiceReflectTimer = 28 + Math.random() * 14;
      voiceEngine.speak(characterMind.currentThought, {
        cooldownMs: 12000,
        register: gameStore.getVocalRegister(),
      });
    }

    // 11. World root transform (with smooth exit glide off bed/desk — zero 1-frame snap)
    if (groupRef.current) {
      if (b.action === 'SLEEPING') {
        groupRef.current.position.x = damp(groupRef.current.position.x, -3.22, 10, dt);
        groupRef.current.position.z = damp(groupRef.current.position.z, -2.62, 10, dt);
        groupRef.current.position.y = damp(groupRef.current.position.y, 0.56, 10, dt);
      } else if (b.action === 'SITTING' || b.action === 'BROWSING') {
        groupRef.current.position.x = damp(groupRef.current.position.x, 2.85, 10, dt);
        groupRef.current.position.z = damp(groupRef.current.position.z, -2.56, 10, dt);
        groupRef.current.position.y = damp(groupRef.current.position.y, 0.0, 10, dt);
      } else if (b.exitBlendTimer > 0) {
        b.exitBlendTimer = Math.max(0, b.exitBlendTimer - dt);
        groupRef.current.position.x = damp(groupRef.current.position.x, b.x, 12, dt);
        groupRef.current.position.z = damp(groupRef.current.position.z, b.z, 12, dt);
        groupRef.current.position.y = damp(groupRef.current.position.y, b.vert.y, 12, dt);
      } else {
        groupRef.current.position.x = b.x;
        groupRef.current.position.z = b.z;
        groupRef.current.position.y = b.vert.y;
      }

      groupRef.current.rotation.y += angleDiff(groupRef.current.rotation.y, b.rotY) * (1 - Math.exp(-12 * dt));

      gameStore.characterPos.x = groupRef.current.position.x;
      gameStore.characterPos.y = groupRef.current.position.y;
      gameStore.characterPos.z = groupRef.current.position.z;
      gameStore.characterPos.rotY = groupRef.current.rotation.y;
      gameStore.characterPos.headYaw = headRef.current?.rotation.y ?? 0;
    }

    // 12. Articulated joint targets + EXACT support-foot grounding IK
    const breath = Math.sin(t * 2.2) * 0.012;
    const targetCrouch = gameInput.crouch && b.vert.grounded && !isLockedPose && b.action !== 'PUSHUPS' ? 1 : 0;
    b.crouchBlend = damp(b.crouchBlend, targetCrouch, 10, dt);
    const squashCrouch = THREE.MathUtils.clamp(b.vert.landingSquash * 0.7, 0, 0.48);
    const crouchTotal = Math.min(1, b.crouchBlend + squashCrouch);

    let bodyPitch = 0;
    let bodyY = 0;
    let bodyRoll = b.leanZ;
    let torsoPitch = -0.025;
    let torsoRoll = 0;
    let torsoYaw = 0;
    let lHipX = -0.028, lKneeX = 0.048, rHipX = -0.028, rKneeX = 0.048;
    let lShX = -0.04, lShZ = -0.095, lElbX = -0.22;
    let rShX = -0.04, rShZ = 0.095, rElbX = -0.22;
    let headX = 0, headY = 0;
    let customHipsY: number | null = null;

    if (isAirborne) {
      const riseFactor = THREE.MathUtils.clamp(b.vert.vy / 3.0, -1, 1);
      lHipX = -0.35 - Math.max(0, riseFactor) * 0.18;
      rHipX = -0.22;
      lKneeX = 0.65;
      rKneeX = 0.48;
      lShX = -0.6 - riseFactor * 0.35;
      rShX = -0.6 - riseFactor * 0.35;
      lElbX = -0.5;
      rElbX = -0.5;
      torsoPitch = 0.08;
      customHipsY = 0.84;
    } else if (b.action === 'SITTING' || b.action === 'BROWSING') {
      lHipX = -1.52;
      rHipX = -1.52;
      lKneeX = 1.52;
      rKneeX = 1.52;
      const browsing = b.action === 'BROWSING';
      torsoPitch = (browsing ? 0.02 : 0.04) + Math.sin(t * 1.9) * 0.015;
      lShX = browsing ? -0.78 : -0.84;
      rShX = browsing ? -0.82 : -0.84;
      lShZ = -0.08;
      rShZ = 0.08;
      lElbX = (browsing ? -0.74 : -0.8) + Math.sin(t * (browsing ? 6 : 14)) * (browsing ? 0.035 : 0.07);
      rElbX = (browsing ? -0.78 : -0.8) + Math.cos(t * (browsing ? 9 : 14)) * (browsing ? 0.045 : 0.07);
      headX = browsing ? 0.02 : 0.03;
      headY = Math.sin(t * (browsing ? 1.1 : 0.8)) * (browsing ? 0.2 : 0.13);
      customHipsY = 0.54;
    } else if (b.action === 'SLEEPING') {
      bodyPitch = -Math.PI / 2;
      bodyY = 0.088;
      lHipX = 0;
      rHipX = 0;
      lKneeX = 0.06;
      rKneeX = 0.06;
      lElbX = -0.3;
      rElbX = -0.18;
      lShZ = -0.14;
      rShZ = 0.12;
      headY = Math.sin(t * 0.4) * 0.14;
      customHipsY = 0.0;
    } else if (b.action === 'PUSHUPS') {
      b.pushupPhase += dt * 2.75;
      const repWave = (Math.sin(b.pushupPhase) + 1) * 0.5;
      const half = Math.floor(b.pushupPhase / (Math.PI * 2));
      if (half > b.lastPushupHalf) {
        b.lastPushupHalf = half;
        soundEngine.playPushupRep();
        gameStore.addPushup();
        if (half % 3 === 0) {
          voiceEngine.speak(`${half} reps in. Hands solid on the mat.`, {
            cooldownMs: 4000,
            register: 'EXERTION',
          });
        }
      }
      // Exact analytical FK push-up matching CharacterRig bone lengths so hands stay ABOVE floor:
      // torsoY=0.07, shoulderY=0.475 -> spine=0.545; upperArm=0.275; lowerArm+palm=0.305
      const abduction = 0.24;
      const cosAbd = Math.cos(abduction);
      const upperAngle = 0.14 + (1 - repWave) * 1.05; // 0.14 (arms straight) -> 1.19 (low chest)
      const armDrop = 0.275 * Math.cos(upperAngle) * cosAbd + 0.305 * cosAbd;
      // Solve body tilt around toes planted at y = +0.008 (1.395 * sin(tilt) + 0.16 * cos(tilt) = armDrop)
      const sinTilt = THREE.MathUtils.clamp((armDrop - 0.155) / 1.395, 0.1, 0.42);
      const tilt = Math.asin(sinTilt);
      bodyPitch = Math.PI / 2 - tilt;
      torsoPitch = 0;
      bodyY = 0.008 + 0.85 * Math.sin(tilt) + 0.16 * Math.cos(tilt);
      lShX = -bodyPitch + upperAngle;
      rShX = -bodyPitch + upperAngle;
      lShZ = -abduction;
      rShZ = abduction;
      lElbX = -upperAngle;
      rElbX = -upperAngle;
      headX = -0.26;
      customHipsY = 0.0;
    } else if (isMoving) {
      const s = Math.sin(b.walkPhase);
      const c = Math.cos(b.walkPhase);
      const strideAmp = THREE.MathUtils.clamp(speed / EARTH_PHYSICS.WALK_SPEED, 0.45, 1.35);
      const crouchAtten = 1 - crouchTotal * 0.35;
      lHipX = s * 0.46 * strideAmp * crouchAtten - crouchTotal * 0.52;
      rHipX = -s * 0.46 * strideAmp * crouchAtten - crouchTotal * 0.52;
      lKneeX = Math.max(0, -s * 0.62 * strideAmp + (c > 0 ? 0.12 : 0)) + crouchTotal * 1.04;
      rKneeX = Math.max(0, s * 0.62 * strideAmp + (c < 0 ? 0.12 : 0)) + crouchTotal * 1.04;
      lShX = -s * 0.38 * strideAmp;
      rShX = s * 0.38 * strideAmp;
      lShZ = -0.095;
      rShZ = 0.095;
      lElbX = -0.24 - Math.max(0, -s * 0.24);
      rElbX = -0.24 - Math.max(0, s * 0.24);
      torsoPitch = 0.025 + (speed > 2.0 ? 0.08 : 0) + crouchTotal * 0.24;
      torsoRoll = s * 0.026;
      torsoYaw = -s * 0.085 * strideAmp;
      headY = s * 0.045 * strideAmp;
    } else if (crouchTotal > 0.02) {
      const sq = solveCrouchAngles(crouchTotal);
      lHipX = sq.hipX;
      rHipX = sq.hipX;
      lKneeX = sq.kneeX;
      rKneeX = sq.kneeX;
      torsoPitch = crouchTotal * 0.24;
      lShX = -0.35 * crouchTotal;
      rShX = -0.35 * crouchTotal;
      lElbX = -0.5 * crouchTotal;
      rElbX = -0.5 * crouchTotal;
      headX = -crouchTotal * 0.12;
    } else if (b.action === 'COOKING') {
      torsoPitch = 0.06;
      rShX = -0.8;
      rShZ = 0.1 + Math.sin(t * 4.2) * 0.14;
      rElbX = -0.62 + Math.cos(t * 4.2) * 0.14;
      lShX = -0.52;
      lShZ = -0.08;
      lElbX = -0.68;
      headX = 0.14;
    } else if (b.action === 'WASHING') {
      torsoPitch = 0.08;
      rShX = -0.78 + Math.sin(t * 8) * 0.08;
      lShX = -0.78 - Math.sin(t * 8) * 0.08;
      rShZ = 0.1;
      lShZ = -0.1;
      rElbX = -0.68;
      lElbX = -0.68;
      headX = 0.15;
    } else if (b.action === 'EATING') {
      const bite = (Math.sin(t * 2.4) + 1) * 0.5;
      torsoPitch = 0.05;
      rShX = -0.82 - bite * 0.24;
      rElbX = -0.76 - bite * 0.58;
      lShX = -0.42;
      lElbX = -0.52;
      headX = 0.1 + bite * 0.05;
    } else if (b.action === 'CHANGING_OUTFIT') {
      const sw = Math.sin(t * 6);
      lShX = -0.55 + sw * 0.15;
      rShX = -0.55 - sw * 0.15;
      lElbX = -0.7;
      rElbX = -0.7;
      headX = 0.12;
      headY = sw * 0.22;
    } else if (b.action === 'OPENING_FRIDGE') {
      torsoPitch = 0.04;
      rShX = -0.96 + Math.sin(t * 2.5) * 0.1;
      rElbX = -0.42;
      lShX = -0.25;
      lElbX = -0.42;
      headX = 0.05;
    } else if (b.action === 'SHOWERING') {
      torsoPitch = -0.04;
      rShX = -1.2 + Math.sin(t * 4.5) * 0.2;
      lShX = -1.05 + Math.cos(t * 4.2) * 0.18;
      rElbX = -0.95;
      lElbX = -0.92;
      headX = -0.18;
    } else if (b.action === 'STRETCHING') {
      const sw = (Math.sin(t * 2.4) + 1) * 0.5;
      lShX = -2.35 * sw;
      rShX = -2.35 * sw;
      lShZ = -0.24;
      rShZ = 0.24;
      lElbX = -0.16;
      rElbX = -0.16;
      torsoPitch = -0.06 * sw;
      headX = -0.1 * sw;
    } else {
      // Natural athletic relaxed standing posture with subtle shoulder breathing sway
      const idleSway = Math.sin(t * 0.95);
      lShZ = -0.095 - breath * 0.9;
      rShZ = 0.095 + breath * 0.9;
      torsoYaw = idleSway * 0.025;
      if (characterMind.lightLevel === 'Dim') {
        headY = Math.sin(t * 1.1) * 0.4;
        headX = 0.04;
      } else if (characterMind.nearWindowDaylight) {
        headY = THREE.MathUtils.clamp(angleDiff(b.rotY, Math.PI), -0.58, 0.58);
        headX = -0.07;
      } else if (characterMind.focusTargetPos) {
        const fp = characterMind.focusTargetPos;
        const bearing = Math.atan2(fp.x - b.x, fp.z - b.z);
        headY = THREE.MathUtils.clamp(angleDiff(b.rotY, bearing), -0.62, 0.62);
      } else {
        headY = Math.sin(t * 0.7) * 0.22;
      }
      torsoRoll = idleSway * 0.014;
    }

    if (characterMind.inTightSpace && !isAirborne && b.action !== 'SLEEPING' && b.action !== 'PUSHUPS' && b.action !== 'STRETCHING') {
      lShZ = Math.max(lShZ, -0.025);
      rShZ = Math.min(rShZ, 0.025);
    }

    if (followingPath && b.waypoints.length > 0 && !isAirborne) {
      const wp = b.waypoints[0];
      const bearing = Math.atan2(wp.x - b.x, wp.z - b.z);
      headY = THREE.MathUtils.clamp(angleDiff(b.rotY, bearing), -0.5, 0.5);
    }

    if (b.pulseTimer > 0) {
      lShZ = -0.45;
      rShZ = 0.45;
      lElbX = -0.35;
      rElbX = -0.35;
    }

    const outdoorsInRain = b.x < -4.35 && gameStore.weather.isRaining;
    const holdingUmbrella = outdoorsInRain && gameStore.ownedUpgrades.umbrella && !isAirborne && b.action !== 'PUSHUPS';
    if (raincoatRef.current) {
      raincoatRef.current.visible = outdoorsInRain && gameStore.ownedUpgrades.raincoat && b.action !== 'PUSHUPS';
    }
    if (umbrellaRef.current) {
      umbrellaRef.current.visible = holdingUmbrella;
    }
    if (holdingUmbrella) {
      rShX = -1.36 + (isMoving ? Math.sin(b.walkPhase) * 0.04 : 0);
      rShZ = 0.08;
      rElbX = 0.0;
    }

    const lam = 14;
    if (bodyRef.current) {
      bodyRef.current.rotation.x = damp(bodyRef.current.rotation.x, bodyPitch, 9, dt);
      bodyRef.current.rotation.z = damp(bodyRef.current.rotation.z, bodyRoll, 9, dt);
      bodyRef.current.position.y = damp(bodyRef.current.position.y, bodyY, 9, dt);
    }
    if (leftHipRef.current) leftHipRef.current.rotation.x = damp(leftHipRef.current.rotation.x, lHipX, lam, dt);
    if (rightHipRef.current) rightHipRef.current.rotation.x = damp(rightHipRef.current.rotation.x, rHipX, lam, dt);
    if (leftKneeRef.current) leftKneeRef.current.rotation.x = damp(leftKneeRef.current.rotation.x, lKneeX, lam, dt);
    if (rightKneeRef.current) rightKneeRef.current.rotation.x = damp(rightKneeRef.current.rotation.x, rKneeX, lam, dt);

    if (leftAnkleRef.current && rightAnkleRef.current) {
      const lH = leftHipRef.current?.rotation.x ?? 0;
      const lK = leftKneeRef.current?.rotation.x ?? 0;
      const rH = rightHipRef.current?.rotation.x ?? 0;
      const rK = rightKneeRef.current?.rotation.x ?? 0;
      const targetLAnk = isAirborne ? 0.22 : b.action === 'SLEEPING' ? 0.35 : b.action === 'PUSHUPS' ? -0.55 : THREE.MathUtils.clamp(-(lH + lK), -0.68, 0.55);
      const targetRAnk = isAirborne ? 0.18 : b.action === 'SLEEPING' ? 0.35 : b.action === 'PUSHUPS' ? -0.55 : THREE.MathUtils.clamp(-(rH + rK), -0.68, 0.55);
      leftAnkleRef.current.rotation.x = damp(leftAnkleRef.current.rotation.x, targetLAnk, 16, dt);
      rightAnkleRef.current.rotation.x = damp(rightAnkleRef.current.rotation.x, targetRAnk, 16, dt);
    }

    if (hipsRef.current) {
      if (customHipsY !== null) {
        hipsRef.current.position.y = damp(hipsRef.current.position.y, customHipsY, 10, dt);
      } else {
        const lH = leftHipRef.current?.rotation.x ?? lHipX;
        const lK = leftKneeRef.current?.rotation.x ?? lKneeX;
        const rH = rightHipRef.current?.rotation.x ?? rHipX;
        const rK = rightKneeRef.current?.rotation.x ?? rKneeX;
        const targetHipsY = solveGroundedHipsY(lH, lK, rH, rK);
        if (Math.abs(hipsRef.current.position.y - targetHipsY) > 0.14) {
          hipsRef.current.position.y = damp(hipsRef.current.position.y, targetHipsY, 12, dt);
        } else {
          hipsRef.current.position.y = targetHipsY;
        }
      }
    }

    if (torsoRef.current) {
      torsoRef.current.rotation.x = damp(torsoRef.current.rotation.x, torsoPitch - b.bumpRecoil, lam, dt);
      torsoRef.current.rotation.y = damp(torsoRef.current.rotation.y, torsoYaw, 10, dt);
      torsoRef.current.rotation.z = damp(torsoRef.current.rotation.z, torsoRoll, lam, dt);
      torsoRef.current.scale.set(1 + breath, 1 + breath * 0.4, 1 + breath);
    }
    if (leftShoulderRef.current) {
      leftShoulderRef.current.rotation.x = damp(leftShoulderRef.current.rotation.x, lShX, lam, dt);
      leftShoulderRef.current.rotation.z = damp(leftShoulderRef.current.rotation.z, lShZ, lam, dt);
    }
    if (rightShoulderRef.current) {
      rightShoulderRef.current.rotation.x = damp(rightShoulderRef.current.rotation.x, rShX, lam, dt);
      rightShoulderRef.current.rotation.z = damp(rightShoulderRef.current.rotation.z, rShZ, lam, dt);
    }
    if (leftElbowRef.current) leftElbowRef.current.rotation.x = damp(leftElbowRef.current.rotation.x, lElbX, lam, dt);
    if (rightElbowRef.current) rightElbowRef.current.rotation.x = damp(rightElbowRef.current.rotation.x, rElbX, lam, dt);
    if (headRef.current) {
      headRef.current.rotation.x = damp(headRef.current.rotation.x, headX, 8, dt);
      headRef.current.rotation.y = damp(headRef.current.rotation.y, headY, 8, dt);
    }

    // Hard post-damp floor clamp during push-ups: guarantees palms NEVER enter under the map
    if (b.action === 'PUSHUPS' && bodyRef.current && torsoRef.current && leftShoulderRef.current && leftElbowRef.current) {
      const bp = bodyRef.current.rotation.x;
      const tp = torsoRef.current.rotation.x;
      const hy = hipsRef.current?.position.y ?? 0;
      const shY = (hy + 0.07) * Math.cos(bp) + 0.475 * Math.cos(bp + tp);
      const lShAng = bp + tp + leftShoulderRef.current.rotation.x;
      const lElAng = lShAng + leftElbowRef.current.rotation.x;
      const cosZ = Math.cos(leftShoulderRef.current.rotation.z);
      const palmRelY = shY - 0.275 * Math.cos(lShAng) * cosZ - 0.305 * Math.cos(lElAng) * cosZ;
      const minFloorClearance = 0.004;
      if (bodyRef.current.position.y + palmRelY < minFloorClearance) {
        bodyRef.current.position.y = minFloorClearance - palmRelY;
      }
      // Also guarantee chest front never clips below floor during rapid drop transitions
      const chestRelY = (hy + 0.07) * Math.cos(bp) + 0.37 * Math.cos(bp + tp) - 0.16 * Math.sin(bp + tp);
      if (bodyRef.current.position.y + chestRelY < 0.012) {
        bodyRef.current.position.y = 0.012 - chestRelY;
      }
    }

    if (leftLidRef.current && rightLidRef.current) {
      let lidScaleY = 0.08;
      if (b.action === 'SLEEPING') {
        lidScaleY = 1.05;
      } else {
        b.blinkTimer -= dt;
        if (b.blinkTimer <= 0) {
          b.blinkPhase += dt * 11.5;
          if (b.blinkPhase >= Math.PI) {
            b.blinkPhase = 0;
            b.blinkTimer = 2.6 + Math.random() * 2.8;
          } else {
            lidScaleY = Math.max(0.08, Math.sin(b.blinkPhase) * 1.05);
          }
        }
      }
      leftLidRef.current.scale.y = damp(leftLidRef.current.scale.y, lidScaleY, 26, dt);
      rightLidRef.current.scale.y = damp(rightLidRef.current.scale.y, lidScaleY, 26, dt);
    }

    if (coreMatRef.current) {
      if (b.mindGlowTimer > 0 || characterMind.mood === 'Calm' || characterMind.mood === 'Inspired') {
        CORE_TARGET.copy(CORE_EMERALD);
      } else if (characterMind.mood === 'Focused') {
        CORE_TARGET.copy(CORE_INDIGO);
      } else if (characterMind.mood === 'Tired' || characterMind.mood === 'Hungry') {
        CORE_TARGET.copy(CORE_AMBER);
      } else {
        CORE_TARGET.copy(CORE_CYAN);
      }
      const coreAlpha = 1 - Math.exp(-4.5 * dt);
      coreMatRef.current.emissive.lerp(CORE_TARGET, coreAlpha);
      coreMatRef.current.color.lerp(CORE_TARGET, coreAlpha);
      const targetGlow = b.pulseTimer > 0 ? 3.2 : b.mindGlowTimer > 0 ? 2.4 : 1.25 + Math.sin(t * 2.6) * 0.2;
      coreMatRef.current.emissiveIntensity = damp(coreMatRef.current.emissiveIntensity, targetGlow, 10, dt);
    }

    // 13. Change-checked telemetry emit (eliminates wasteful 6x/s React HUD re-renders while idle)
    b.readoutTimer += dt;
    if (b.readoutTimer >= 0.2) {
      b.readoutTimer = 0;
      const grounded = b.vert.grounded || isLockedPose;
      gameStore.physics.grounded = grounded;
      gameStore.physics.speedMs = speed;
      gameStore.physics.vyMs = b.vert.vy;
      gameStore.physics.surface = surface;
      gameStore.physics.elevationM = b.vert.y;

      const emitKey = `${Math.round(speed * 20)}|${Math.round(b.vert.y * 50)}|${surface}|${characterMind.zone}|${characterMind.climateCue}|${characterMind.nearestObjectLabel}|${Math.round(characterMind.nearestObjectDistM * 10)}|${characterMind.sense}|${characterMind.intelligence}|${characterMind.wisdom}|${characterMind.harmony}|${Math.round(gameStore.stats.energy)}|${Math.round(gameStore.stats.hunger)}|${Math.round(gameStore.stats.focus)}|${gameStore.browser.activeSiteId}|${gameStore.browser.pagesRead}|${characterMind.currentThought}`;
      if (emitKey !== b.lastEmitKey) {
        b.lastEmitKey = emitKey;
        gameStore.emit();
      }
    }
  });

  // Read palette strictly on outfitIndex change
  void outfitIndex;
  const palette = gameStore.getOutfitPalette();

  return (
    <CharacterRig
      refs={rigRefs}
      allowShadows={allowShadows}
      palette={palette}
      initialPos={initialSpawn.current}
    />
  );
};
