import type { SurfaceType } from '../audio/soundEngine';

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type StationId =
  | 'BED'
  | 'DESK'
  | 'STOVE'
  | 'FRIDGE'
  | 'SINK'
  | 'DINING'
  | 'PUSHUPS'
  | 'SHOWER'
  | 'WARDROBE'
  | 'DOOR'
  | 'SWITCH'
  | 'LAMP'
  | 'SHOP'
  | 'BIKE_SPOT'
  | 'CENTER';

export interface InteractionStation {
  id: StationId;
  label: string;
  prompt: string;
  standX: number;
  standZ: number;
  facingY: number;
  radius: number;
  shortLabel: string;
}

/**
 * Normalized 1 unit = 1 meter spacious studio apartment (8.4 m x 7.6 m, ceiling 2.85 m).
 * Outer walls centered at x = +/-4.3 (thickness 0.2 -> inner +/-4.2) and z = +/-3.9 (inner +/-3.8).
 */
export const ROOM_SIZE = {
  width: 8.4,
  depth: 7.6,
  height: 2.85,
  wallThickness: 0.2,
};

export const ROOM_BOUNDS = {
  minX: -ROOM_SIZE.width / 2,
  maxX: ROOM_SIZE.width / 2,
  minZ: -ROOM_SIZE.depth / 2,
  maxZ: ROOM_SIZE.depth / 2,
};

export const CHARACTER_RADIUS = 0.26;

/** Exact West doorway clear passage matching RoomShell geometry (z: -1.24 .. -0.32). */
export const DOOR_OPENING = {
  wallX: -4.2,
  minZ: -1.16,
  maxZ: -0.4,
};

/** Outdoor walkable bounds across compound yard, West street & corner shop. */
export const OUTDOOR_BOUNDS = {
  minX: -27.2,
  maxX: 10.9,
  minZ: -32.0,
  maxZ: 28.0,
};

/** Solid outdoor colliders: compound walls (with gate opening z=-2.15..0.55), shop & neighbor footprints. */
export const OUTDOOR_COLLIDERS: AABB[] = [
  // Studio outer walls (doorway gap is handled dynamically in collision.ts when doorOpen is true)
  { id: 'house_wall_n', minX: -4.55, maxX: 4.55, minZ: -4.15, maxZ: -3.75 },
  { id: 'house_wall_s', minX: -4.55, maxX: 4.55, minZ: 3.75, maxZ: 4.15 },
  { id: 'house_wall_e', minX: 4.15, maxX: 4.55, minZ: -4.15, maxZ: 4.15 },
  { id: 'house_wall_w_north', minX: -4.52, maxX: -4.12, minZ: -4.15, maxZ: -1.24 },
  { id: 'house_wall_w_south', minX: -4.52, maxX: -4.12, minZ: -0.32, maxZ: 4.15 },
  // Perimeter compound walls (South curb is low/decorative at z=7.8; West wall has open front gate!)
  { id: 'compound_n', minX: -12.15, maxX: 11.55, minZ: -10.95, maxZ: -10.65 },
  { id: 'compound_e', minX: 11.25, maxX: 11.55, minZ: -10.95, maxZ: 7.95 },
  { id: 'compound_w_n', minX: -12.15, maxX: -11.85, minZ: -10.95, maxZ: -2.18 },
  { id: 'compound_w_s', minX: -12.15, maxX: -11.85, minZ: 0.6, maxZ: 7.95 },
  { id: 'compound_s', minX: -12.15, maxX: 11.55, minZ: 7.65, maxZ: 7.95 },
  // Neighborhood Corner Shop (Lusaka Mart at x=-24.2, z=6.8 facing East)
  { id: 'corner_shop', minX: -26.8, maxX: -22.2, minZ: 3.4, maxZ: 10.2 },
  // Neighbor house rough footprints west of street
  { id: 'neighbor_nw', minX: -32.2, maxX: -25.4, minZ: -20.8, maxZ: -12.2 },
  { id: 'neighbor_w', minX: -32.8, maxX: -25.6, minZ: -5.2, maxZ: 4.0 },
  { id: 'neighbor_sw', minX: -31.8, maxX: -25.2, minZ: 12.2, maxZ: 20.8 },
];

/** Exact real-world furniture coordinates (1 unit = 1 meter, grounded at y = 0). */
export const ROOM_COORDS = {
  // Bedroom (Back-Left corner)
  bedCenter: [-3.22, 0, -2.68] as [number, number, number], // 1.70 x 2.10 -> x:-4.07..-2.37, z:-3.73..-1.63
  nightstandCenter: [-1.96, 0, -3.48] as [number, number, number], // 0.52 x 0.46 x 0.56 tall

  // Workspace (Back-Right corner)
  deskCenter: [2.85, 0, -3.32] as [number, number, number], // 1.80 x 0.78 x 0.76 tall
  deskChairCenter: [2.85, 0, -2.52] as [number, number, number], // seat top y = 0.46
  serverCenter: [3.76, 0, -1.6] as [number, number, number], // 0.68 x 0.84 x 2.00 tall

  // Kitchenette (Left wall, mid-south)
  kitchenCenter: [-3.82, 0, 1.45] as [number, number, number], // 0.68 deep (x) x 1.90 long (z), y = 0.90 tall
  fridgeCenter: [-3.76, 0, 3.05] as [number, number, number], // 0.74 x 0.74 x 1.85 tall

  // Dining (Left-Center)
  diningCenter: [-1.65, 0, 2.05] as [number, number, number], // 1.25 x 0.90 x 0.76 tall

  // Living Center (Makenge reed mat)
  matCenter: [0.35, 0.012, -0.55] as [number, number, number],
  matSize: [2.7, 0.024, 1.95] as [number, number, number],

  // Right wall wardrobe & decor
  wardrobeCenter: [3.84, 0, 0.2] as [number, number, number], // 0.58 deep x 1.50 wide x 2.05 tall
  palmCenter: [-1.65, 0, 3.42] as [number, number, number],
  shoeRackCenter: [0.45, 0, 3.46] as [number, number, number], // 0.96 wide x 0.32 deep x 0.52 tall
  laundryCenter: [1.55, 0, 3.42] as [number, number, number],

  // Bathroom (Front-Right corner: x: 2.0..4.2, z: 1.5..3.8)
  bathroomOrigin: [3.1, 0, 2.65] as [number, number, number],
};

/**
 * Single source of truth for solid furniture & partition AABBs matching rendered geometry.
 */
export const ROOM_COLLIDERS: AABB[] = [
  // Bed (1.70 x 2.10)
  { id: 'bed', minX: -4.08, maxX: -2.36, minZ: -3.74, maxZ: -1.62 },
  // Nightstand (0.52 x 0.46)
  { id: 'nightstand', minX: -2.23, maxX: -1.69, minZ: -3.72, maxZ: -3.24 },
  // Desk (1.80 x 0.78)
  { id: 'desk', minX: 1.94, maxX: 3.76, minZ: -3.72, maxZ: -2.92 },
  // GPU Server Rack (0.68 x 0.84)
  { id: 'server', minX: 3.41, maxX: 4.11, minZ: -2.03, maxZ: -1.17 },
  // Kitchenette counter (0.68 deep x 1.90 long along Z)
  { id: 'kitchen_counter', minX: -4.18, maxX: -3.46, minZ: 0.48, maxZ: 2.42 },
  // Fridge (0.74 x 0.74)
  { id: 'fridge', minX: -4.14, maxX: -3.38, minZ: 2.67, maxZ: 3.43 },
  // Dining table (1.25 x 0.90)
  { id: 'dining_table', minX: -2.28, maxX: -1.02, minZ: 1.6, maxZ: 2.5 },
  // Dining chairs north/south
  { id: 'chair_n', minX: -1.89, maxX: -1.41, minZ: 1.12, maxZ: 1.58 },
  { id: 'chair_s', minX: -1.89, maxX: -1.41, minZ: 2.52, maxZ: 2.98 },
  // Potted palm
  { id: 'palm', minX: -1.9, maxX: -1.4, minZ: 3.18, maxZ: 3.66 },
  // Wardrobe (0.58 x 1.50)
  { id: 'wardrobe', minX: 3.54, maxX: 4.14, minZ: -0.56, maxZ: 0.96 },
  // Shoe rack (0.96 x 0.32)
  { id: 'shoe_rack', minX: -0.04, maxX: 0.94, minZ: 3.29, maxZ: 3.63 },
  // Laundry basket
  { id: 'laundry', minX: 1.32, maxX: 1.78, minZ: 3.19, maxZ: 3.65 },
  // Bathroom North wall east section (doorway left open at x: 2.02..2.86)
  { id: 'bath_wall_n', minX: 2.86, maxX: 4.2, minZ: 1.4, maxZ: 1.56 },
  // Bathroom West wall
  { id: 'bath_wall_w', minX: 1.94, maxX: 2.08, minZ: 1.42, maxZ: 3.8 },
  // Toilet (3.72, 2.02)
  { id: 'toilet', minX: 3.4, maxX: 4.08, minZ: 1.76, maxZ: 2.28 },
  // Shower glass partition (x = 2.90, z = 2.59..3.65; enter from north side)
  { id: 'shower_glass', minX: 2.86, maxX: 2.94, minZ: 2.58, maxZ: 3.66 },
];

/** Tall solid structures that block direct visual line of sight. */
export const SIGHT_BLOCKING_IDS = new Set([
  'bath_wall_n',
  'bath_wall_w',
  'wardrobe',
  'server',
  'fridge',
]);

/**
 * Interactive stations with verified walkable positions at real human scale.
 */
export const STATIONS: Record<StationId, InteractionStation> = {
  CENTER: {
    id: 'CENTER',
    label: 'Reed Mat',
    prompt: 'Stretch & Recharge',
    shortLabel: 'Mat',
    standX: 0.35,
    standZ: -0.45,
    facingY: 0,
    radius: 0.9,
  },
  PUSHUPS: {
    id: 'PUSHUPS',
    label: 'Workout Spot',
    prompt: 'Do Push-ups',
    shortLabel: 'Push-ups',
    standX: 0.5,
    standZ: -0.85,
    facingY: Math.PI * 0.25,
    radius: 0.95,
  },
  DESK: {
    id: 'DESK',
    label: 'Dual-Monitor Desk',
    prompt: 'Sit & Code',
    shortLabel: 'Desk',
    standX: 2.85,
    standZ: -2.02,
    facingY: Math.PI,
    radius: 0.95,
  },
  BED: {
    id: 'BED',
    label: 'Chitenge Bed',
    prompt: 'Rest / Sleep',
    shortLabel: 'Bed',
    standX: -1.92,
    standZ: -2.42,
    facingY: -Math.PI / 2,
    radius: 1.0,
  },
  STOVE: {
    id: 'STOVE',
    label: 'Kitchen Stove',
    prompt: 'Cook Meal',
    shortLabel: 'Cook',
    standX: -2.98,
    standZ: 1.15,
    facingY: -Math.PI / 2,
    radius: 0.92,
  },
  SINK: {
    id: 'SINK',
    label: 'Kitchen Sink',
    prompt: 'Wash Hands',
    shortLabel: 'Sink',
    standX: -2.98,
    standZ: 1.92,
    facingY: -Math.PI / 2,
    radius: 0.88,
  },
  FRIDGE: {
    id: 'FRIDGE',
    label: 'Fridge',
    prompt: 'Grab a Snack',
    shortLabel: 'Fridge',
    standX: -2.86,
    standZ: 3.05,
    facingY: -Math.PI / 2,
    radius: 0.92,
  },
  DINING: {
    id: 'DINING',
    label: 'Dining Table',
    prompt: 'Sit & Eat Meal',
    shortLabel: 'Eat',
    standX: -0.68,
    standZ: 2.05,
    facingY: -Math.PI / 2,
    radius: 0.95,
  },
  SHOWER: {
    id: 'SHOWER',
    label: 'Shower',
    prompt: 'Freshen Up',
    shortLabel: 'Shower',
    standX: 3.4,
    standZ: 3.08,
    facingY: Math.PI / 2,
    radius: 1.0,
  },
  WARDROBE: {
    id: 'WARDROBE',
    label: 'Wardrobe',
    prompt: 'Switch Outfit',
    shortLabel: 'Outfit',
    standX: 3.02,
    standZ: 0.2,
    facingY: Math.PI / 2,
    radius: 0.95,
  },
  DOOR: {
    id: 'DOOR',
    label: 'Front Door',
    prompt: 'Open / Close Door',
    shortLabel: 'Door',
    standX: -3.52,
    standZ: -0.78,
    facingY: -Math.PI / 2,
    radius: 0.92,
  },
  SWITCH: {
    id: 'SWITCH',
    label: 'Light Switch',
    prompt: 'Toggle Room Lights',
    shortLabel: 'Lights',
    standX: -3.55,
    standZ: -0.05,
    facingY: -Math.PI / 2,
    radius: 0.85,
  },
  LAMP: {
    id: 'LAMP',
    label: 'Bedside Lamp',
    prompt: 'Toggle Lamp',
    shortLabel: 'Lamp',
    standX: -1.92,
    standZ: -2.82,
    facingY: Math.PI,
    radius: 0.85,
  },
  SHOP: {
    id: 'SHOP',
    label: 'Lusaka Mart Shop',
    prompt: 'Open Shop (Goods & Services)',
    shortLabel: 'Shop',
    standX: -21.25,
    standZ: 6.8,
    facingY: -Math.PI / 2,
    radius: 2.35,
  },
  BIKE_SPOT: {
    id: 'BIKE_SPOT',
    label: 'Studio Bicycle',
    prompt: 'Ride Bicycle',
    shortLabel: 'Bike',
    standX: -7.8,
    standZ: 1.95,
    facingY: -Math.PI / 2,
    radius: 1.65,
  },
};

export const STATION_LIST: InteractionStation[] = Object.values(STATIONS);

/** Determines floor surface under (x, z) for surface-aware footstep audio */
export function getSurfaceAt(x: number, z: number): SurfaceType {
  if (x >= 2.02 && z >= 1.5) return 'bath';
  if (x >= -1.0 && x <= 1.7 && z >= -1.52 && z <= 0.42) return 'mat';
  return 'tile';
}
