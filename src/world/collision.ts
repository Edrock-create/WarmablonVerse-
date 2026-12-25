import {
  CHARACTER_RADIUS,
  DOOR_OPENING,
  OUTDOOR_BOUNDS,
  OUTDOOR_COLLIDERS,
  ROOM_BOUNDS,
  ROOM_COLLIDERS,
  SIGHT_BLOCKING_IDS,
  STATION_LIST,
  type AABB,
  type InteractionStation,
} from './roomLayout';

export interface Vec2Out {
  x: number;
  z: number;
}

export interface CollisionResult {
  hit: boolean;
  hitWall: boolean;
  hitId: string | null;
  hitLabel: string | null;
}

/** Helper resolving a circle against a single AABB in-place. */
function pushCircleOutOfAABB(pos: Vec2Out, box: AABB, radius: number): boolean {
  const closestX = pos.x < box.minX ? box.minX : pos.x > box.maxX ? box.maxX : pos.x;
  const closestZ = pos.z < box.minZ ? box.minZ : pos.z > box.maxZ ? box.maxZ : pos.z;
  const dx = pos.x - closestX;
  const dz = pos.z - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return false;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    pos.x += (dx / dist) * overlap;
    pos.z += (dz / dist) * overlap;
  } else {
    const penLeft = Math.abs(pos.x - box.minX);
    const penRight = Math.abs(box.maxX - pos.x);
    const penTop = Math.abs(pos.z - box.minZ);
    const penBottom = Math.abs(box.maxZ - pos.z);
    const minPen = Math.min(penLeft, penRight, penTop, penBottom);
    if (minPen === penLeft) pos.x = box.minX - radius;
    else if (minPen === penRight) pos.x = box.maxX + radius;
    else if (minPen === penTop) pos.z = box.minZ - radius;
    else pos.z = box.maxZ + radius;
  }
  return true;
}

/**
 * Resolves a circle of given radius against room bounds, doorway state, and outdoor world colliders.
 * When `doorOpen` is true and aligned with the West doorway (`DOOR_OPENING`), the player can walk
 * seamlessly outside onto the porch, street, and Corner Shop — and back inside!
 */
export function resolveRoomCollision(
  pos: Vec2Out,
  radius: number = CHARACTER_RADIUS,
  doorOpen = false
): CollisionResult {
  let hit = false;
  let hitWall = false;
  let hitId: string | null = null;

  const isOutdoor = pos.x < ROOM_BOUNDS.minX - 0.12;
  const inDoorZ = pos.z >= DOOR_OPENING.minZ + radius * 0.55 && pos.z <= DOOR_OPENING.maxZ - radius * 0.55;

  // === OUTDOOR COLLISION SPACE (Porch, Yard, Street, Sidewalks, Corner Shop) ===
  if (isOutdoor) {
    for (let pass = 0; pass < 4; pass++) {
      if (pos.x < OUTDOOR_BOUNDS.minX + radius) { pos.x = OUTDOOR_BOUNDS.minX + radius; hit = true; hitWall = true; hitId = 'wall'; }
      if (pos.x > OUTDOOR_BOUNDS.maxX - radius) { pos.x = OUTDOOR_BOUNDS.maxX - radius; hit = true; hitWall = true; hitId = 'wall'; }
      if (pos.z < OUTDOOR_BOUNDS.minZ + radius) { pos.z = OUTDOOR_BOUNDS.minZ + radius; hit = true; hitWall = true; hitId = 'wall'; }
      if (pos.z > OUTDOOR_BOUNDS.maxZ - radius) { pos.z = OUTDOOR_BOUNDS.maxZ - radius; hit = true; hitWall = true; hitId = 'wall'; }

      for (let i = 0; i < OUTDOOR_COLLIDERS.length; i++) {
        const box = OUTDOOR_COLLIDERS[i];
        if (pushCircleOutOfAABB(pos, box, radius)) {
          hit = true;
          hitWall = true;
          if (!hitId) hitId = box.id;
        }
      }

      // Solid closed front door blocks re-entry from outside
      if (!doorOpen || !inDoorZ) {
        const closedDoorBox: AABB = {
          id: 'front_door',
          minX: -4.52,
          maxX: -4.12,
          minZ: -1.24,
          maxZ: -0.32,
        };
        if (pushCircleOutOfAABB(pos, closedDoorBox, radius)) {
          hit = true;
          hitWall = true;
          if (!hitId) hitId = 'front_door';
        }
      }
    }

    return {
      hit,
      hitWall,
      hitId,
      hitLabel: hitId ? (OBSTACLE_LABELS[hitId] ?? 'Wall') : null,
    };
  }

  // === INDOOR COLLISION SPACE (Studio Apartment + Open Front Doorway Passage) ===
  const allowExitWest = doorOpen && inDoorZ;

  for (let pass = 0; pass < 5; pass++) {
    if (!allowExitWest && pos.x < ROOM_BOUNDS.minX + radius) {
      pos.x = ROOM_BOUNDS.minX + radius;
      hit = true;
      hitWall = true;
      hitId = 'wall';
    }
    if (pos.x > ROOM_BOUNDS.maxX - radius) {
      pos.x = ROOM_BOUNDS.maxX - radius;
      hit = true;
      hitWall = true;
      hitId = 'wall';
    }
    if (pos.z < ROOM_BOUNDS.minZ + radius) {
      pos.z = ROOM_BOUNDS.minZ + radius;
      hit = true;
      hitWall = true;
      hitId = 'wall';
    }
    if (pos.z > ROOM_BOUNDS.maxZ - radius) {
      pos.z = ROOM_BOUNDS.maxZ - radius;
      hit = true;
      hitWall = true;
      hitId = 'wall';
    }

    for (let i = 0; i < ROOM_COLLIDERS.length; i++) {
      const box = ROOM_COLLIDERS[i];
      if (pushCircleOutOfAABB(pos, box, radius)) {
        hit = true;
        if (!hitId) hitId = box.id;
        if (box.id === 'bath_wall_n' || box.id === 'bath_wall_w' || box.id === 'shower_glass') {
          hitWall = true;
        }
      }
    }
  }

  // Final hard outer-wall clamp (keeping doorway open if doorOpen && aligned)
  if (!allowExitWest && pos.x < ROOM_BOUNDS.minX + radius) { pos.x = ROOM_BOUNDS.minX + radius; hit = true; hitWall = true; }
  if (pos.x > ROOM_BOUNDS.maxX - radius) { pos.x = ROOM_BOUNDS.maxX - radius; hit = true; hitWall = true; }
  if (pos.z < ROOM_BOUNDS.minZ + radius) { pos.z = ROOM_BOUNDS.minZ + radius; hit = true; hitWall = true; }
  if (pos.z > ROOM_BOUNDS.maxZ - radius) { pos.z = ROOM_BOUNDS.maxZ - radius; hit = true; hitWall = true; }

  return {
    hit,
    hitWall,
    hitId,
    hitLabel: hitId === 'wall' ? 'Wall' : hitId ? (OBSTACLE_LABELS[hitId] ?? 'Object') : null,
  };
}

/** Slab test for 2D line segment vs AABB (with optional margin inflation). */
function segmentIntersectsAABB(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  box: AABB,
  margin: number
): boolean {
  const minX = box.minX - margin;
  const maxX = box.maxX + margin;
  const minZ = box.minZ - margin;
  const maxZ = box.maxZ + margin;

  const dx = x2 - x1;
  const dz = z2 - z1;
  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (x1 < minX || x1 > maxX) return false;
  } else {
    const invD = 1 / dx;
    let t1 = (minX - x1) * invD;
    let t2 = (maxX - x1) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-8) {
    if (z1 < minZ || z1 > maxZ) return false;
  } else {
    const invD = 1 / dz;
    let t1 = (minZ - z1) * invD;
    let t2 = (maxZ - z1) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return true;
}

/** True if opaque walls/tall furniture do not block the line of sight between two points. */
export function hasLineOfSight(x1: number, z1: number, x2: number, z2: number): boolean {
  for (let i = 0; i < ROOM_COLLIDERS.length; i++) {
    const box = ROOM_COLLIDERS[i];
    if (!SIGHT_BLOCKING_IDS.has(box.id)) continue;
    if (segmentIntersectsAABB(x1, z1, x2, z2, box, 0)) {
      return false;
    }
  }
  return true;
}

/** True if a straight-line walk clears every furniture collider with body radius margin. */
function hasClearWalkLine(x1: number, z1: number, x2: number, z2: number, margin: number): boolean {
  for (let i = 0; i < ROOM_COLLIDERS.length; i++) {
    if (segmentIntersectsAABB(x1, z1, x2, z2, ROOM_COLLIDERS[i], margin)) {
      return false;
    }
  }
  return true;
}

// --- Lightweight cached 2D A* navigation grid built directly from ROOM_COLLIDERS ---
const CELL = 0.16;
const NAV_MARGIN = CHARACTER_RADIUS - 0.03; // slight 3cm tolerance so narrow doorways stay open
const COLS = Math.ceil((ROOM_BOUNDS.maxX - ROOM_BOUNDS.minX) / CELL);
const ROWS = Math.ceil((ROOM_BOUNDS.maxZ - ROOM_BOUNDS.minZ) / CELL);
const gridBlocked = new Uint8Array(COLS * ROWS);
let gridReady = false;

function isPointBlocked(x: number, z: number, margin: number): boolean {
  if (
    x < ROOM_BOUNDS.minX + margin ||
    x > ROOM_BOUNDS.maxX - margin ||
    z < ROOM_BOUNDS.minZ + margin ||
    z > ROOM_BOUNDS.maxZ - margin
  ) {
    return true;
  }
  for (let i = 0; i < ROOM_COLLIDERS.length; i++) {
    const b = ROOM_COLLIDERS[i];
    if (x >= b.minX - margin && x <= b.maxX + margin && z >= b.minZ - margin && z <= b.maxZ + margin) {
      return true;
    }
  }
  return false;
}

function ensureNavGrid(): void {
  if (gridReady) return;
  for (let r = 0; r < ROWS; r++) {
    const z = ROOM_BOUNDS.minZ + (r + 0.5) * CELL;
    for (let c = 0; c < COLS; c++) {
      const x = ROOM_BOUNDS.minX + (c + 0.5) * CELL;
      gridBlocked[r * COLS + c] = isPointBlocked(x, z, NAV_MARGIN) ? 1 : 0;
    }
  }
  gridReady = true;
}

function worldToCell(x: number, z: number): { c: number; r: number } {
  const c = Math.max(0, Math.min(COLS - 1, Math.floor((x - ROOM_BOUNDS.minX) / CELL)));
  const r = Math.max(0, Math.min(ROWS - 1, Math.floor((z - ROOM_BOUNDS.minZ) / CELL)));
  return { c, r };
}

function cellToWorld(c: number, r: number): { x: number; z: number } {
  return {
    x: ROOM_BOUNDS.minX + (c + 0.5) * CELL,
    z: ROOM_BOUNDS.minZ + (r + 0.5) * CELL,
  };
}

function findNearestOpenCell(c0: number, r0: number): { c: number; r: number } {
  if (!gridBlocked[r0 * COLS + c0]) return { c: c0, r: r0 };
  for (let rad = 1; rad <= 6; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        const c = c0 + dc;
        const r = r0 + dr;
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
        if (!gridBlocked[r * COLS + c]) return { c, r };
      }
    }
  }
  return { c: c0, r: r0 };
}

const DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
] as const;

/**
 * Collision-exact A* pathfinder with string-pulling smoothing.
 * Routes cleanly around all furniture, the bathroom doorway, and the shower glass.
 */
export function buildPathWaypoints(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number
): Array<{ x: number; z: number }> {
  if (hasClearWalkLine(startX, startZ, goalX, goalZ, NAV_MARGIN)) {
    return [{ x: goalX, z: goalZ }];
  }

  ensureNavGrid();
  const s = findNearestOpenCell(worldToCell(startX, startZ).c, worldToCell(startX, startZ).r);
  const g = findNearestOpenCell(worldToCell(goalX, goalZ).c, worldToCell(goalX, goalZ).r);
  const startIdx = s.r * COLS + s.c;
  const goalIdx = g.r * COLS + g.c;

  if (startIdx === goalIdx) {
    return [{ x: goalX, z: goalZ }];
  }

  const total = COLS * ROWS;
  const gScore = new Float32Array(total);
  gScore.fill(1e9);
  const fScore = new Float32Array(total);
  fScore.fill(1e9);
  const cameFrom = new Int32Array(total);
  cameFrom.fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);
  const open: number[] = [startIdx];

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(g.c - s.c, g.r - s.r);
  inOpen[startIdx] = 1;

  let found = false;
  let guard = 0;

  while (open.length > 0 && guard < 4500) {
    guard += 1;
    let bestPos = 0;
    let bestIdx = open[0];
    let bestF = fScore[bestIdx];
    for (let i = 1; i < open.length; i++) {
      const idx = open[i];
      if (fScore[idx] < bestF) {
        bestF = fScore[idx];
        bestIdx = idx;
        bestPos = i;
      }
    }

    if (bestIdx === goalIdx) {
      found = true;
      break;
    }

    open.splice(bestPos, 1);
    inOpen[bestIdx] = 0;
    closed[bestIdx] = 1;

    const cc = bestIdx % COLS;
    const cr = (bestIdx - cc) / COLS;

    for (let d = 0; d < DIRS.length; d++) {
      const dc = DIRS[d][0];
      const dr = DIRS[d][1];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nIdx = nr * COLS + nc;
      if (closed[nIdx] || gridBlocked[nIdx]) continue;
      // Prevent corner cutting diagonally through a wall/table corner
      if (dc !== 0 && dr !== 0) {
        if (gridBlocked[cr * COLS + nc] || gridBlocked[nr * COLS + cc]) continue;
      }

      const tentative = gScore[bestIdx] + DIRS[d][2];
      if (tentative < gScore[nIdx]) {
        cameFrom[nIdx] = bestIdx;
        gScore[nIdx] = tentative;
        fScore[nIdx] = tentative + Math.hypot(g.c - nc, g.r - nr);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  if (!found) {
    return [];
  }

  // Reconstruct raw grid path
  const raw: Array<{ x: number; z: number }> = [];
  let cur = goalIdx;
  while (cur !== -1 && cur !== startIdx) {
    const cc = cur % COLS;
    const cr = (cur - cc) / COLS;
    raw.push(cellToWorld(cc, cr));
    cur = cameFrom[cur];
  }
  raw.reverse();
  raw.push({ x: goalX, z: goalZ });

  // String-pull smoothing: keep farthest directly visible waypoint
  const smooth: Array<{ x: number; z: number }> = [];
  let anchorX = startX;
  let anchorZ = startZ;
  let i = 0;
  while (i < raw.length) {
    let farthest = i;
    for (let j = raw.length - 1; j > i; j--) {
      if (hasClearWalkLine(anchorX, anchorZ, raw[j].x, raw[j].z, NAV_MARGIN)) {
        farthest = j;
        break;
      }
    }
    smooth.push(raw[farthest]);
    anchorX = raw[farthest].x;
    anchorZ = raw[farthest].z;
    i = farthest + 1;
  }

  return smooth;
}

export function findNearbyStation(x: number, z: number): InteractionStation | null {
  let best: InteractionStation | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < STATION_LIST.length; i++) {
    const st = STATION_LIST[i];
    if (st.id === 'CENTER') continue;
    const dx = x - st.standX;
    const dz = z - st.standZ;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d <= st.radius && d < bestDist) {
      best = st;
      bestDist = d;
    }
  }
  return best;
}

export function angleDiff(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const OBSTACLE_LABELS: Record<string, string> = {
  bed: 'Bed',
  nightstand: 'Nightstand',
  desk: 'Desk',
  server: 'Server Rack',
  kitchen_counter: 'Counter',
  fridge: 'Fridge',
  dining_table: 'Dining Table',
  chair_n: 'Chair',
  chair_s: 'Chair',
  palm: 'Potted Palm',
  wardrobe: 'Wardrobe',
  shoe_rack: 'Shoe Rack',
  laundry: 'Laundry Basket',
  bath_wall_n: 'Bath Wall',
  bath_wall_w: 'Bath Wall',
  toilet: 'Toilet',
  shower_glass: 'Shower Glass',
  front_door: 'Closed Front Door',
  corner_shop: 'Lusaka Mart Shop',
  compound_n: 'Garden Wall',
  compound_e: 'Garden Wall',
  compound_w_n: 'Garden Wall',
  compound_w_s: 'Garden Wall',
  compound_s: 'Garden Curb',
};

/** Returns closest furniture or partition collider distance (in meters from body edge). */
export function findNearestObstacle(x: number, z: number): { id: string; label: string; distM: number } | null {
  let bestId = '';
  let bestDist = Infinity;

  for (let i = 0; i < ROOM_COLLIDERS.length; i++) {
    const b = ROOM_COLLIDERS[i];
    const cx = x < b.minX ? b.minX : x > b.maxX ? b.maxX : x;
    const cz = z < b.minZ ? b.minZ : z > b.maxZ ? b.maxZ : z;
    const d = Math.hypot(x - cx, z - cz);
    if (d < bestDist) {
      bestDist = d;
      bestId = b.id;
    }
  }

  // Also check outer walls
  const dWalls = Math.min(
    x - ROOM_BOUNDS.minX,
    ROOM_BOUNDS.maxX - x,
    z - ROOM_BOUNDS.minZ,
    ROOM_BOUNDS.maxZ - z
  );
  if (dWalls < bestDist) {
    return { id: 'wall', label: 'Wall', distM: Math.max(0, dWalls - CHARACTER_RADIUS) };
  }

  if (!bestId) return null;
  return {
    id: bestId,
    label: OBSTACLE_LABELS[bestId] ?? 'Object',
    distM: Math.max(0, bestDist - CHARACTER_RADIUS),
  };
}

/**
 * Ray-vs-AABB hit distance (meters) against outer room walls and opaque SIGHT_BLOCKING_IDS.
 * Used by the toggleable 3D vision cone so sight stops naturally at walls and tall furniture.
 */
export function raycastSightDistance(
  originX: number,
  originZ: number,
  dirX: number,
  dirZ: number,
  maxDist: number
): number {
  let bestT = maxDist;

  // Room outer walls
  if (dirX < -1e-6) bestT = Math.min(bestT, (ROOM_BOUNDS.minX - originX) / dirX);
  else if (dirX > 1e-6) bestT = Math.min(bestT, (ROOM_BOUNDS.maxX - originX) / dirX);
  if (dirZ < -1e-6) bestT = Math.min(bestT, (ROOM_BOUNDS.minZ - originZ) / dirZ);
  else if (dirZ > 1e-6) bestT = Math.min(bestT, (ROOM_BOUNDS.maxZ - originZ) / dirZ);

  for (let i = 0; i < ROOM_COLLIDERS.length; i++) {
    const b = ROOM_COLLIDERS[i];
    if (!SIGHT_BLOCKING_IDS.has(b.id)) continue;

    let tmin = 0;
    let tmax = bestT;

    if (Math.abs(dirX) < 1e-7) {
      if (originX < b.minX || originX > b.maxX) continue;
    } else {
      const inv = 1 / dirX;
      let t1 = (b.minX - originX) * inv;
      let t2 = (b.maxX - originX) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (Math.abs(dirZ) < 1e-7) {
      if (originZ < b.minZ || originZ > b.maxZ) continue;
    } else {
      const inv = 1 / dirZ;
      let t1 = (b.minZ - originZ) * inv;
      let t2 = (b.maxZ - originZ) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (tmin >= 0 && tmin < bestT) {
      bestT = tmin;
    }
  }

  return Math.max(0.15, bestT);
}

