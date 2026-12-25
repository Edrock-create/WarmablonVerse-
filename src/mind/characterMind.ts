import { getSurfaceAt, ROOM_COORDS, ROOM_SIZE, STATIONS, STATION_LIST, type StationId } from '../world/roomLayout';
import type { CharacterAction, CharacterStats, RoomPropsState } from '../store/gameStore';
import { angleDiff, findNearestObstacle, hasLineOfSight } from '../world/collision';
import { INTEREST_LIST, INTERESTS, type InterestId } from './interests';

export type RoomZone =
  | 'Bedroom'
  | 'Workspace'
  | 'Kitchen'
  | 'Dining'
  | 'Living Mat'
  | 'Bathroom'
  | 'Walkway';

export interface StationMemory {
  id: StationId;
  visits: number;
  lastVisitedSec: number;
  lastSeenSec: number;
  familiarity: number; // 0..100
}

export interface ThoughtEntry {
  id: number;
  timeLabel: string;
  pillar: 'SENSE' | 'INTELLIGENCE' | 'WISDOM';
  text: string;
}

export interface MindState {
  sense: number; // 0..100 perception & room clarity
  intelligence: number; // 0..100 reasoning, memory & problem solving
  wisdom: number; // 0..100 balance, foresight & calm judgment
  zone: RoomZone;
  lightLevel: 'Bright Daylight' | 'Warm Lamp' | 'Dim' | 'Lit';
  hearingCue: string;
  seenStations: StationId[];
  focusTarget: StationId | null;
  focusTargetPos: { x: number; z: number } | null;
  currentThought: string;
  wisestChoice: StationId;
  wisestReason: string;
  harmony: number; // 0..100 need balance
  mood: 'Alert' | 'Focused' | 'Calm' | 'Tired' | 'Hungry' | 'Inspired';
  journal: ThoughtEntry[];
  topMemories: Array<{ id: StationId; visits: number; familiarity: number }>;
  // Physical environment awareness
  climateCue: string;
  overheadCue: string;
  nearestObjectLabel: string;
  nearestObjectDistM: number;
  floorFeel: string;
  visibilityPct: number;
  inTightSpace: boolean;
  nearWindowDaylight: boolean;
  environmentHint: string | null;
  interests: Array<{ id: InterestId; affinity: number; favorite: boolean }>;
  topInterest: InterestId;
}

export interface DecisionResult {
  station: StationId;
  score: number;
  reason: string;
  pillar: 'SENSE' | 'INTELLIGENCE' | 'WISDOM';
}

const FOV_HALF_RAD = (62 * Math.PI) / 180; // ~124° attentive horizontal field of view
const SIGHT_RANGE_M = 5.4;

const WISE_REFLECTIONS: Record<CharacterAction, string[]> = {
  IDLE: [
    'Even if this room is a game simulation, standing still and breathing feels strangely peaceful.',
    'Nine point eight meters per second squared. Yep, gravity still works in here.',
    'I can hear the fan humming above the ceiling board. Not a bad realm to live in.',
  ],
  WALKING: [
    'One foot in front of the other. Simulated or not, rushing just makes me miss the room.',
    'Floor feels solid under my sneakers. Solid physics today.',
  ],
  JUMPING: [
    'Yep, Earth gravity check passed. Back on the floor!',
    'Feels good to test my legs inside the simulation.',
  ],
  CROUCHING: [
    'Dropping low—checking the floor seam up close. Clean work.',
  ],
  SITTING: [
    'Wild to sit here coding inside a room that is itself made of code.',
    'Deep focus feels real even when the world around you is rendered.',
  ],
  BROWSING: [
    'Funny browsing articles about architecture while living inside a rendered studio.',
    'Curiosity keeps a mind alive, even in a simulated room.',
    'Learning things I genuinely enjoy makes the time fly.',
  ],
  SLEEPING: [
    'Resting before burnout hits. Even simulated humans need recovery.',
    'Eyes closed, fan spinning—quiet night inside the realm.',
  ],
  PUSHUPS: [
    'Hands planted firmly on the mat. No sinking under the floor today.',
    'Discipline in small reps feels good, polygons or flesh.',
  ],
  COOKING: [
    'Sim or real life, hunger still drains energy. Time to cook something warm.',
    'Good inputs make for better focus.',
  ],
  EATING: [
    'Eating calmly at the table. Real habits keep me grounded here.',
    'Feels like a solid meal—conceptually delicious.',
  ],
  WASHING: [
    'Cool tap water clears the mind right away.',
  ],
  OPENING_FRIDGE: [
    'Checking the fridge for a quick snack. Some human instincts never change.',
  ],
  SHOWERING: [
    'Washing off the pixels. Warm water resets everything.',
  ],
  CHANGING_OUTFIT: [
    'A fresh layer from the wardrobe shifts the whole mood.',
  ],
  STRETCHING: [
    'Loosening up the joints—gotta keep this body moving naturally.',
    'Small resets keep me balanced inside the sim.',
  ],
  PULSING: [
    'Awareness spreads outward when I stay centered.',
  ],
  RIDING_BIKE: [
    'Cruising down the avenue on two wheels. Fresh air hits different even in a simulation.',
    'Sharing the road with the neighbors—pedal rhythm clears the mind.',
    'Simulated wind, real calm. Nice riding through the neighborhood.',
  ],
};

export const WALL_BUMP_LINES: string[] = [
  'Oof—solid wall collider. I am physical in this realm, not a ghost.',
  'Okay, note to self: the walls here are definitely solid.',
  'Whoa, ran straight into the wall. Felt that bump in my shoulder.',
  'Can’t walk through that. The physics in this simulation keep me honest.',
];

export const OBSTACLE_BUMP_LINES = (label: string): string =>
  `Careful—bumped the ${label.toLowerCase()}. Good thing it’s solid in here.`;

export const STATION_VOICE_LINES: Record<string, string[]> = {
  DESK: [
    'Heading over to the desk. Funny working on a computer inside a simulation.',
    'Let me check my interests online and get some clear thinking done.',
  ],
  BED: [
    'Time to lie down and recharge. Even in a game sim, rest matters.',
  ],
  STOVE: [
    'Time to cook something warm. Can’t run on empty energy.',
  ],
  FRIDGE: [
    'Grabbing a quick bite from the fridge.',
  ],
  DINING: [
    'Sitting at the table to eat like a proper human.',
  ],
  SINK: [
    'Washing my hands at the sink. Refreshing.',
  ],
  SHOWER: [
    'Stepping into the shower to reset and wash off the pixels.',
  ],
  PUSHUPS: [
    'Dropping for a push-up set. Hands solidly on the mat.',
  ],
  WARDROBE: [
    'Let’s switch up the jacket from the wardrobe.',
  ],
  DOOR: [
    'Let me check the front door and get some fresh air.',
  ],
  SWITCH: [
    'Flipping the room lights. Easier to see everything cleanly.',
  ],
  LAMP: [
    'Adjusting the bedside lamp for the right vibe.',
  ],
  CENTER: [
    'Standing on the woven mat, stretching out and feeling grounded.',
  ],
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function formatClockLabel(elapsedSec: number): string {
  const total = Math.max(0, Math.floor(elapsedSec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getRoomZone(x: number, z: number): RoomZone {
  if (x >= 2.02 && z >= 1.5) return 'Bathroom';
  if (x <= -1.6 && z <= -1.2) return 'Bedroom';
  if (x >= 1.5 && z <= -0.9) return 'Workspace';
  if (x <= -2.9 && z >= 0.4) return 'Kitchen';
  if (x >= -2.55 && x <= -0.8 && z >= 1.0 && z <= 3.1) return 'Dining';
  if (x >= -1.0 && x <= 1.7 && z >= -1.52 && z <= 0.42) return 'Living Mat';
  return 'Walkway';
}

function describeLight(props: RoomPropsState): MindState['lightLevel'] {
  if (props.isDay) return 'Bright Daylight';
  if (props.ceilingLightOn) return 'Lit';
  if (props.lampOn) return 'Warm Lamp';
  return 'Dim';
}

function describeHearing(action: CharacterAction, props: RoomPropsState, x: number, z: number): string {
  if (action === 'SHOWERING' || props.showerActive) return 'Running water in bath';
  if (action === 'WASHING' || props.sinkActive) return 'Kitchen sink tap running';
  if (action === 'COOKING' || props.stoveActive) return 'Stove sizzling nearby';
  if (action === 'EATING') return 'Quiet meal at the table';
  if (action === 'SITTING') return 'Soft keyboard clicks';
  if (action === 'BROWSING') return 'Gentle scrolling & key taps';
  if (action === 'SLEEPING') return 'Quiet breathing & room hum';
  if (props.doorOpen && Math.hypot(x - -4.0, z - -0.78) < 2.6) return 'Fresh breeze from open door';
  const distServer = Math.hypot(x - ROOM_COORDS.serverCenter[0], z - ROOM_COORDS.serverCenter[2]);
  if (distServer < 2.3) return 'Server rack cooling hum';
  if (props.fanOn) return 'Gentle ceiling fan airflow';
  return 'Calm room silence';
}

function computeHarmony(stats: CharacterStats): number {
  const vals = [stats.energy, stats.hunger, stats.fitness, stats.focus];
  const avg = (vals[0] + vals[1] + vals[2] + vals[3]) / 4;
  const spread = Math.max(...vals) - Math.min(...vals);
  return clamp(Math.round(avg * 0.72 + (100 - spread) * 0.28), 0, 100);
}

/**
 * Cognitive engine providing embodied Sense (perception), Intelligence (memory & utility AI),
 * and Wisdom (balance, foresight, and reflective pacing) for the 3D character.
 */
export class CharacterMind {
  public sense = 54;
  public intelligence = 48;
  public wisdom = 50;
  public zone: RoomZone = 'Living Mat';
  public lightLevel: MindState['lightLevel'] = 'Bright Daylight';
  public hearingCue = 'Gentle ceiling fan airflow';
  public seenStations: StationId[] = [];
  public focusTarget: StationId | null = null;
  public focusTargetPos: { x: number; z: number } | null = null;
  public currentThought = 'Taking in the room—daylight is clear and calm.';
  public wisestChoice: StationId = 'DESK';
  public wisestReason = 'Energy is high—a good moment to build at the desk.';
  public harmony = 66;
  public mood: MindState['mood'] = 'Alert';
  public climateCue = 'Comfortable room';
  public overheadCue = 'Ceiling board · 2.85 m';
  public nearestObjectLabel = 'Open walkway';
  public nearestObjectDistM = 1.0;
  public floorFeel = 'Reed mat (2.4 cm)';
  public visibilityPct = 100;
  public inTightSpace = false;
  public nearWindowDaylight = false;
  public environmentHint: string | null = null;

  public memory: Record<StationId, StationMemory>;
  public interestState: Record<InterestId, { affinity: number; favorite: boolean }>;
  public journal: ThoughtEntry[] = [];

  private nextEntryId = 1;
  private lastReflectionSec = -20;
  private lastEnvNoteSec = -20;
  private lastEnvCue = '';
  private lastSeenRecord = new Set<StationId>();
  private currSeenSet = new Set<StationId>();
  private lastAction: CharacterAction = 'IDLE';

  constructor() {
    this.memory = {} as Record<StationId, StationMemory>;
    for (const st of STATION_LIST) {
      this.memory[st.id] = {
        id: st.id,
        visits: 0,
        lastVisitedSec: -60,
        lastSeenSec: -60,
        familiarity: st.id === 'CENTER' ? 35 : 15,
      };
    }
    this.interestState = this.createDefaultInterests();
    this.addThought('SENSE', 'Eyes open—scanning the studio layout and light.', 0);
  }

  private createDefaultInterests(): Record<InterestId, { affinity: number; favorite: boolean }> {
    return {
      coding: { affinity: 68, favorite: true },
      architecture: { affinity: 62, favorite: true },
      zambia: { affinity: 65, favorite: true },
      cooking: { affinity: 44, favorite: false },
      fitness: { affinity: 48, favorite: false },
      music: { affinity: 40, favorite: false },
    };
  }

  public boostInterest(id: InterestId, amount: number, elapsedSec?: number, note?: string): void {
    const entry = this.interestState[id];
    if (!entry) return;
    entry.affinity = clamp(entry.affinity + amount, 0, 100);
    if (note && typeof elapsedSec === 'number') {
      this.addThought('INTELLIGENCE', note, elapsedSec);
    }
  }

  public toggleFavoriteInterest(id: InterestId): boolean {
    const entry = this.interestState[id];
    if (!entry) return false;
    entry.favorite = !entry.favorite;
    if (entry.favorite) {
      entry.affinity = clamp(entry.affinity + 6, 0, 100);
    }
    return entry.favorite;
  }

  public pickInterestForBrowsing(currentId?: InterestId): InterestId {
    const pool = INTEREST_LIST.filter((item) => item.id !== currentId);
    const weighted = pool.map((item) => {
      const st = this.interestState[item.id];
      const weight = (st.favorite ? 2.4 : 1.0) * (0.4 + st.affinity / 100);
      return { id: item.id, weight };
    });
    const total = weighted.reduce((sum, w) => sum + w.weight, 0);
    let r = Math.random() * total;
    for (const w of weighted) {
      r -= w.weight;
      if (r <= 0) return w.id;
    }
    return INTEREST_LIST[0].id;
  }

  public getTopInterest(): InterestId {
    let best: InterestId = 'coding';
    let bestScore = -1;
    for (const item of INTEREST_LIST) {
      const st = this.interestState[item.id];
      const score = st.affinity + (st.favorite ? 18 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = item.id;
      }
    }
    return best;
  }

  public addThought(pillar: ThoughtEntry['pillar'], text: string, elapsedSec: number): void {
    // Avoid flooding identical consecutive messages
    if (this.journal.length > 0 && this.journal[0].text === text) return;
    this.currentThought = text;
    this.journal.unshift({
      id: this.nextEntryId++,
      timeLabel: formatClockLabel(elapsedSec),
      pillar,
      text,
    });
    if (this.journal.length > 8) {
      this.journal.length = 8;
    }
  }

  public recordVisit(station: StationId, elapsedSec: number, reason?: string): void {
    const mem = this.memory[station];
    mem.visits += 1;
    mem.lastVisitedSec = elapsedSec;
    mem.familiarity = Math.min(100, mem.familiarity + 14);
    this.intelligence = Math.min(100, this.intelligence + 1.4);
    if (reason) {
      this.addThought('INTELLIGENCE', reason, elapsedSec);
    } else {
      this.addThought('INTELLIGENCE', `Updated memory: ${STATIONS[station].label} visited (${mem.visits}×).`, elapsedSec);
    }
  }

  public grantInsight(pillar: ThoughtEntry['pillar'], amount: number, note: string, elapsedSec: number): void {
    if (pillar === 'SENSE') this.sense = clamp(this.sense + amount, 0, 100);
    if (pillar === 'INTELLIGENCE') this.intelligence = clamp(this.intelligence + amount, 0, 100);
    if (pillar === 'WISDOM') this.wisdom = clamp(this.wisdom + amount, 0, 100);
    this.addThought(pillar, note, elapsedSec);
  }

  /** Updates perception, memory familiarity, mood, harmony, and steady cognitive growth. */
  public tick(
    dt: number,
    elapsedSec: number,
    x: number,
    z: number,
    rotY: number,
    headYawOffset: number,
    action: CharacterAction,
    stats: CharacterStats,
    props: RoomPropsState
  ): void {
    this.zone = getRoomZone(x, z);
    this.lightLevel = describeLight(props);
    this.hearingCue = describeHearing(action, props, x, z);
    this.harmony = computeHarmony(stats);

    // 1. SENSE: Forward vision cone scanning real room stations
    const lookYaw = rotY + headYawOffset;
    const seen: StationId[] = [];
    let bestInterest = -1;
    let bestStation: StationId | null = null;
    const range = this.lightLevel === 'Dim' ? SIGHT_RANGE_M * 0.58 : SIGHT_RANGE_M;

    this.currSeenSet.clear();

    for (let i = 0; i < STATION_LIST.length; i++) {
      const st = STATION_LIST[i];
      const dx = st.standX - x;
      const dz = st.standZ - z;
      const dist = Math.hypot(dx, dz);
      if (dist > range || dist < 0.25) continue;

      const bearing = Math.atan2(dx, dz);
      const diff = Math.abs(angleDiff(lookYaw, bearing));
      if ((diff <= FOV_HALF_RAD || dist < 1.35) && hasLineOfSight(x, z, st.standX, st.standZ)) {
        seen.push(st.id);
        this.currSeenSet.add(st.id);
        const mem = this.memory[st.id];
        mem.lastSeenSec = elapsedSec;
        mem.familiarity = Math.min(100, mem.familiarity + dt * 2.4);

        const recency = Math.min(1, (elapsedSec - mem.lastVisitedSec) / 35);
        const interest = (1 - dist / range) * 0.55 + recency * 0.45;
        if (interest > bestInterest) {
          bestInterest = interest;
          bestStation = st.id;
        }

        // First clear sighting reward
        if (!this.lastSeenRecord.has(st.id) && mem.visits === 0 && st.id !== 'CENTER') {
          this.sense = clamp(this.sense + 0.9, 0, 100);
        }
      }
    }

    // Zero-GC swap of previous/current seen sets
    const tmp = this.lastSeenRecord;
    this.lastSeenRecord = this.currSeenSet;
    this.currSeenSet = tmp;

    this.seenStations = seen;
    this.focusTarget = bestStation;
    this.focusTargetPos = bestStation
      ? { x: STATIONS[bestStation].standX, z: STATIONS[bestStation].standZ }
      : null;

    // 1b. PHYSICAL ENVIRONMENT: micro-climate, overhead clearance, floor feel, nearest object
    const surface = getSurfaceAt(x, z);
    const onShowerTray = x >= 2.9 && x <= 4.0 && z >= 2.57 && z <= 3.67;
    this.floorFeel = onShowerTray
      ? 'Shower tray (8 cm)'
      : surface === 'mat'
        ? 'Reed mat (2.4 cm)'
        : surface === 'bath'
          ? 'Bath tile (slick)'
          : 'Red oxide tile';

    const distFan = Math.hypot(x - 0.2, z - -0.3);
    this.overheadCue =
      distFan < 0.72 && props.fanOn
        ? 'Spinning fan · 2.62 m'
        : distFan < 0.72
          ? 'Ceiling fan · 2.62 m'
          : `Ceiling board · ${ROOM_SIZE.height.toFixed(2)} m`;

    const distStove = Math.hypot(x - ROOM_COORDS.kitchenCenter[0], z - (ROOM_COORDS.kitchenCenter[2] - 0.32));
    const distFridge = Math.hypot(x - ROOM_COORDS.fridgeCenter[0], z - ROOM_COORDS.fridgeCenter[2]);
    this.nearWindowDaylight = props.isDay && z < -1.65 && Math.abs(x) < 1.85;

    const distDoor = Math.hypot(x - -4.0, z - -0.78);
    if (props.showerActive && this.zone === 'Bathroom') {
      this.climateCue = 'Warm steam & mist';
    } else if (props.stoveActive && distStove < 1.85) {
      this.climateCue = 'Warm near stove';
    } else if (props.fridgeOpen && distFridge < 1.65) {
      this.climateCue = 'Cool fridge air';
    } else if (props.doorOpen && distDoor < 2.8) {
      this.climateCue = 'Fresh outdoor breeze';
    } else if (this.nearWindowDaylight) {
      this.climateCue = 'Sunlit window breeze';
    } else if (props.fanOn && distFan < 2.25) {
      this.climateCue = 'Cool airflow (fan)';
    } else {
      this.climateCue = props.isDay ? 'Mild daylight air' : 'Calm evening air';
    }

    const nearest = findNearestObstacle(x, z);
    if (nearest) {
      this.nearestObjectLabel = nearest.label;
      this.nearestObjectDistM = Math.round(nearest.distM * 100) / 100;
    } else {
      this.nearestObjectLabel = 'Open walkway';
      this.nearestObjectDistM = 2.0;
    }

    const inBathDoorway = x >= 2.0 && x <= 2.9 && z >= 1.15 && z <= 1.85;
    this.inTightSpace = inBathDoorway || this.nearestObjectDistM < 0.28;

    this.visibilityPct =
      this.lightLevel === 'Bright Daylight'
        ? 100
        : this.lightLevel === 'Lit'
          ? 88
          : this.lightLevel === 'Warm Lamp'
            ? 70
            : 42;

    if (this.lightLevel === 'Dim' && action !== 'SLEEPING') {
      this.environmentHint = 'Dim room — switch on a light';
    } else if (this.climateCue !== 'Mild daylight air' && this.climateCue !== 'Calm evening air') {
      this.environmentHint = this.climateCue;
    } else if (nearest && nearest.id === 'shower_glass' && nearest.distM < 0.42) {
      this.environmentHint = 'Shower glass — enter from north';
    } else if (inBathDoorway) {
      this.environmentHint = 'Bathroom doorway';
    } else {
      this.environmentHint = null;
    }

    // Subtle non-spammy environmental observation log
    if (
      this.climateCue !== this.lastEnvCue &&
      elapsedSec - this.lastEnvNoteSec >= 10 &&
      this.climateCue !== 'Mild daylight air' &&
      this.climateCue !== 'Calm evening air'
    ) {
      this.lastEnvCue = this.climateCue;
      this.lastEnvNoteSec = elapsedSec;
      this.addThought('SENSE', `Noticed: ${this.climateCue.toLowerCase()}.`, elapsedSec);
    }

    // Surface + light impact on Sense
    const lightBonus =
      this.lightLevel === 'Bright Daylight' ? 0.55 : this.lightLevel === 'Lit' ? 0.35 : this.lightLevel === 'Warm Lamp' ? 0.2 : -0.4;
    const seenBonus = seen.length > 0 ? 0.18 : 0;
    this.sense = clamp(this.sense + dt * (lightBonus + seenBonus), 15, 100);

    // 2. INTELLIGENCE & WISDOM growth from purposeful actions (+ matching interest affinity)
    if (action === 'SITTING') {
      this.intelligence = clamp(this.intelligence + dt * 1.15, 0, 100);
      this.wisdom = clamp(this.wisdom + dt * 0.35, 0, 100);
      this.interestState.coding.affinity = clamp(this.interestState.coding.affinity + dt * 0.45, 0, 100);
    } else if (action === 'BROWSING') {
      this.intelligence = clamp(this.intelligence + dt * 1.25, 0, 100);
      this.sense = clamp(this.sense + dt * 0.3, 0, 100);
      this.wisdom = clamp(this.wisdom + dt * 0.45, 0, 100);
    } else if (action === 'SLEEPING') {
      this.wisdom = clamp(this.wisdom + dt * 0.65, 0, 100);
      this.sense = clamp(this.sense + dt * 0.25, 0, 100);
    } else if (action === 'STRETCHING') {
      this.wisdom = clamp(this.wisdom + dt * 0.85, 0, 100);
      this.sense = clamp(this.sense + dt * 0.5, 0, 100);
      this.interestState.fitness.affinity = clamp(this.interestState.fitness.affinity + dt * 0.35, 0, 100);
    } else if (action === 'COOKING') {
      this.wisdom = clamp(this.wisdom + dt * 0.5, 0, 100);
      this.intelligence = clamp(this.intelligence + dt * 0.35, 0, 100);
      this.interestState.cooking.affinity = clamp(this.interestState.cooking.affinity + dt * 0.5, 0, 100);
    } else if (action === 'EATING') {
      this.wisdom = clamp(this.wisdom + dt * 0.6, 0, 100);
      this.sense = clamp(this.sense + dt * 0.35, 0, 100);
      this.interestState.cooking.affinity = clamp(this.interestState.cooking.affinity + dt * 0.3, 0, 100);
    } else if (action === 'WASHING') {
      this.sense = clamp(this.sense + dt * 0.65, 0, 100);
      this.wisdom = clamp(this.wisdom + dt * 0.35, 0, 100);
    } else if (action === 'CHANGING_OUTFIT') {
      this.interestState.zambia.affinity = clamp(this.interestState.zambia.affinity + dt * 0.6, 0, 100);
    } else if (action === 'SHOWERING') {
      this.sense = clamp(this.sense + dt * 0.75, 0, 100);
      this.wisdom = clamp(this.wisdom + dt * 0.4, 0, 100);
    } else if (action === 'PUSHUPS') {
      this.wisdom = clamp(this.wisdom + dt * 0.25, 0, 100);
      this.interestState.fitness.affinity = clamp(this.interestState.fitness.affinity + dt * 0.55, 0, 100);
    } else if (action === 'WALKING') {
      this.sense = clamp(this.sense + dt * 0.16, 0, 100);
    }

    if (this.nearWindowDaylight) {
      this.interestState.architecture.affinity = clamp(this.interestState.architecture.affinity + dt * 0.22, 0, 100);
    }

    // Balance bonus: sustaining healthy harmony quietly cultivates Wisdom
    if (this.harmony >= 72) {
      this.wisdom = clamp(this.wisdom + dt * 0.32, 0, 100);
    } else if (this.harmony < 40) {
      this.sense = clamp(this.sense - dt * 0.12, 15, 100);
    }

    // 3. Mood state grounded in live stats + environment
    if (stats.energy < 34) this.mood = 'Tired';
    else if (stats.hunger < 34) this.mood = 'Hungry';
    else if (action === 'SITTING' || action === 'BROWSING' || stats.focus > 82) this.mood = 'Focused';
    else if (action === 'SLEEPING' || action === 'STRETCHING' || this.harmony >= 78) this.mood = 'Calm';
    else if (this.wisdom >= 72 && this.intelligence >= 68) this.mood = 'Inspired';
    else this.mood = 'Alert';

    // 4. Continuously evaluate the wisest next option
    const rec = this.chooseNextStation(x, z, stats, props, elapsedSec);
    this.wisestChoice = rec.station;
    this.wisestReason = rec.reason;

    // 5. Calm periodic reflection when action shifts or every ~18s
    if (action !== this.lastAction) {
      this.lastAction = action;
      const surface = getSurfaceAt(x, z);
      if (action === 'SHOWERING') {
        this.addThought('SENSE', 'Warm water resets attention and clears fatigue.', elapsedSec);
      } else if (action === 'WASHING') {
        this.addThought('SENSE', 'Cool tap water refreshes focus.', elapsedSec);
      } else if (action === 'EATING') {
        this.addThought('WISDOM', 'Taking time to eat steadily at the table.', elapsedSec);
      } else if (action === 'SLEEPING') {
        this.addThought('WISDOM', 'Resting early protects tomorrow’s clarity.', elapsedSec);
      } else if (action === 'SITTING') {
        this.addThought('INTELLIGENCE', 'Focused session at the desk—mapping out ideas.', elapsedSec);
      } else if (action === 'BROWSING') {
        const top = INTERESTS[this.getTopInterest()].shortLabel;
        this.addThought('INTELLIGENCE', `Browsing online topics around ${top}.`, elapsedSec);
      } else if (action === 'STRETCHING') {
        this.addThought('WISDOM', `Balanced breathing on the ${surface} mat.`, elapsedSec);
      }
      this.lastReflectionSec = elapsedSec;
    } else if (elapsedSec - this.lastReflectionSec >= 18) {
      this.lastReflectionSec = elapsedSec;
      const pool = WISE_REFLECTIONS[action] || WISE_REFLECTIONS.IDLE;
      const pick = pool[Math.floor((elapsedSec / 7) % pool.length)];
      this.addThought('WISDOM', pick, elapsedSec);
    }
  }

  /**
   * Utility-based intelligent decision maker guided by Wisdom:
   * weighs needs, room lighting, recency memory, distance, and burnout prevention.
   */
  public chooseNextStation(
    x: number,
    z: number,
    stats: CharacterStats,
    props: RoomPropsState,
    elapsedSec: number
  ): DecisionResult {
    const candidates: DecisionResult[] = [];

    const add = (station: StationId, rawScore: number, reason: string, pillar: DecisionResult['pillar']) => {
      const mem = this.memory[station];
      const since = elapsedSec - mem.lastVisitedSec;
      // Avoid repeating the exact same station right away unless urgent
      const repeatPenalty = since < 14 ? 42 : since < 26 ? 16 : 0;
      const st = STATIONS[station];
      const distPenalty = Math.hypot(st.standX - x, st.standZ - z) * 1.1;
      const curiosityBonus = mem.visits === 0 ? 12 : Math.min(8, since * 0.12);
      candidates.push({
        station,
        score: rawScore - repeatPenalty - distPenalty + curiosityBonus,
        reason,
        pillar,
      });
    };

    // Environmental awareness: if evening & completely dark while awake, smartly turn on a light!
    if (!props.isDay && !props.ceilingLightOn && !props.lampOn && stats.energy > 28) {
      add('LAMP', 112, 'Room is dark—switching on the bedside lamp for clear vision.', 'SENSE');
      add('SWITCH', 98, 'Room is dark—turning on the main lights.', 'SENSE');
    }

    // Physiological & preventive foresight (Wisdom avoids waiting until crisis)
    const sleepNeed = stats.energy < 38 ? 102 : stats.energy < 55 ? 64 : 18;
    add(
      'BED',
      sleepNeed,
      stats.energy < 42
        ? 'Energy is dipping—wise to rest before exhaustion.'
        : 'A short rest will keep energy balanced.',
      'WISDOM'
    );

    const cookNeed = stats.hunger < 42 ? 98 : stats.hunger < 60 ? 60 : 22;
    add(
      'STOVE',
      cookNeed,
      stats.hunger < 45
        ? 'Getting hungry—cooking a nourishing meal at the stove.'
        : 'Preparing food ahead of time keeps focus steady.',
      'WISDOM'
    );

    const fridgeNeed = stats.hunger < 30 ? 94 : stats.hunger < 55 ? 56 : 16;
    add('FRIDGE', fridgeNeed, 'Grabbing a quick bite from the fridge.', 'SENSE');

    const diningNeed = stats.hunger < 52 ? 84 : stats.hunger < 70 ? 52 : 18;
    add('DINING', diningNeed, 'Sitting at the dining table for a proper meal.', 'WISDOM');

    const sinkNeed = stats.focus < 64 ? 50 : 26;
    add('SINK', sinkNeed, 'Washing hands at the kitchen sink to refresh.', 'SENSE');

    const topInterestName = INTERESTS[this.getTopInterest()].shortLabel;
    const focusNeed = stats.energy >= 45 && stats.hunger >= 40 ? 104 - stats.focus * 0.48 : 28;
    add(
      'DESK',
      focusNeed,
      stats.energy >= 50
        ? `Curious to browse ${topInterestName} articles and code at the desk.`
        : `Checking ${topInterestName} notes online at the desk.`,
      'INTELLIGENCE'
    );

    const showerNeed = (stats.energy < 62 || stats.focus < 62) ? 62 : 28;
    add(
      'SHOWER',
      showerNeed,
      'A quick shower will sharpen perception and reset focus.',
      'SENSE'
    );

    const stretchNeed = stats.focus > 78 || (stats.energy < 70 && stats.energy > 42) ? 68 : 38;
    add(
      'CENTER',
      stretchNeed,
      'Pausing on the reed mat to stretch and recenter.',
      'WISDOM'
    );

    // Wisdom only recommends push-ups when well-fed and reasonably rested
    if (stats.energy >= 62 && stats.hunger >= 52 && stats.fitness < 85) {
      add('PUSHUPS', 58 - stats.fitness * 0.25, 'Good energy and fuel—a smart time for a push-up set.', 'WISDOM');
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates[0];
  }

  public serialize(): {
    sense: number;
    intelligence: number;
    wisdom: number;
    memory: Record<string, { visits: number; familiarity: number }>;
    interests: Record<string, { affinity: number; favorite: boolean }>;
  } {
    const memory: Record<string, { visits: number; familiarity: number }> = {};
    for (const st of STATION_LIST) {
      memory[st.id] = {
        visits: this.memory[st.id].visits,
        familiarity: Math.round(this.memory[st.id].familiarity),
      };
    }
    const interests: Record<string, { affinity: number; favorite: boolean }> = {};
    for (const item of INTEREST_LIST) {
      interests[item.id] = {
        affinity: Math.round(this.interestState[item.id].affinity),
        favorite: this.interestState[item.id].favorite,
      };
    }
    return {
      sense: Math.round(this.sense * 10) / 10,
      intelligence: Math.round(this.intelligence * 10) / 10,
      wisdom: Math.round(this.wisdom * 10) / 10,
      memory,
      interests,
    };
  }

  public hydrate(data: {
    sense?: number;
    intelligence?: number;
    wisdom?: number;
    memory?: Record<string, { visits?: number; familiarity?: number }>;
    interests?: Record<string, { affinity?: number; favorite?: boolean }>;
  }): void {
    if (typeof data.sense === 'number') this.sense = clamp(data.sense, 15, 100);
    if (typeof data.intelligence === 'number') this.intelligence = clamp(data.intelligence, 15, 100);
    if (typeof data.wisdom === 'number') this.wisdom = clamp(data.wisdom, 15, 100);
    if (data.memory && typeof data.memory === 'object') {
      for (const st of STATION_LIST) {
        const saved = data.memory[st.id];
        if (!saved) continue;
        if (typeof saved.visits === 'number') this.memory[st.id].visits = Math.max(0, Math.floor(saved.visits));
        if (typeof saved.familiarity === 'number') {
          this.memory[st.id].familiarity = clamp(saved.familiarity, 0, 100);
        }
      }
    }
    if (data.interests && typeof data.interests === 'object') {
      for (const item of INTEREST_LIST) {
        const saved = data.interests[item.id];
        if (!saved) continue;
        if (typeof saved.affinity === 'number') {
          this.interestState[item.id].affinity = clamp(saved.affinity, 0, 100);
        }
        if (typeof saved.favorite === 'boolean') {
          this.interestState[item.id].favorite = saved.favorite;
        }
      }
    }
  }

  public reset(): void {
    this.sense = 54;
    this.intelligence = 48;
    this.wisdom = 50;
    this.journal = [];
    this.lastSeenRecord.clear();
    this.currSeenSet.clear();
    this.interestState = this.createDefaultInterests();
    for (const st of STATION_LIST) {
      this.memory[st.id] = {
        id: st.id,
        visits: 0,
        lastVisitedSec: -60,
        lastSeenSec: -60,
        familiarity: st.id === 'CENTER' ? 35 : 15,
      };
    }
    this.addThought('SENSE', 'Fresh start—observing the studio clearly.', 0);
  }

  public getSnapshot(): MindState {
    const topMemories = STATION_LIST.filter((s) => s.id !== 'CENTER')
      .map((s) => ({
        id: s.id,
        visits: this.memory[s.id].visits,
        familiarity: Math.round(this.memory[s.id].familiarity),
      }))
      .sort((a, b) => b.visits - a.visits || b.familiarity - a.familiarity)
      .slice(0, 4);

    const interests = INTEREST_LIST.map((item) => ({
      id: item.id,
      affinity: Math.round(this.interestState[item.id].affinity),
      favorite: this.interestState[item.id].favorite,
    })).sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0) || b.affinity - a.affinity);

    return {
      sense: Math.round(this.sense),
      intelligence: Math.round(this.intelligence),
      wisdom: Math.round(this.wisdom),
      zone: this.zone,
      lightLevel: this.lightLevel,
      hearingCue: this.hearingCue,
      seenStations: [...this.seenStations],
      focusTarget: this.focusTarget,
      focusTargetPos: this.focusTargetPos ? { ...this.focusTargetPos } : null,
      currentThought: this.currentThought,
      wisestChoice: this.wisestChoice,
      wisestReason: this.wisestReason,
      harmony: this.harmony,
      mood: this.mood,
      journal: [...this.journal],
      topMemories,
      climateCue: this.climateCue,
      overheadCue: this.overheadCue,
      nearestObjectLabel: this.nearestObjectLabel,
      nearestObjectDistM: this.nearestObjectDistM,
      floorFeel: this.floorFeel,
      visibilityPct: this.visibilityPct,
      inTightSpace: this.inTightSpace,
      nearWindowDaylight: this.nearWindowDaylight,
      environmentHint: this.environmentHint,
      interests,
      topInterest: this.getTopInterest(),
    };
  }
}

export const characterMind = new CharacterMind();
