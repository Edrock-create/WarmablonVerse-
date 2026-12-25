export type InterestId = 'coding' | 'architecture' | 'zambia' | 'cooking' | 'fitness' | 'music';

export interface WebPage {
  id: string;
  interest: InterestId;
  domain: string;
  url: string;
  title: string;
  tag: string;
  summary: string;
  bullets: string[];
  accent: string;
}

export interface InterestMeta {
  id: InterestId;
  label: string;
  shortLabel: string;
  color: string;
  bgClass: string;
  textClass: string;
  description: string;
}

export const INTEREST_LIST: InterestMeta[] = [
  {
    id: 'coding',
    label: 'Systems & 3D Graphics',
    shortLabel: 'Tech & 3D',
    color: '#22d3ee',
    bgClass: 'bg-cyan-500/20',
    textClass: 'text-cyan-300',
    description: 'TypeScript architecture, shaders, lighting calibration, and smooth frame pacing.',
  },
  {
    id: 'architecture',
    label: 'Modern Architecture',
    shortLabel: 'Architecture',
    color: '#f59e0b',
    bgClass: 'bg-amber-500/20',
    textClass: 'text-amber-300',
    description: 'Warm daylight interiors, timber joinery, courtyard ventilation, and clean forms.',
  },
  {
    id: 'zambia',
    label: 'Lusaka & Craft',
    shortLabel: 'Lusaka',
    color: '#34d399',
    bgClass: 'bg-emerald-500/20',
    textClass: 'text-emerald-300',
    description: 'Makenge reed weaving, Chitenge patterns, local studios, and Copperbelt design.',
  },
  {
    id: 'cooking',
    label: 'Zambian Cooking',
    shortLabel: 'Cooking',
    color: '#fb923c',
    bgClass: 'bg-orange-500/20',
    textClass: 'text-orange-300',
    description: 'Balanced studio meals, ifisashi, roasted groundnuts, and mindful preparation.',
  },
  {
    id: 'fitness',
    label: 'Calisthenics & Mobility',
    shortLabel: 'Fitness',
    color: '#38bdf8',
    bgClass: 'bg-sky-500/20',
    textClass: 'text-sky-300',
    description: 'Push-up mechanics, posture resets, breathing cadence, and daily endurance.',
  },
  {
    id: 'music',
    label: 'Afro-Jazz & Audio',
    shortLabel: 'Music',
    color: '#a78bfa',
    bgClass: 'bg-violet-500/20',
    textClass: 'text-violet-300',
    description: 'Kalimba phrasing, warm synth pads, ambient room acoustics, and focus loops.',
  },
];

export const INTERESTS: Record<InterestId, InterestMeta> = INTEREST_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<InterestId, InterestMeta>
);

export const WEB_PAGES: WebPage[] = [
  // Coding & 3D Graphics
  {
    id: 'code-lighting',
    interest: 'coding',
    domain: 'renderlab.dev',
    url: 'https://renderlab.dev/pbr-lighting-balance',
    title: 'Balancing Interior PBR Exposure Without Blown Highlights',
    tag: 'Graphics',
    summary: 'How combining restrained environment intensity, ACES exposure, and soft plaster albedo creates calm, realistic rooms.',
    bullets: [
      'Keep plaster reflectance below 90% white so bounce light preserves wall texture.',
      'Pair soft hemisphere fill with one dominant directional key for readable depth.',
      'Raise bloom thresholds above 1.3 so matte walls never glow like neon panels.',
    ],
    accent: '#22d3ee',
  },
  {
    id: 'code-damping',
    interest: 'coding',
    domain: 'motionnotes.io',
    url: 'https://motionnotes.io/exponential-smoothing',
    title: 'Frame-Rate-Independent Smoothing With Exponential Damping',
    tag: 'Simulation',
    summary: 'Replacing linear lerp(dt * k) with 1 - exp(-k * dt) keeps camera glides and footsteps consistent on every monitor.',
    bullets: [
      'Consistent feel whether running at 30 Hz, 60 Hz, or 144 Hz refresh rates.',
      'Prevents overshoot spikes after tab switches when delta time is clamped.',
      'Ideal for camera follow distances, head tracking, and lighting fades.',
    ],
    accent: '#22d3ee',
  },
  {
    id: 'code-pathfinding',
    interest: 'coding',
    domain: 'gridcraft.org',
    url: 'https://gridcraft.org/clean-astar-rooms',
    title: 'Human-Scale Indoor Pathfinding and Waypoint Previews',
    tag: 'AI',
    summary: 'Designing collision margins around real furniture widths so autonomous characters never clip corners.',
    bullets: [
      'Add corner clearance equal to shoulder radius plus a small buffer.',
      'Draw subtle floor path lines so observers immediately read intent.',
      'Smooth exits from seated or sleeping poses to avoid instant snaps.',
    ],
    accent: '#22d3ee',
  },

  // Modern Architecture
  {
    id: 'arch-daylight',
    interest: 'architecture',
    domain: 'studioform.arch',
    url: 'https://studioform.arch/passive-daylight-rooms',
    title: 'Framing Natural Daylight in Compact Tropical Studios',
    tag: 'Design',
    summary: 'Cross-ventilation between doorway and casement windows softens midday heat while keeping rooms bright.',
    bullets: [
      'Deep timber sills bounce warm afternoon light gently across the desk.',
      'Wrought-iron grilles paired with curtains create rhythmic shadow depth.',
      'Dado rails visually ground tall plaster walls at human waist height.',
    ],
    accent: '#f59e0b',
  },
  {
    id: 'arch-thresholds',
    interest: 'architecture',
    domain: 'detailbook.design',
    url: 'https://detailbook.design/honest-thresholds',
    title: 'Why Door Casings, Coping Caps & Thresholds Elevate Small Rooms',
    tag: 'Joinery',
    summary: 'Small transitional trims make walls, wet zones, and openings feel purposefully engineered instead of flat blocks.',
    bullets: [
      'Brushed metal floor strips cleanly separate dry tile from wet bath zones.',
      'Corner pilasters catch grazing light to emphasize room proportions.',
      'Slim U-channels frame shower glass safely without cluttering sightlines.',
    ],
    accent: '#f59e0b',
  },

  // Lusaka & Craft
  {
    id: 'zm-makenge',
    interest: 'zambia',
    domain: 'lusakacraft.zm',
    url: 'https://lusakacraft.zm/makenge-woven-geometry',
    title: 'The Quiet Geometry of Makenge Reed Mats & Chitenge Textiles',
    tag: 'Heritage',
    summary: 'Traditional Zambian weaving balances natural tactile warmth against smooth terracotta and red-oxide studio floors.',
    bullets: [
      'Geometric border patterns anchor open living spaces without heavy rugs.',
      'Chitenge accent runners bring rich earth pigments into minimalist rooms.',
      'Hand-woven fibers naturally dampen footsteps and soften room acoustics.',
    ],
    accent: '#34d399',
  },
  {
    id: 'zm-tech',
    interest: 'zambia',
    domain: 'copperbelt.news',
    url: 'https://copperbelt.news/lusaka-indie-builders',
    title: 'Independent Software Studios Growing Across Lusaka',
    tag: 'Community',
    summary: 'Small local teams are combining offline-first engineering, 3D visualization, and solar-backed home desks.',
    bullets: [
      'Resilient local-first tools stay fast even on variable connections.',
      'Compact home labs pair efficient workstations with natural airflow.',
      'Community meetups blend product design, sound art, and systems code.',
    ],
    accent: '#34d399',
  },

  // Zambian Cooking
  {
    id: 'cook-ifisashi',
    interest: 'cooking',
    domain: 'warmpot.kitchen',
    url: 'https://warmpot.kitchen/balanced-ifisashi',
    title: 'One-Pot Ifisashi: Rich Peanut Greens for Steady Afternoon Focus',
    tag: 'Recipe',
    summary: 'Simmering leafy greens with pounded groundnuts and ripe tomatoes yields calm, slow-release energy.',
    bullets: [
      'Toast raw groundnuts lightly before grinding for deeper aroma.',
      'Simmer gently with a wooden spoon so the sauce stays silky.',
      'Pair with warm water or tea and eat seated away from your monitors.',
    ],
    accent: '#fb923c',
  },
  {
    id: 'cook-prep',
    interest: 'cooking',
    domain: 'kitchenrhythm.co',
    url: 'https://kitchenrhythm.co/studio-kitchen-habits',
    title: 'Clean-As-You-Go Kitchen Rituals Between Work Blocks',
    tag: 'Habits',
    summary: 'Washing hands and resetting the counter turns meal breaks into genuine mental resets.',
    bullets: [
      'Keep fresh fruit visible on the dining table for easy snacking.',
      'Close the fridge promptly to keep the kitchenette cool and quiet.',
      'A five-minute tidy restores visual calm before heading back to code.',
    ],
    accent: '#fb923c',
  },

  // Fitness & Mobility
  {
    id: 'fit-pushups',
    interest: 'fitness',
    domain: 'movewell.fit',
    url: 'https://movewell.fit/clean-pushup-mechanics',
    title: 'Tempo Push-Ups for Posture After Long Desk Sessions',
    tag: 'Strength',
    summary: 'Controlled descent and full shoulder protraction build durable upper-body strength with zero equipment.',
    bullets: [
      'Keep elbows angled ~45° back to protect the front of the shoulder.',
      'Exhale steadily on the press and pause briefly at the top plank.',
      'Follow every set with slow chest stretches on the woven reed mat.',
    ],
    accent: '#38bdf8',
  },
  {
    id: 'fit-reset',
    interest: 'fitness',
    domain: 'breathline.org',
    url: 'https://breathline.org/micro-breaks',
    title: 'Two-Minute Mobility Resets That Protect Focus',
    tag: 'Recovery',
    summary: 'Standing up to open the hips, shoulders, and eyes prevents afternoon fatigue far better than pushing through.',
    bullets: [
      'Look past the window skyline every 25 minutes to relax eye focus.',
      'Drink a glass of cool water after stretching to clear brain fog.',
      'Protect sleep hours so muscle and memory recover together.',
    ],
    accent: '#38bdf8',
  },

  // Afro-Jazz & Audio
  {
    id: 'music-acoustics',
    interest: 'music',
    domain: 'warmtone.fm',
    url: 'https://warmtone.fm/small-room-soundscapes',
    title: 'Designing Gentle Ambient Soundscapes for Deep Work',
    tag: 'Sound',
    summary: 'Blending soft ceiling-fan airflow, distant breeze, and light acoustic tones helps attention settle without fatigue.',
    bullets: [
      'Distance attenuation makes a room feel alive as you move through it.',
      'Keep high-frequency clicks subtle so typing stays soothing.',
      'Low evening volume pairs naturally with warm bedside lamp light.',
    ],
    accent: '#a78bfa',
  },
  {
    id: 'music-kalimba',
    interest: 'music',
    domain: 'rhythmarchive.af',
    url: 'https://rhythmarchive.af/kalimba-polyrhythms',
    title: 'Polyrhythmic Kalimba Phrases in Contemporary Afro-Jazz',
    tag: 'Theory',
    summary: 'Interlocking thumb-piano ostinatos create forward motion without requiring loud drums or harsh drops.',
    bullets: [
      'Layer a steady 3-beat motif over a 4-beat bass pulse for warmth.',
      'Use natural room decay rather than heavy artificial reverb.',
      'Great late-evening listening during creative sketching at the desk.',
    ],
    accent: '#a78bfa',
  },
];

export function getWebPageById(id: string): WebPage {
  return WEB_PAGES.find((p) => p.id === id) ?? WEB_PAGES[0];
}

export function getPagesForInterest(interest: InterestId): WebPage[] {
  return WEB_PAGES.filter((p) => p.interest === interest);
}

export function searchWebPages(query: string): WebPage[] {
  const q = query.trim().toLowerCase();
  if (!q) return WEB_PAGES;
  return WEB_PAGES.filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.domain.toLowerCase().includes(q) ||
      p.tag.toLowerCase().includes(q) ||
      INTERESTS[p.interest].label.toLowerCase().includes(q) ||
      p.bullets.some((b) => b.toLowerCase().includes(q))
  );
}
