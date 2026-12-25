import type { StationId } from '../world/roomLayout';
import { characterMind, type MindState } from '../mind/characterMind';
import { voiceEngine, type VocalRegister, type VoiceTelemetry } from '../audio/voiceEngine';
import {
  getPagesForInterest,
  getWebPageById,
  INTERESTS,
  searchWebPages,
  WEB_PAGES,
  type InterestId,
  type WebPage,
} from '../mind/interests';
import {
  computeStageScores,
  loadDesignCoreState,
  runAutomatedStudioAudit,
  saveDesignCoreState,
  type SavedQAReport,
  type StoredDesignCoreState,
  type WorkflowStep,
} from '../mind/designFramework';
import {
  weatherService,
  type TimeWeatherState,
  type WeatherCondition,
} from '../world/weatherService';
import { soundEngine } from '../audio/soundEngine';
import { SHOP_ITEM_MAP } from './shopCatalog';

export interface OwnedUpgrades {
  umbrella: boolean;
  raincoat: boolean;
  bikeTune: boolean;
  solarUpgrade: boolean;
}

export interface OutfitPalette {
  name: string;
  coat: string;
  trim: string;
  pants: string;
  shoe: string;
  accent: string;
}

export const OUTFIT_PALETTES: OutfitPalette[] = [
  {
    name: 'Stealth Slate',
    coat: '#161b22',
    trim: '#0c1016',
    pants: '#1b2028',
    shoe: '#0f1216',
    accent: '#22d3ee',
  },
  {
    name: 'Lusaka Copper',
    coat: '#3b2316',
    trim: '#24140c',
    pants: '#1c1f26',
    shoe: '#141210',
    accent: '#f59e0b',
  },
  {
    name: 'Emerald Tech',
    coat: '#112a24',
    trim: '#0a1915',
    pants: '#161b22',
    shoe: '#0f1216',
    accent: '#34d399',
  },
  {
    name: 'Savannah Sand',
    coat: '#5c4d3a',
    trim: '#3a3023',
    pants: '#1f242d',
    shoe: '#161311',
    accent: '#fbbf24',
  },
];

export type ControlMode = 'AUTO' | 'MANUAL';
export type CameraMode = 'OVERHEAD' | 'FOLLOW' | 'FREE';
export type RoofMode = 'AUTO' | 'ON' | 'OFF';

export type DailyGoalId = 'cook' | 'pushups' | 'browse' | 'freshAir' | 'audit' | 'rideBike';

export interface DailyGoalItem {
  id: DailyGoalId;
  label: string;
  done: boolean;
}

export const DAILY_GOAL_LABELS: Record<DailyGoalId, string> = {
  cook: 'Cook a warm meal',
  pushups: 'Do 5 push-ups',
  browse: 'Browse an interest on PC',
  freshAir: 'Open front door',
  audit: 'Run Design QA Audit',
  rideBike: 'Take a bike ride',
};
export type CharacterAction =
  | 'IDLE'
  | 'WALKING'
  | 'JUMPING'
  | 'CROUCHING'
  | 'SITTING'
  | 'BROWSING'
  | 'SLEEPING'
  | 'PUSHUPS'
  | 'COOKING'
  | 'EATING'
  | 'WASHING'
  | 'OPENING_FRIDGE'
  | 'SHOWERING'
  | 'CHANGING_OUTFIT'
  | 'STRETCHING'
  | 'PULSING'
  | 'RIDING_BIKE';

export interface CharacterStats {
  energy: number;
  hunger: number;
  fitness: number;
  focus: number;
  score: number;
  steps: number;
  pushups: number;
}

export interface PhysicsReadout {
  grounded: boolean;
  speedMs: number;
  vyMs: number;
  surface: 'tile' | 'mat' | 'bath';
  elevationM: number;
}

export interface RoomPropsState {
  ceilingLightOn: boolean;
  fanOn: boolean;
  lampOn: boolean;
  fridgeOpen: boolean;
  stoveActive: boolean;
  sinkActive: boolean;
  showerActive: boolean;
  doorOpen: boolean;
  monitorsActive: boolean;
  isDay: boolean;
  autoDayNight: boolean;
  outfitIndex: number;
}

export interface PulseEvent {
  id: number;
  x: number;
  z: number;
  startedAt: number;
}

export interface BrowserHistoryEntry {
  siteId: string;
  url: string;
  title: string;
  interest: InterestId;
  timeLabel: string;
}

export type ComputerApp = 'WEB' | 'DESIGN' | 'MEMORY';

export interface BikeState {
  x: number;
  z: number;
  rotY: number;
  speed: number;
}

export interface BrowserState {
  open: boolean;
  app: ComputerApp;
  activeSiteId: string;
  activeInterest: InterestId;
  searchQuery: string;
  pagesRead: number;
  history: BrowserHistoryEntry[];
}

export interface GameSnapshot {
  controlMode: ControlMode;
  cameraMode: CameraMode;
  roofMode: RoofMode;
  action: CharacterAction;
  nearbyStation: StationId | null;
  muted: boolean;
  voiceEnabled: boolean;
  speechText: string | null;
  isSpeaking: boolean;
  voice: VoiceTelemetry;
  showSightCone: boolean;
  dailyGoals: DailyGoalItem[];
  stats: CharacterStats;
  physics: PhysicsReadout;
  props: RoomPropsState;
  weather: TimeWeatherState;
  bike: BikeState;
  walletK: number;
  shopOpen: boolean;
  ownedUpgrades: OwnedUpgrades;
  inventory: Record<string, number>;
  mind: MindState;
  browser: BrowserState;
  designCore: StoredDesignCoreState;
  statusBanner: string | null;
}

/**
 * Lightweight pub-sub store for both high-frequency 3D refs (no React re-renders)
 * and low-frequency HUD snapshots.
 */
class GameStore {
  public controlMode: ControlMode = 'AUTO';
  public cameraMode: CameraMode = 'OVERHEAD';
  public roofMode: RoofMode = 'AUTO';
  public action: CharacterAction = 'IDLE';
  public nearbyStation: StationId | null = null;
  public muted = false;
  public voiceEnabled = true;
  public speechText: string | null = null;
  public isSpeaking = false;
  public voice: VoiceTelemetry = voiceEngine.getTelemetry();
  public showSightCone = false;
  public goals: Record<DailyGoalId, boolean> = {
    cook: false,
    pushups: false,
    browse: false,
    freshAir: false,
    audit: false,
    rideBike: false,
  };
  public weather: TimeWeatherState = weatherService.getSnapshot();
  public bike: BikeState = { x: -15.3, z: -4.0, rotY: 0, speed: 0 };
  public walletK = 850;
  public shopOpen = false;
  public ownedUpgrades: OwnedUpgrades = {
    umbrella: false,
    raincoat: false,
    bikeTune: false,
    solarUpgrade: false,
  };
  public inventory: Record<string, number> = {};
  private lastWeatherTickMs = 0;

  public stats: CharacterStats = {
    energy: 82,
    hunger: 76,
    fitness: 45,
    focus: 68,
    score: 0,
    steps: 0,
    pushups: 0,
  };

  public physics: PhysicsReadout = {
    grounded: true,
    speedMs: 0,
    vyMs: 0,
    surface: 'mat',
    elevationM: 0.024,
  };

  public props: RoomPropsState = {
    ceilingLightOn: true,
    fanOn: true,
    lampOn: true,
    fridgeOpen: false,
    stoveActive: false,
    sinkActive: false,
    showerActive: false,
    doorOpen: false,
    monitorsActive: true,
    isDay: true,
    autoDayNight: false,
    outfitIndex: 0,
  };

  public browser: BrowserState = {
    open: false,
    app: 'WEB',
    activeSiteId: WEB_PAGES[0].id,
    activeInterest: WEB_PAGES[0].interest,
    searchQuery: '',
    pagesRead: 0,
    history: [
      {
        siteId: WEB_PAGES[0].id,
        url: WEB_PAGES[0].url,
        title: WEB_PAGES[0].title,
        interest: WEB_PAGES[0].interest,
        timeLabel: '00:00',
      },
    ],
  };

  /** Direct character coordinates read by cameras & effects with zero React overhead */
  public characterPos = { x: 0.35, y: 0.024, z: -0.45, rotY: 0, headYaw: 0 };

  /** Active A* waypoints read directly by the 3D path preview renderer */
  public activePath: Array<{ x: number; z: number }> = [];

  /** Saved spawn coords loaded from localStorage if available */
  public savedSpawn: { x: number; z: number } | null = null;

  /** Queued command from quick action buttons or station clicks */
  public pendingCommand: { station: StationId; seq: number } | null = null;
  private cmdSeq = 0;

  /** Increment to tell Free Orbit camera to smoothly recenter on the character */
  public resetCameraSeq = 0;

  /** Increment to tell character controller to return to the center mat on reset */
  public resetPosSeq = 0;

  /** Pulse ring events consumed by 3D effect renderer */
  public pulseEvent: PulseEvent = { id: 0, x: 0, z: 0, startedAt: -100 };

  public statusBanner: string | null = null;
  private bannerTimer: number | null = null;

  private listeners = new Set<() => void>();
  private lastEmit = 0;
  private lastSave = 0;
  private dayTimer = 0;
  private static readonly STORAGE_KEY = 'lusaka_studio_state_v1';

  public designCore: StoredDesignCoreState = loadDesignCoreState();

  constructor() {
    this.loadProgress();
    this.weather = weatherService.getSnapshot();
    this.props.isDay = !this.weather.lightsNeeded;
    voiceEngine.subscribe((telemetry) => {
      this.speechText = telemetry.text;
      this.isSpeaking = telemetry.speaking;
      this.voice = telemetry;
      this.emit(true);
    });
    if (typeof window !== 'undefined') {
      void this.refreshLiveWeather();
      // Refresh real weather gently every 12 minutes
      window.setInterval(() => {
        void this.refreshLiveWeather();
      }, 12 * 60 * 1000);
    }
  }

  public getOutfitPalette(): OutfitPalette {
    return OUTFIT_PALETTES[this.props.outfitIndex % OUTFIT_PALETTES.length];
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getSnapshot(): GameSnapshot {
    return {
      controlMode: this.controlMode,
      cameraMode: this.cameraMode,
      roofMode: this.roofMode,
      action: this.action,
      nearbyStation: this.nearbyStation,
      muted: this.muted,
      voiceEnabled: this.voiceEnabled,
      speechText: this.speechText,
      isSpeaking: this.isSpeaking,
      voice: { ...this.voice },
      showSightCone: this.showSightCone,
      dailyGoals: (Object.keys(DAILY_GOAL_LABELS) as DailyGoalId[]).map((id) => ({
        id,
        label: DAILY_GOAL_LABELS[id],
        done: Boolean(this.goals[id]),
      })),
      stats: { ...this.stats },
      physics: { ...this.physics },
      props: { ...this.props },
      weather: { ...this.weather },
      bike: { ...this.bike },
      walletK: this.walletK,
      shopOpen: this.shopOpen,
      ownedUpgrades: { ...this.ownedUpgrades },
      inventory: { ...this.inventory },
      mind: characterMind.getSnapshot(),
      browser: {
        ...this.browser,
        history: [...this.browser.history],
      },
      designCore: {
        ...this.designCore,
        flaggedDefects: [...this.designCore.flaggedDefects],
        resolvedDefects: [...this.designCore.resolvedDefects],
        activeCapabilities: [...this.designCore.activeCapabilities],
        reports: [...this.designCore.reports],
      },
      statusBanner: this.statusBanner,
    };
  }

  public emit(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastEmit < 160) return;
    this.lastEmit = now;
    this.listeners.forEach((fn) => fn());
  }

  public setBanner(msg: string, durationMs = 2200): void {
    this.statusBanner = msg;
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
    }
    this.bannerTimer = window.setTimeout(() => {
      this.statusBanner = null;
      this.bannerTimer = null;
      this.emit(true);
    }, durationMs);
    this.emit(true);
  }

  public setControlMode(mode: ControlMode): void {
    this.controlMode = mode;
    this.setBanner(mode === 'MANUAL' ? 'Manual Control — Use WASD or Joystick' : 'Auto Mode — Exploring the room');
    this.saveProgress(true);
    this.emit(true);
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    const labels: Record<CameraMode, string> = {
      OVERHEAD: 'Camera: Overhead View',
      FOLLOW: 'Camera: Follow Character',
      FREE: 'Camera: Free Orbit',
    };
    this.setBanner(labels[mode], 1600);
    this.saveProgress(true);
    this.emit(true);
  }

  public cycleRoofMode(): RoofMode {
    const order: RoofMode[] = ['AUTO', 'ON', 'OFF'];
    const next = order[(order.indexOf(this.roofMode) + 1) % order.length];
    this.roofMode = next;
    const msg =
      next === 'ON'
        ? 'Full House Roof: ON (Exterior View)'
        : next === 'OFF'
          ? 'Cutaway Roof: OFF (Open Interior)'
          : 'Roof: Auto (Closes in Free Orbit)';
    this.setBanner(msg, 1800);
    this.saveProgress(true);
    this.emit(true);
    return next;
  }

  public completeGoal(id: DailyGoalId): boolean {
    if (this.goals[id]) return false;
    this.goals[id] = true;
    this.stats.score += 50;
    this.walletK += 120;
    const doneCount = Object.values(this.goals).filter(Boolean).length;
    const label = DAILY_GOAL_LABELS[id];
    this.setBanner(`Goal complete: ${label} (+50 pts · +K120 · ${doneCount}/6)`, 2800);
    voiceEngine.speak(
      doneCount === 6
        ? 'All six daily goals completed. This simulated life feels genuinely well lived today.'
        : `Nice. Goal checked off: ${label}.`,
      { priority: false, cooldownMs: 2500, register: this.getVocalRegister() }
    );
    this.saveProgress(true);
    this.emit(true);
    return true;
  }

  public startBikeRide(): void {
    if (this.action === 'RIDING_BIKE') return;
    this.browser.open = false;
    this.pendingCommand = null;
    this.activePath = [];
    this.action = 'RIDING_BIKE';
    this.controlMode = 'MANUAL';
    this.bike.x = -15.3;
    this.bike.z = -3.8;
    this.bike.rotY = 0;
    this.bike.speed = 0;
    this.characterPos.x = this.bike.x;
    this.characterPos.y = 0;
    this.characterPos.z = this.bike.z;
    this.characterPos.rotY = this.bike.rotY;
    if (this.cameraMode !== 'FREE') {
      this.cameraMode = 'FOLLOW';
    }
    soundEngine.playBikeBell();
    this.setBanner('Riding Bicycle — W/S pedal · A/D steer · Space bell · K dismount', 3200);
    voiceEngine.speak('Taking the bike out on the street. Feels good to get some air.', {
      priority: false,
      cooldownMs: 4000,
      register: 'PROJECTED',
    });
    this.completeGoal('rideBike');
    this.emit(true);
  }

  public stopBikeRide(): void {
    if (this.action !== 'RIDING_BIKE') return;
    this.action = 'IDLE';
    this.bike.speed = 0;
    this.characterPos.x = -3.45;
    this.characterPos.y = 0;
    this.characterPos.z = -0.78;
    this.characterPos.rotY = Math.PI / 2;
    this.cameraMode = 'OVERHEAD';
    this.resetPosSeq += 1;
    soundEngine.playUiClick(520);
    this.setBanner('Parked bicycle and returned to studio', 1900);
    voiceEngine.speak('Back inside. Good ride along the avenue.', {
      priority: false,
      cooldownMs: 4000,
      register: 'CALM',
    });
    this.emit(true);
  }

  public toggleBikeRide(): void {
    if (this.action === 'RIDING_BIKE') {
      this.stopBikeRide();
    } else {
      this.startBikeRide();
    }
  }

  public async refreshLiveWeather(): Promise<void> {
    const next = await weatherService.fetchLiveWeather();
    this.weather = { ...next };
    this.props.isDay = !this.weather.lightsNeeded;
    soundEngine.setRaining(this.weather.isRaining);
    this.emit(true);
  }

  public tickRealTimeWeather(): void {
    const now = performance.now();
    if (now - this.lastWeatherTickMs < 1000) return;
    this.lastWeatherTickMs = now;
    const changed = weatherService.tickClock();
    this.weather = weatherService.getSnapshot();
    const shouldBeDay = !this.weather.lightsNeeded;
    if (this.props.isDay !== shouldBeDay && !this.props.autoDayNight) {
      this.props.isDay = shouldBeDay;
      if (!shouldBeDay) this.props.lampOn = true;
    }
    soundEngine.setRaining(this.weather.isRaining);
    if (changed) {
      this.emit(true);
    }
  }

  public setTimeMode(mode: 'LIVE' | 'CUSTOM', hour?: number): void {
    weatherService.setTimeMode(mode, hour);
    this.weather = weatherService.getSnapshot();
    this.props.isDay = !this.weather.lightsNeeded;
    if (!this.props.isDay) this.props.lampOn = true;
    this.setBanner(
      mode === 'LIVE'
        ? `Real-time clock: ${this.weather.timeLabel} (${this.weather.dayPhase})`
        : `Time preview: ${this.weather.timeLabel} (${this.weather.dayPhase})`,
      2000
    );
    this.emit(true);
  }

  public setWeatherOverride(override: 'LIVE' | WeatherCondition): void {
    weatherService.setWeatherOverride(override);
    this.weather = weatherService.getSnapshot();
    this.props.isDay = !this.weather.lightsNeeded;
    soundEngine.setRaining(this.weather.isRaining);
    this.setBanner(
      override === 'LIVE'
        ? `Live Weather: ${this.weather.conditionLabel} ${this.weather.temperatureC}°C`
        : `Weather Preview: ${this.weather.conditionLabel}`,
      2000
    );
    this.emit(true);
  }

  public openShop(): void {
    this.browser.open = false;
    this.shopOpen = true;
    soundEngine.playUiClick(640);
    this.emit(true);
  }

  public closeShop(): void {
    if (!this.shopOpen) return;
    this.shopOpen = false;
    soundEngine.playUiClick(460);
    this.emit(true);
  }

  public earnKwacha(amount: number): void {
    this.walletK += Math.max(0, Math.round(amount));
    this.saveProgress(false);
    this.emit(true);
  }

  public buyShopItem(itemId: string): { ok: boolean; message: string } {
    const item = SHOP_ITEM_MAP[itemId];
    if (!item) return { ok: false, message: 'Item not found.' };
    if (!item.repeatable && item.unlockKey && this.ownedUpgrades[item.unlockKey]) {
      return { ok: false, message: `${item.name} is already owned.` };
    }
    if (this.walletK < item.priceK) {
      soundEngine.playWallBump(false);
      this.setBanner(`Need K${item.priceK - this.walletK} more for ${item.name}`, 2000);
      return { ok: false, message: `Not enough Kwacha (need K${item.priceK}).` };
    }

    this.walletK -= item.priceK;
    this.inventory[item.id] = (this.inventory[item.id] ?? 0) + 1;
    if (item.unlockKey) {
      this.ownedUpgrades[item.unlockKey] = true;
    }
    if (item.energyDelta) this.stats.energy = Math.min(100, this.stats.energy + item.energyDelta);
    if (item.hungerDelta) this.stats.hunger = Math.min(100, this.stats.hunger + item.hungerDelta);
    if (item.focusDelta) this.stats.focus = Math.min(100, this.stats.focus + item.focusDelta);
    if (item.fitnessDelta) this.stats.fitness = Math.min(100, this.stats.fitness + item.fitnessDelta);
    if (item.scoreDelta) this.stats.score += item.scoreDelta;

    if (item.id === 'barber_cut') {
      characterMind.grantInsight('WISDOM', 1.6, 'Feeling sharp after a fresh barbershop trim.', 0);
    } else if (item.id === 'data_bundle') {
      this.browseNextForInterest(undefined, 0, false);
      characterMind.grantInsight('INTELLIGENCE', 1.8, 'Picked up high-speed data bundle at Lusaka Mart.', 0);
    } else if (item.id === 'solar_service') {
      characterMind.grantInsight('WISDOM', 2.4, 'Studio solar panels tuned to peak efficiency.', 0);
    } else {
      characterMind.grantInsight('SENSE', 1.1, `Bought ${item.name} at Lusaka Mart.`, 0);
    }

    soundEngine.playGoalChime();
    this.setBanner(`Bought ${item.name} (-K${item.priceK})`, 2400);
    voiceEngine.speak(
      item.id === 'umbrella'
        ? 'Got myself an umbrella. Ready for the rain now.'
        : item.id === 'raincoat'
          ? 'Picked up a proper waterproof raincoat. Bring on the showers.'
          : item.id === 'bike_tuneup'
            ? 'Bike tuned up nicely. Feels quicker already.'
            : `Picked up ${item.name}. Good to support the local shop.`,
      { cooldownMs: 2500, register: 'CALM' }
    );
    this.saveProgress(true);
    this.emit(true);
    return { ok: true, message: `Purchased ${item.name}!` };
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    voiceEngine.setMuted(muted);
    this.emit(true);
  }

  public toggleVoice(): void {
    this.voiceEnabled = voiceEngine.toggleEnabled();
    this.setBanner(this.voiceEnabled ? 'Character Voice On' : 'Character Voice Muted', 1500);
    this.emit(true);
  }

  public getVocalRegister(): VocalRegister {
    if (this.action === 'SLEEPING' || (!this.props.isDay && !this.props.ceilingLightOn)) {
      return 'HUSHED';
    }
    if (this.action === 'PUSHUPS' || this.action === 'JUMPING') return 'EXERTION';
    if (this.action === 'SHOWERING' || this.action === 'COOKING') return 'PROJECTED';
    if (this.action === 'SITTING' || this.action === 'BROWSING') return 'FOCUSED';
    return 'CALM';
  }

  public speakCurrentThought(): void {
    voiceEngine.unlock();
    const thought = characterMind.currentThought;
    voiceEngine.speak(thought, {
      priority: true,
      cooldownMs: 0,
      register: this.getVocalRegister(),
    });
  }

  public runVoiceCheck(): void {
    voiceEngine.runVoiceCheck();
    this.voice = voiceEngine.getTelemetry();
    const modeLabel =
      this.voice.protocolMode === 'MALE_LOCKED'
        ? `Male Locked: ${this.voice.activeVoiceName}`
        : this.voice.protocolMode === 'BARITONE_GUARDED'
          ? `Baritone Guarded: ${this.voice.activeVoiceName}`
          : 'Female Voice Blocked — Captions Only';
    this.setBanner(modeLabel, 2200);
    this.emit(true);
  }

  public cycleSafeVoice(): void {
    const label = voiceEngine.cycleSafeVoice();
    this.voice = voiceEngine.getTelemetry();
    this.setBanner(`Voice: ${label}`, 1800);
    this.emit(true);
  }

  public adjustBaritone(delta: number): void {
    voiceEngine.adjustBaritone(delta);
    this.voice = voiceEngine.getTelemetry();
    this.emit(true);
  }

  public toggleSightCone(): void {
    this.showSightCone = !this.showSightCone;
    this.setBanner(
      this.showSightCone ? 'Vision & Awareness Cone On' : 'Vision Cone Hidden',
      1500
    );
    this.saveProgress(true);
    this.emit(true);
  }

  public toggleDayNight(): void {
    this.props.isDay = !this.props.isDay;
    this.props.lampOn = !this.props.isDay || this.props.lampOn;
    this.dayTimer = 0;
    this.setBanner(this.props.isDay ? 'Daylight Mode' : 'Evening Mode — Warm Lamp On', 1800);
    this.saveProgress(true);
    this.emit(true);
  }

  public toggleAutoDayNight(): void {
    this.props.autoDayNight = !this.props.autoDayNight;
    this.dayTimer = 0;
    this.setBanner(
      this.props.autoDayNight ? 'Gentle Day–Night Cycle On' : 'Day–Night Cycle Paused',
      1800
    );
    this.saveProgress(true);
    this.emit(true);
  }

  public tickDayCycle(dt: number): void {
    if (!this.props.autoDayNight) return;
    this.dayTimer += dt;
    // Gentle 90-second half-day cycle (~3 min full day/evening loop)
    if (this.dayTimer >= 90) {
      this.dayTimer = 0;
      this.props.isDay = !this.props.isDay;
      if (!this.props.isDay) {
        this.props.lampOn = true;
        this.setBanner('Evening arrived — Warm Lamp On', 2200);
      } else {
        this.setBanner('Morning sunlight in the studio', 2200);
      }
      this.saveProgress(true);
      this.emit(true);
    }
  }

  public toggleLights(): void {
    this.props.ceilingLightOn = !this.props.ceilingLightOn;
    this.props.fanOn = this.props.ceilingLightOn;
    this.setBanner(this.props.ceilingLightOn ? 'Room Lights & Fan On' : 'Room Lights Dimmed', 1600);
    this.saveProgress(true);
    this.emit(true);
  }

  public toggleLamp(): void {
    this.props.lampOn = !this.props.lampOn;
    this.setBanner(this.props.lampOn ? 'Bedside Lamp On' : 'Bedside Lamp Off', 1400);
    this.saveProgress(true);
    this.emit(true);
  }

  public toggleDoor(): void {
    this.props.doorOpen = !this.props.doorOpen;
    this.setBanner(this.props.doorOpen ? 'Front Door Open — Fresh Air' : 'Front Door Closed', 1500);
    if (this.props.doorOpen) {
      this.completeGoal('freshAir');
    }
    this.emit(true);
  }

  public cycleOutfit(): OutfitPalette {
    this.props.outfitIndex = (this.props.outfitIndex + 1) % OUTFIT_PALETTES.length;
    const palette = this.getOutfitPalette();
    this.setBanner(`Outfit: ${palette.name}`, 1600);
    this.saveProgress(true);
    this.emit(true);
    return palette;
  }

  public getActiveWebPage(): WebPage {
    return getWebPageById(this.browser.activeSiteId);
  }

  public openBrowser(interestId?: InterestId, app?: ComputerApp): void {
    this.browser.open = true;
    if (app) this.browser.app = app;
    this.props.monitorsActive = true;
    if (interestId) {
      this.browser.app = 'WEB';
      const pages = getPagesForInterest(interestId);
      if (pages.length > 0) {
        this.browseSite(pages[0].id, false);
      }
    }
    this.emit(true);
  }

  public setComputerApp(app: ComputerApp): void {
    this.browser.app = app;
    this.browser.open = true;
    this.props.monitorsActive = true;
    this.emit(true);
  }

  public closeBrowser(): void {
    if (!this.browser.open) return;
    this.browser.open = false;
    this.emit(true);
  }

  public setDesignProject(name: string): void {
    this.designCore.activeProject = name;
    saveDesignCoreState(this.designCore);
    this.emit(true);
  }

  public setDesignWorkflowStep(step: WorkflowStep): void {
    this.designCore.workflowStep = step;
    saveDesignCoreState(this.designCore);
    this.setBanner(`Design Core stage: ${step}`, 1600);
    this.emit(true);
  }

  /** Cycles a defect rule: Clear -> Flagged -> Resolved -> Clear */
  public toggleDesignDefect(categoryId: string, index: number): 'clear' | 'flagged' | 'resolved' {
    const key = `${categoryId}::${index}`;
    const isFlagged = this.designCore.flaggedDefects.includes(key);
    const isResolved = this.designCore.resolvedDefects.includes(key);
    let next: 'clear' | 'flagged' | 'resolved' = 'flagged';

    if (!isFlagged && !isResolved) {
      this.designCore.flaggedDefects.push(key);
      next = 'flagged';
    } else if (isFlagged && !isResolved) {
      this.designCore.resolvedDefects.push(key);
      this.stats.score += 4;
      next = 'resolved';
    } else {
      this.designCore.flaggedDefects = this.designCore.flaggedDefects.filter((k) => k !== key);
      this.designCore.resolvedDefects = this.designCore.resolvedDefects.filter((k) => k !== key);
      next = 'clear';
    }
    saveDesignCoreState(this.designCore);
    this.emit(true);
    return next;
  }

  public toggleDesignCapability(cap: string): void {
    if (this.designCore.activeCapabilities.includes(cap)) {
      this.designCore.activeCapabilities = this.designCore.activeCapabilities.filter((c) => c !== cap);
    } else {
      this.designCore.activeCapabilities.push(cap);
    }
    saveDesignCoreState(this.designCore);
    this.emit(true);
  }

  public setDesignNotes(notes: string): void {
    this.designCore.notes = notes;
    saveDesignCoreState(this.designCore);
    this.emit(true);
  }

  public saveDesignReport(): SavedQAReport {
    const { stageScores, overallScore, classification } = computeStageScores(this.designCore, {
      lightLevel: characterMind.lightLevel,
      harmony: characterMind.harmony,
    });
    const resolvedSet = new Set(this.designCore.resolvedDefects);
    const activeFlags = this.designCore.flaggedDefects.filter((k) => !resolvedSet.has(k)).length;
    const report: SavedQAReport = {
      id: `qa-${Date.now()}`,
      projectName: this.designCore.activeProject.trim() || 'Untitled Design Audit',
      createdAt: new Date().toISOString(),
      overallScore,
      classification: classification.label,
      workflowStep: this.designCore.workflowStep,
      flaggedDefectCount: activeFlags,
      resolvedDefectCount: this.designCore.resolvedDefects.length,
      stageScores,
      notes: this.designCore.notes.trim(),
    };
    this.designCore.reports.unshift(report);
    if (this.designCore.reports.length > 20) this.designCore.reports.length = 20;
    this.stats.score += 12;
    characterMind.grantInsight(
      'INTELLIGENCE',
      1.6,
      `Saved Design QA report: ${overallScore}/100 (${classification.label})`,
      0
    );
    saveDesignCoreState(this.designCore);
    this.setBanner(`QA Report Saved — ${overallScore}/100 (${classification.label})`, 2400);
    this.emit(true);
    return report;
  }

  public deleteDesignReport(id: string): void {
    this.designCore.reports = this.designCore.reports.filter((r) => r.id !== id);
    saveDesignCoreState(this.designCore);
    this.emit(true);
  }

  public runLiveStudioAudit(): SavedQAReport {
    const { nextState, report } = runAutomatedStudioAudit(this.designCore, {
      lightLevel: characterMind.lightLevel,
      harmony: characterMind.harmony,
      ceilingLightOn: this.props.ceilingLightOn,
      isDay: this.props.isDay,
    });
    this.designCore = nextState;
    saveDesignCoreState(this.designCore);
    this.stats.score += 15;
    characterMind.grantInsight(
      'INTELLIGENCE',
      2.0,
      `Studio QA Audit: ${report.overallScore}/100 (${report.classification})`,
      0
    );
    this.setBanner(
      report.flaggedDefectCount > 0
        ? `Live Audit: ${report.overallScore}/100 · ${report.flaggedDefectCount} lighting tip`
        : `Live Audit Approved — ${report.overallScore}/100 (${report.classification})`,
      2600
    );
    this.completeGoal('audit');
    this.emit(true);
    return report;
  }

  public resetDesignAudit(): void {
    this.designCore.flaggedDefects = [];
    this.designCore.resolvedDefects = [];
    this.designCore.workflowStep = 'DETECT';
    saveDesignCoreState(this.designCore);
    this.setBanner('Active QA audit cleared (saved reports kept)', 1800);
    this.emit(true);
  }

  public exportDesignCoreJson(): void {
    try {
      const payload = {
        ...this.designCore,
        liveScore: computeStageScores(this.designCore, {
          lightLevel: characterMind.lightLevel,
          harmony: characterMind.harmony,
        }),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `warmablon-design-qa-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.setBanner('Exported Design Core JSON from computer', 2000);
    } catch {
      this.setBanner('Could not export file in this browser', 2000);
    }
  }

  public browseSite(siteId: string, showBanner = true, elapsedSec = 0): WebPage {
    const page = getWebPageById(siteId);
    const changed = this.browser.activeSiteId !== page.id;
    this.browser.activeSiteId = page.id;
    this.browser.activeInterest = page.interest;
    this.props.monitorsActive = true;

    const total = Math.max(0, Math.floor(elapsedSec));
    const timeLabel = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

    if (changed || this.browser.history.length === 0 || this.browser.history[0].siteId !== page.id) {
      this.browser.pagesRead += 1;
      this.browser.history.unshift({
        siteId: page.id,
        url: page.url,
        title: page.title,
        interest: page.interest,
        timeLabel,
      });
      if (this.browser.history.length > 10) this.browser.history.length = 10;

      this.stats.focus = Math.min(100, this.stats.focus + 3.5);
      this.stats.score += 6;
      characterMind.grantInsight(
        'INTELLIGENCE',
        1.1,
        `Browsing ${page.domain}: ${page.title}`,
        elapsedSec
      );
      characterMind.boostInterest(page.interest, 3.2);
      if (showBanner) {
        this.setBanner(`Browsing ${page.domain} (${INTERESTS[page.interest].shortLabel})`, 2200);
      }
      this.completeGoal('browse');
      this.saveProgress(false);
    }
    this.emit(true);
    return page;
  }

  public browseNextForInterest(interestId?: InterestId, elapsedSec = 0, showBanner = false): WebPage {
    const targetInterest = interestId ?? characterMind.pickInterestForBrowsing(this.browser.activeInterest);
    const pages = getPagesForInterest(targetInterest);
    const pool = pages.length > 0 ? pages : WEB_PAGES;
    const other = pool.filter((p) => p.id !== this.browser.activeSiteId);
    const chosen = other.length > 0 ? other[Math.floor(Math.random() * other.length)] : pool[0];
    return this.browseSite(chosen.id, showBanner, elapsedSec);
  }

  public browseSearch(query: string, elapsedSec = 0): WebPage[] {
    this.browser.searchQuery = query;
    const hits = searchWebPages(query);
    if (hits.length > 0) {
      this.browseSite(hits[0].id, true, elapsedSec);
    } else {
      this.emit(true);
    }
    return hits;
  }

  public toggleFavoriteInterest(interestId: InterestId): void {
    const isFav = characterMind.toggleFavoriteInterest(interestId);
    const label = INTERESTS[interestId].shortLabel;
    this.setBanner(isFav ? `Starred interest: ${label}` : `Removed favorite: ${label}`, 1500);
    this.saveProgress(true);
    this.emit(true);
  }

  public commandStation(station: StationId): void {
    this.cmdSeq += 1;
    this.pendingCommand = { station, seq: this.cmdSeq };
    this.emit(true);
  }

  public clearPendingCommand(): void {
    if (this.pendingCommand !== null) {
      this.pendingCommand = null;
      this.activePath = [];
      this.emit(true);
    }
  }

  public requestCameraReset(): void {
    this.resetCameraSeq += 1;
    this.setBanner('Camera centered on character', 1200);
    this.emit(true);
  }

  public triggerPulse(x: number, z: number, elapsedSec: number): void {
    this.pulseEvent = {
      id: this.pulseEvent.id + 1,
      x,
      z,
      startedAt: elapsedSec,
    };
    this.stats.score += 10;
    this.emit(true);
  }

  public addStep(): void {
    this.stats.steps += 1;
    if (this.stats.steps % 5 === 0) {
      this.stats.score += 2;
      this.emit();
    }
  }

  public addPushup(): void {
    this.stats.pushups += 1;
    this.stats.fitness = Math.min(100, this.stats.fitness + 4);
    this.stats.energy = Math.max(10, this.stats.energy - 1.5);
    this.stats.score += 15;
    if (this.stats.pushups % 5 === 0) {
      this.walletK += 25;
      this.setBanner(`5 reps bonus! +K25`, 1400);
    }
    if (this.stats.pushups >= 5) {
      this.completeGoal('pushups');
    }
    this.emit(true);
  }

  public applyActivityTick(action: CharacterAction, dt: number): void {
    const s = this.stats;
    if (action === 'SLEEPING') {
      s.energy = Math.min(100, s.energy + dt * 9);
    } else if (action === 'SITTING') {
      s.focus = Math.min(100, s.focus + dt * 6);
      s.energy = Math.max(10, s.energy - dt * 0.6);
    } else if (action === 'BROWSING') {
      s.focus = Math.min(100, s.focus + dt * 5.2);
      s.energy = Math.max(10, s.energy - dt * 0.35);
    } else if (action === 'COOKING') {
      s.hunger = Math.min(100, s.hunger + dt * 4.5);
      s.energy = Math.max(10, s.energy - dt * 0.4);
      this.completeGoal('cook');
    } else if (action === 'EATING') {
      s.hunger = Math.min(100, s.hunger + dt * 11);
      s.energy = Math.min(100, s.energy + dt * 2.5);
    } else if (action === 'WASHING') {
      s.focus = Math.min(100, s.focus + dt * 5);
      s.energy = Math.min(100, s.energy + dt * 2);
    } else if (action === 'OPENING_FRIDGE') {
      s.hunger = Math.min(100, s.hunger + dt * 8);
    } else if (action === 'SHOWERING') {
      s.energy = Math.min(100, s.energy + dt * 4.5);
      s.focus = Math.min(100, s.focus + dt * 4);
    } else if (action === 'WALKING') {
      s.energy = Math.max(10, s.energy - dt * 0.25);
      s.hunger = Math.max(10, s.hunger - dt * 0.25);
    } else {
      s.hunger = Math.max(10, s.hunger - dt * 0.08);
    }
  }

  public followWisestAdvice(elapsedSec: number): void {
    const rec = characterMind.chooseNextStation(
      this.characterPos.x,
      this.characterPos.z,
      this.stats,
      this.props,
      elapsedSec
    );
    characterMind.grantInsight('WISDOM', 2.2, `Chose wisely: ${rec.reason}`, elapsedSec);
    this.setBanner(`Wise Choice — ${rec.reason}`, 2800);
    this.commandStation(rec.station);
  }

  public saveProgress(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastSave < 4000) return;
    this.lastSave = now;
    try {
      const payload = {
        controlMode: this.controlMode,
        cameraMode: this.cameraMode,
        roofMode: this.roofMode,
        showSightCone: this.showSightCone,
        goals: { ...this.goals },
        walletK: this.walletK,
        ownedUpgrades: { ...this.ownedUpgrades },
        inventory: { ...this.inventory },
        pos: {
          x: Math.round(this.characterPos.x * 100) / 100,
          z: Math.round(this.characterPos.z * 100) / 100,
        },
        stats: {
          energy: Math.round(this.stats.energy * 10) / 10,
          hunger: Math.round(this.stats.hunger * 10) / 10,
          fitness: Math.round(this.stats.fitness * 10) / 10,
          focus: Math.round(this.stats.focus * 10) / 10,
          score: this.stats.score,
          steps: this.stats.steps,
          pushups: this.stats.pushups,
        },
        props: {
          isDay: this.props.isDay,
          ceilingLightOn: this.props.ceilingLightOn,
          lampOn: this.props.lampOn,
          autoDayNight: this.props.autoDayNight,
          outfitIndex: this.props.outfitIndex,
        },
        mind: characterMind.serialize(),
        browser: {
          activeSiteId: this.browser.activeSiteId,
          pagesRead: this.browser.pagesRead,
          history: this.browser.history.slice(0, 8),
        },
      };
      window.localStorage.setItem(GameStore.STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or sandbox restrictions safely
    }
  }

  private loadProgress(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(GameStore.STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data?.controlMode === 'AUTO' || data?.controlMode === 'MANUAL') {
        this.controlMode = data.controlMode;
      }
      if (data?.cameraMode === 'OVERHEAD' || data?.cameraMode === 'FOLLOW' || data?.cameraMode === 'FREE') {
        this.cameraMode = data.cameraMode;
      }
      if (data?.roofMode === 'AUTO' || data?.roofMode === 'ON' || data?.roofMode === 'OFF') {
        this.roofMode = data.roofMode;
      }
      if (data?.goals && typeof data.goals === 'object') {
        (Object.keys(DAILY_GOAL_LABELS) as DailyGoalId[]).forEach((id) => {
          if (typeof data.goals[id] === 'boolean') this.goals[id] = data.goals[id];
        });
      }
      if (typeof data?.walletK === 'number' && Number.isFinite(data.walletK)) {
        this.walletK = Math.max(0, Math.round(data.walletK));
      }
      if (data?.ownedUpgrades && typeof data.ownedUpgrades === 'object') {
        this.ownedUpgrades.umbrella = Boolean(data.ownedUpgrades.umbrella);
        this.ownedUpgrades.raincoat = Boolean(data.ownedUpgrades.raincoat);
        this.ownedUpgrades.bikeTune = Boolean(data.ownedUpgrades.bikeTune);
        this.ownedUpgrades.solarUpgrade = Boolean(data.ownedUpgrades.solarUpgrade);
      }
      if (data?.inventory && typeof data.inventory === 'object') {
        const cleanInv: Record<string, number> = {};
        for (const [k, v] of Object.entries(data.inventory)) {
          if (typeof v === 'number' && v > 0) cleanInv[k] = Math.floor(v);
        }
        this.inventory = cleanInv;
      }
      if (typeof data?.showSightCone === 'boolean') {
        this.showSightCone = data.showSightCone;
      }
      if (data?.pos && typeof data.pos.x === 'number' && typeof data.pos.z === 'number') {
        if (Math.abs(data.pos.x) <= 3.9 && Math.abs(data.pos.z) <= 3.5) {
          this.savedSpawn = { x: data.pos.x, z: data.pos.z };
        }
      }
      if (data?.stats && typeof data.stats === 'object') {
        const s = data.stats;
        if (typeof s.energy === 'number') this.stats.energy = Math.max(10, Math.min(100, s.energy));
        if (typeof s.hunger === 'number') this.stats.hunger = Math.max(10, Math.min(100, s.hunger));
        if (typeof s.fitness === 'number') this.stats.fitness = Math.max(0, Math.min(100, s.fitness));
        if (typeof s.focus === 'number') this.stats.focus = Math.max(0, Math.min(100, s.focus));
        if (typeof s.score === 'number') this.stats.score = Math.max(0, Math.floor(s.score));
        if (typeof s.steps === 'number') this.stats.steps = Math.max(0, Math.floor(s.steps));
        if (typeof s.pushups === 'number') this.stats.pushups = Math.max(0, Math.floor(s.pushups));
      }
      if (data?.props && typeof data.props === 'object') {
        const p = data.props;
        if (typeof p.isDay === 'boolean') this.props.isDay = p.isDay;
        if (typeof p.ceilingLightOn === 'boolean') {
          this.props.ceilingLightOn = p.ceilingLightOn;
          this.props.fanOn = p.ceilingLightOn;
        }
        if (typeof p.lampOn === 'boolean') this.props.lampOn = p.lampOn;
        if (typeof p.autoDayNight === 'boolean') this.props.autoDayNight = p.autoDayNight;
        if (typeof p.outfitIndex === 'number') {
          this.props.outfitIndex = Math.max(0, Math.floor(p.outfitIndex) % OUTFIT_PALETTES.length);
        }
      }
      if (data?.mind && typeof data.mind === 'object') {
        characterMind.hydrate(data.mind);
      }
      if (data?.browser && typeof data.browser === 'object') {
        const br = data.browser;
        if (typeof br.activeSiteId === 'string') {
          const page = getWebPageById(br.activeSiteId);
          this.browser.activeSiteId = page.id;
          this.browser.activeInterest = page.interest;
        }
        if (typeof br.pagesRead === 'number') {
          this.browser.pagesRead = Math.max(0, Math.floor(br.pagesRead));
        }
        if (Array.isArray(br.history) && br.history.length > 0) {
          this.browser.history = br.history
            .filter((h: unknown): h is BrowserHistoryEntry =>
              Boolean(
                h &&
                  typeof h === 'object' &&
                  typeof (h as BrowserHistoryEntry).siteId === 'string' &&
                  typeof (h as BrowserHistoryEntry).title === 'string'
              )
            )
            .slice(0, 10);
        }
      }
    } catch {
      // Ignore malformed stored payloads safely
    }
  }

  public resetProgress(): void {
    this.stats = {
      energy: 82,
      hunger: 76,
      fitness: 45,
      focus: 68,
      score: 0,
      steps: 0,
      pushups: 0,
    };
    this.props.isDay = true;
    this.props.ceilingLightOn = true;
    this.props.fanOn = true;
    this.props.lampOn = true;
    this.props.autoDayNight = false;
    this.props.monitorsActive = true;
    this.props.doorOpen = false;
    this.props.sinkActive = false;
    this.props.fridgeOpen = false;
    this.props.stoveActive = false;
    this.props.showerActive = false;
    this.props.outfitIndex = 0;
    this.controlMode = 'AUTO';
    this.roofMode = 'AUTO';
    this.showSightCone = false;
    this.goals = {
      cook: false,
      pushups: false,
      browse: false,
      freshAir: false,
      audit: false,
      rideBike: false,
    };
    this.walletK = 850;
    this.shopOpen = false;
    this.ownedUpgrades = {
      umbrella: false,
      raincoat: false,
      bikeTune: false,
      solarUpgrade: false,
    };
    this.inventory = {};
    this.pendingCommand = null;
    this.activePath = [];
    this.savedSpawn = null;
    this.resetPosSeq += 1;
    this.browser = {
      open: false,
      app: 'WEB',
      activeSiteId: WEB_PAGES[0].id,
      activeInterest: WEB_PAGES[0].interest,
      searchQuery: '',
      pagesRead: 0,
      history: [
        {
          siteId: WEB_PAGES[0].id,
          url: WEB_PAGES[0].url,
          title: WEB_PAGES[0].title,
          interest: WEB_PAGES[0].interest,
          timeLabel: '00:00',
        },
      ],
    };
    characterMind.reset();
    try {
      window.localStorage.removeItem(GameStore.STORAGE_KEY);
    } catch {
      // Ignore
    }
    this.setBanner('Progress reset — Fresh studio start', 2000);
    this.emit(true);
  }
}

export const gameStore = new GameStore();
