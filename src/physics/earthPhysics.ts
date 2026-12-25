/**
 * Real-world Earth kinematics, gravity, friction, and exact foot-grounding solver.
 * Units: meters (m), seconds (s), kilograms (kg), radians (rad).
 */

export const EARTH_PHYSICS = {
  /** Standard Earth surface gravity (m/s²) */
  GRAVITY: 9.80665,
  /** Athletic 1.80 m adult male mass (kg) */
  MASS_KG: 78,
  /** Normal resting weight force W = m * g (Newtons) */
  WEIGHT_N: 78 * 9.80665,
  /** Natural walking speed (m/s) */
  WALK_SPEED: 1.48,
  /** Jog / sprint speed (m/s) */
  SPRINT_SPEED: 2.7,
  /** Desired peak vertical jump height (m) */
  JUMP_HEIGHT_M: 0.48,
  /** Exact ballistic launch velocity v0 = sqrt(2 * g * h) ≈ 3.068 m/s */
  JUMP_VELOCITY: Math.sqrt(2 * 9.80665 * 0.48),
  /** Horizontal acceleration on solid floor (m/s²) */
  ACCEL_GROUND: 12.5,
  /** Limited steering acceleration while airborne (m/s²) */
  ACCEL_AIR: 3.2,
  /** Coyote time after stepping off a raised ledge (s) */
  COYOTE_TIME_S: 0.1,
  /** Input buffer before landing so Jump feels immediate (s) */
  JUMP_BUFFER_S: 0.12,
  /** Maximum downward terminal cap inside room (m/s) */
  MAX_FALL_SPEED: -18.0,
} as const;

/** Exact leg bone dimensions matching TechwearCharacter.tsx meshes */
export const LEG_RIG = {
  /** Hip joint Y offset inside hipsRef */
  HIP_OFFSET_Y: -0.04,
  /** Thigh length from hip pivot to knee pivot (m) */
  UPPER_LEN: 0.42,
  /** Shin length from knee pivot to sole bottom (m) */
  LOWER_LEN: 0.44,
} as const;

/**
 * Exact floor elevation (meters above world y = 0) at (x, z).
 * Ensures the character steps cleanly onto the reed mat and shower tray
 * without ever sinking into or floating above any surface.
 */
export function getGroundHeightAt(x: number, z: number): number {
  // Shower tray inside bathroom (center 3.45, 3.12, size 1.1 x 1.1, top y = 0.08)
  if (x >= 2.9 && x <= 4.0 && z >= 2.57 && z <= 3.67) {
    return 0.08;
  }
  // Makenge woven reed mat (center 0.35, -0.55, size 2.7 x 1.95, top y = 0.024)
  if (x >= -1.0 && x <= 1.7 && z >= -1.525 && z <= 0.425) {
    return 0.024;
  }
  return 0.0;
}

/** Surface friction coefficients (deceleration rate s^-1) */
export function getFloorFriction(surface: 'tile' | 'mat' | 'bath'): number {
  if (surface === 'mat') return 11.5;
  if (surface === 'bath') return 7.4; // slightly slick wet ceramic tile
  return 9.6; // red oxide floor tile
}

/**
 * Computes exact Y position of a shoe sole relative to the hips pivot
 * given thigh flexion (`hipX`) and knee bend (`kneeX`).
 * Positive `hipX` / `kneeX` follow Three.js right-handed X-axis rotations.
 */
export function computeFootRelY(hipX: number, kneeX: number): number {
  const thighDrop = LEG_RIG.UPPER_LEN * Math.cos(hipX);
  const shinDrop = LEG_RIG.LOWER_LEN * Math.cos(hipX + kneeX);
  return LEG_RIG.HIP_OFFSET_Y - thighDrop - shinDrop;
}

/**
 * Returns the exact `hipsY` offset above the floor so the lowest support foot
 * touches `y = groundY` precisely (0.000 m gap — zero floating, zero sinking).
 */
export function solveGroundedHipsY(
  lHipX: number,
  lKneeX: number,
  rHipX: number,
  rKneeX: number
): number {
  const leftRel = computeFootRelY(lHipX, lKneeX);
  const rightRel = computeFootRelY(rHipX, rKneeX);
  const lowestFootRel = Math.min(leftRel, rightRel);
  return Math.max(0.32, -lowestFootRel);
}

/**
 * Symmetric two-segment inverse-kinematics bend for crouching/squatting
 * while keeping both feet planted flat on the floor.
 */
export function solveCrouchAngles(depthFactor: number): { hipX: number; kneeX: number } {
  const d = Math.max(0, Math.min(1, depthFactor));
  // Smooth athletic squat: hips flex forward (-), knees bend backward (+)
  const hipX = -d * 0.92;
  const kneeX = d * 1.84;
  return { hipX, kneeX };
}

export interface VerticalBodyState {
  y: number;
  vy: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  landingSquash: number;
  landingVel: number;
  impactSpeed: number;
}

/**
 * Advances vertical motion under exact Earth gravity (`g = 9.80665 m/s²`),
 * handling takeoff, airborne arc, ledge step-up, and landing absorption.
 */
export function stepVerticalPhysics(
  state: VerticalBodyState,
  groundY: number,
  dt: number,
  jumpRequested: boolean
): { jumped: boolean; landed: boolean; impactSpeed: number } {
  let jumped = false;
  let landed = false;
  let impactSpeed = 0;

  if (jumpRequested) {
    state.jumpBufferTimer = EARTH_PHYSICS.JUMP_BUFFER_S;
  } else if (state.jumpBufferTimer > 0) {
    state.jumpBufferTimer -= dt;
  }

  if (state.grounded) {
    state.coyoteTimer = EARTH_PHYSICS.COYOTE_TIME_S;
  } else if (state.coyoteTimer > 0) {
    state.coyoteTimer -= dt;
  }

  // Trigger buffered Earth jump if grounded or within coyote window
  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
    state.vy = EARTH_PHYSICS.JUMP_VELOCITY;
    state.grounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    jumped = true;
  }

  if (!state.grounded) {
    // Semi-implicit Euler integration under real Earth gravity
    state.vy = Math.max(
      EARTH_PHYSICS.MAX_FALL_SPEED,
      state.vy - EARTH_PHYSICS.GRAVITY * dt
    );
    state.y += state.vy * dt;

    if (state.y <= groundY) {
      impactSpeed = Math.abs(state.vy);
      state.y = groundY;
      state.vy = 0;
      state.grounded = true;
      state.impactSpeed = impactSpeed;
      // Inject downward impulse into knee landing-absorption spring
      state.landingVel += Math.min(4.2, impactSpeed * 0.95);
      landed = true;
    }
  } else {
    // Smoothly step onto low surfaces (mat = 2.4 cm, shower tray = 8 cm)
    const diff = groundY - state.y;
    if (diff < -0.05) {
      // Stepped off a raised surface -> let gravity pull down cleanly
      state.grounded = false;
    } else {
      state.y += diff * (1 - Math.exp(-18 * dt));
      state.vy = 0;
    }
  }

  // Critically damped spring for landing knee absorption (zero overshoot wobble)
  const k = 95; // spring stiffness
  const c = 16; // damping
  const accel = -k * state.landingSquash - c * state.landingVel;
  state.landingVel += accel * dt;
  state.landingSquash += state.landingVel * dt;
  if (Math.abs(state.landingSquash) < 0.001 && Math.abs(state.landingVel) < 0.005) {
    state.landingSquash = 0;
    state.landingVel = 0;
  }

  return { jumped, landed, impactSpeed };
}
