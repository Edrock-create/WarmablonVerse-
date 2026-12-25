export type ShopCategory = 'GOODS' | 'SERVICES';

export interface ShopItem {
  id: string;
  name: string;
  category: ShopCategory;
  priceK: number; // Zambian Kwacha (ZMW)
  tag: string;
  effectText: string;
  repeatable: boolean;
  color: string;
  unlockKey?: 'umbrella' | 'raincoat' | 'bikeTune' | 'solarUpgrade';
  energyDelta?: number;
  hungerDelta?: number;
  focusDelta?: number;
  fitnessDelta?: number;
  scoreDelta?: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  // === GOODS ===
  {
    id: 'umbrella',
    name: 'Compact Travel Umbrella',
    category: 'GOODS',
    priceK: 140,
    tag: 'Rain Gear',
    effectText: 'Opens a 3D umbrella automatically when you walk outside in the rain.',
    repeatable: false,
    color: '#0284c7',
    unlockKey: 'umbrella',
    scoreDelta: 25,
  },
  {
    id: 'raincoat',
    name: 'Waterproof Raincoat',
    category: 'GOODS',
    priceK: 220,
    tag: 'Rain Gear',
    effectText: 'Equips a glossy hooded raincoat whenever stepping or cycling in the rain.',
    repeatable: false,
    color: '#eab308',
    unlockKey: 'raincoat',
    scoreDelta: 35,
  },
  {
    id: 'nshima_meal',
    name: 'Nshima & Ifisashi Box',
    category: 'GOODS',
    priceK: 65,
    tag: 'Fresh Food',
    effectText: 'Hunger +35 · Energy +12',
    repeatable: true,
    color: '#16a34a',
    hungerDelta: 35,
    energyDelta: 12,
    scoreDelta: 10,
  },
  {
    id: 'mango_smoothie',
    name: 'Fresh Mango Smoothie',
    category: 'GOODS',
    priceK: 35,
    tag: 'Drink',
    effectText: 'Hunger +16 · Energy +16 · Focus +12',
    repeatable: true,
    color: '#f59e0b',
    hungerDelta: 16,
    energyDelta: 16,
    focusDelta: 12,
    scoreDelta: 8,
  },
  {
    id: 'water_pack',
    name: 'Chilled Mineral Water',
    category: 'GOODS',
    priceK: 20,
    tag: 'Drink',
    effectText: 'Energy +10 · Fitness +6',
    repeatable: true,
    color: '#38bdf8',
    energyDelta: 10,
    fitnessDelta: 6,
    scoreDelta: 5,
  },
  {
    id: 'studio_coffee',
    name: 'Roast Coffee Beans',
    category: 'GOODS',
    priceK: 80,
    tag: 'Pantry',
    effectText: 'Focus +32 · Energy +22',
    repeatable: true,
    color: '#92400e',
    focusDelta: 32,
    energyDelta: 22,
    scoreDelta: 12,
  },

  // === SERVICES ===
  {
    id: 'barber_cut',
    name: 'Barbershop Fresh Cut',
    category: 'SERVICES',
    priceK: 90,
    tag: 'Grooming',
    effectText: 'Energy +20 · Focus +18 · Mood Boost',
    repeatable: true,
    color: '#ec4899',
    energyDelta: 20,
    focusDelta: 18,
    scoreDelta: 20,
  },
  {
    id: 'bike_tuneup',
    name: 'Bicycle Tune-Up',
    category: 'SERVICES',
    priceK: 75,
    tag: 'Workshop',
    effectText: 'Permanent +20% bicycle top speed & smoother handling.',
    repeatable: false,
    color: '#14b8a6',
    unlockKey: 'bikeTune',
    scoreDelta: 30,
  },
  {
    id: 'data_bundle',
    name: 'High-Speed Data Bundle',
    category: 'SERVICES',
    priceK: 50,
    tag: 'Internet',
    effectText: 'Focus +24 · Bonus web research points',
    repeatable: true,
    color: '#6366f1',
    focusDelta: 24,
    scoreDelta: 22,
  },
  {
    id: 'solar_service',
    name: 'Solar Roof Maintenance',
    category: 'SERVICES',
    priceK: 120,
    tag: 'Home Care',
    effectText: 'Peak roof efficiency & studio harmony boost.',
    repeatable: false,
    color: '#f97316',
    unlockKey: 'solarUpgrade',
    energyDelta: 15,
    scoreDelta: 45,
  },
];

export const SHOP_ITEM_MAP: Record<string, ShopItem> = Object.fromEntries(
  SHOP_ITEMS.map((item) => [item.id, item])
);
