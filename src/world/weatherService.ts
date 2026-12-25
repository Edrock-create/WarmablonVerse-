/**
 * Real-time local clock & live weather service (Lusaka, Zambia) via Open-Meteo.
 * Zero API key required; gracefully falls back to calm seasonal conditions if offline.
 */

export type WeatherCondition = 'CLEAR' | 'PARTLY_CLOUDY' | 'OVERCAST' | 'RAIN' | 'WINDY';
export type DayPhase = 'DAWN' | 'DAY' | 'GOLDEN' | 'DUSK' | 'NIGHT';

export interface TimeWeatherState {
  source: 'LIVE' | 'FALLBACK';
  locationLabel: string;
  timeMode: 'LIVE' | 'CUSTOM';
  customHour: number; // 0..23.99 when timeMode === 'CUSTOM'
  weatherOverride: 'LIVE' | WeatherCondition;
  // Computed live readouts
  hourFloat: number; // 0..24
  timeLabel: string; // e.g. "14:25"
  dayPhase: DayPhase;
  sunFactor: number; // 0 (night) .. 1 (midday)
  sunElevationRad: number;
  lightsNeeded: boolean;
  liveCondition: WeatherCondition;
  condition: WeatherCondition;
  conditionLabel: string;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  cloudCoverPct: number;
  isRaining: boolean;
  lastUpdatedLabel: string;
}

const LUSAKA_LAT = -15.3875;
const LUSAKA_LON = 28.3228;
const STORAGE_KEY = 'lusaka_time_weather_v1';

const CONDITION_LABELS: Record<WeatherCondition, string> = {
  CLEAR: 'Clear',
  PARTLY_CLOUDY: 'Partly Cloudy',
  OVERCAST: 'Overcast',
  RAIN: 'Rainy',
  WINDY: 'Windy',
};

function mapWmoToCondition(wmo: number, windKmh: number, cloudPct: number): WeatherCondition {
  // Rain / drizzle / showers / thunderstorm WMO codes
  if ((wmo >= 51 && wmo <= 67) || (wmo >= 80 && wmo <= 82) || (wmo >= 95 && wmo <= 99)) {
    return 'RAIN';
  }
  if (windKmh >= 24) return 'WINDY';
  if (wmo === 3 || cloudPct >= 78) return 'OVERCAST';
  if (wmo === 1 || wmo === 2 || cloudPct >= 28) return 'PARTLY_CLOUDY';
  return 'CLEAR';
}

export function computeSolarFromHour(hourFloat: number): {
  dayPhase: DayPhase;
  sunFactor: number;
  sunElevationRad: number;
  lightsNeeded: boolean;
} {
  // Sunrise ~06:00, solar noon ~12:30, sunset ~18:30
  const phase = ((hourFloat - 6) / 12.5) * Math.PI;
  const rawSin = Math.sin(phase);
  const sunElevationRad = Math.max(-0.55, Math.min(1.22, rawSin * 1.15));
  const sunFactor = Math.max(0, Math.min(1, (rawSin + 0.12) / 1.12));

  let dayPhase: DayPhase = 'NIGHT';
  if (hourFloat >= 5.2 && hourFloat < 7.2) dayPhase = 'DAWN';
  else if (hourFloat >= 7.2 && hourFloat < 16.5) dayPhase = 'DAY';
  else if (hourFloat >= 16.5 && hourFloat < 18.4) dayPhase = 'GOLDEN';
  else if (hourFloat >= 18.4 && hourFloat < 19.7) dayPhase = 'DUSK';
  else dayPhase = 'NIGHT';

  const lightsNeeded = hourFloat < 6.4 || hourFloat >= 17.8;
  return { dayPhase, sunFactor, sunElevationRad, lightsNeeded };
}

function formatClock(hourFloat: number): string {
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const h = Math.floor(wrapped);
  const m = Math.floor((wrapped - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export class WeatherService {
  public state: TimeWeatherState;
  private fetching = false;

  constructor() {
    const now = new Date();
    const h = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    const solar = computeSolarFromHour(h);

    this.state = {
      source: 'FALLBACK',
      locationLabel: 'Lusaka, ZM',
      timeMode: 'LIVE',
      customHour: 11.5,
      weatherOverride: 'LIVE',
      hourFloat: h,
      timeLabel: formatClock(h),
      ...solar,
      liveCondition: 'PARTLY_CLOUDY',
      condition: 'PARTLY_CLOUDY',
      conditionLabel: 'Partly Cloudy',
      temperatureC: 24,
      humidityPct: 52,
      windKmh: 9,
      cloudCoverPct: 34,
      isRaining: false,
      lastUpdatedLabel: formatClock(h),
    };

    this.loadPrefs();
    this.tickClock();
  }

  private loadPrefs(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p?.timeMode === 'LIVE' || p?.timeMode === 'CUSTOM') this.state.timeMode = p.timeMode;
      if (typeof p?.customHour === 'number') this.state.customHour = ((p.customHour % 24) + 24) % 24;
      if (
        p?.weatherOverride === 'LIVE' ||
        p?.weatherOverride === 'CLEAR' ||
        p?.weatherOverride === 'PARTLY_CLOUDY' ||
        p?.weatherOverride === 'OVERCAST' ||
        p?.weatherOverride === 'RAIN' ||
        p?.weatherOverride === 'WINDY'
      ) {
        this.state.weatherOverride = p.weatherOverride;
      }
    } catch {
      // Ignore storage errors
    }
  }

  private savePrefs(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          timeMode: this.state.timeMode,
          customHour: this.state.customHour,
          weatherOverride: this.state.weatherOverride,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  public tickClock(): boolean {
    const prevLabel = this.state.timeLabel;
    const prevPhase = this.state.dayPhase;
    const prevCond = this.state.condition;

    const now = new Date();
    const liveH = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    const h = this.state.timeMode === 'LIVE' ? liveH : this.state.customHour;
    const solar = computeSolarFromHour(h);

    const activeCondition: WeatherCondition =
      this.state.weatherOverride === 'LIVE' ? this.state.liveCondition : this.state.weatherOverride;

    this.state.hourFloat = h;
    this.state.timeLabel = formatClock(h);
    this.state.dayPhase = solar.dayPhase;
    this.state.sunFactor = solar.sunFactor;
    this.state.sunElevationRad = solar.sunElevationRad;
    this.state.lightsNeeded = solar.lightsNeeded || activeCondition === 'RAIN' || activeCondition === 'OVERCAST';
    this.state.condition = activeCondition;
    this.state.conditionLabel = CONDITION_LABELS[activeCondition];
    this.state.isRaining = activeCondition === 'RAIN';

    return (
      prevLabel !== this.state.timeLabel ||
      prevPhase !== this.state.dayPhase ||
      prevCond !== this.state.condition
    );
  }

  public setTimeMode(mode: 'LIVE' | 'CUSTOM', hour?: number): void {
    this.state.timeMode = mode;
    if (typeof hour === 'number') {
      this.state.customHour = ((hour % 24) + 24) % 24;
    }
    this.savePrefs();
    this.tickClock();
  }

  public setWeatherOverride(override: 'LIVE' | WeatherCondition): void {
    this.state.weatherOverride = override;
    this.savePrefs();
    this.tickClock();
  }

  public async fetchLiveWeather(): Promise<TimeWeatherState> {
    if (this.fetching || typeof fetch === 'undefined') return this.state;
    this.fetching = true;
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5500);
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${LUSAKA_LAT}&longitude=${LUSAKA_LON}&current=temperature_2m,relative_humidity_2m,weather_code,cloud_cover,wind_speed_10m&timezone=auto`;
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        const cur = data?.current;
        if (cur && typeof cur.temperature_2m === 'number') {
          const temp = Math.round(cur.temperature_2m);
          const hum = Math.round(Number(cur.relative_humidity_2m ?? 50));
          const wind = Math.round(Number(cur.wind_speed_10m ?? 8));
          const clouds = Math.round(Number(cur.cloud_cover ?? 25));
          const wmo = Number(cur.weather_code ?? 0);
          const mapped = mapWmoToCondition(wmo, wind, clouds);

          this.state.source = 'LIVE';
          this.state.temperatureC = temp;
          this.state.humidityPct = hum;
          this.state.windKmh = wind;
          this.state.cloudCoverPct = clouds;
          this.state.liveCondition = mapped;
          const now = new Date();
          this.state.lastUpdatedLabel = formatClock(now.getHours() + now.getMinutes() / 60);
          this.tickClock();
        }
      }
    } catch {
      // Offline / blocked: silently keep fallback conditions
      this.state.source = 'FALLBACK';
    } finally {
      this.fetching = false;
    }
    return this.state;
  }

  public getSnapshot(): TimeWeatherState {
    return { ...this.state };
  }
}

export const weatherService = new WeatherService();
