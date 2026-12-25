import React from 'react';
import {
  Bike,
  BedDouble,
  Brain,
  CheckCircle2,
  Circle,
  Clock,
  Cloud,
  CloudRain,
  Compass,
  DoorOpen,
  Droplets,
  Dumbbell,
  Eye,
  Flame,
  Globe,
  Hand,
  MessageSquare,
  Monitor,
  RefreshCw,
  Refrigerator,
  RotateCcw,
  Shirt,
  Star,
  Store,
  Sun,
  Target,
  Utensils,
  Wind,
} from 'lucide-react';
import { gameStore, type GameSnapshot } from '../store/gameStore';
import { gameInput } from '../gameInput';
import { soundEngine } from '../audio/soundEngine';
import { STATIONS, type StationId } from '../world/roomLayout';
import { INTERESTS } from '../mind/interests';
import { sceneTimer } from '../utils/sceneTimer';
import type { WeatherCondition } from '../world/weatherService';

interface ComputerMemoryPanelProps {
  snap: GameSnapshot;
}

const MENTAL_INTENTS: Array<{
  id: StationId | 'BIKE';
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'DESK', label: 'Desk', icon: Monitor },
  { id: 'STOVE', label: 'Cook', icon: Flame },
  { id: 'DINING', label: 'Eat', icon: Utensils },
  { id: 'SINK', label: 'Wash', icon: Hand },
  { id: 'FRIDGE', label: 'Fridge', icon: Refrigerator },
  { id: 'PUSHUPS', label: 'Push-ups', icon: Dumbbell },
  { id: 'BED', label: 'Bed', icon: BedDouble },
  { id: 'SHOWER', label: 'Shower', icon: Droplets },
  { id: 'WARDROBE', label: 'Outfit', icon: Shirt },
  { id: 'DOOR', label: 'Door', icon: DoorOpen },
  { id: 'BIKE', label: 'Ride Bike', icon: Bike },
  { id: 'SHOP', label: 'Shop', icon: Store },
];

const TIME_PRESETS: Array<{ label: string; mode: 'LIVE' | 'CUSTOM'; hour?: number }> = [
  { label: 'Live', mode: 'LIVE' },
  { label: 'Dawn', mode: 'CUSTOM', hour: 6.2 },
  { label: 'Day', mode: 'CUSTOM', hour: 12.2 },
  { label: 'Golden', mode: 'CUSTOM', hour: 17.3 },
  { label: 'Night', mode: 'CUSTOM', hour: 21.5 },
];

const WEATHER_PRESETS: Array<{ label: string; value: 'LIVE' | WeatherCondition }> = [
  { label: 'Live', value: 'LIVE' },
  { label: 'Clear', value: 'CLEAR' },
  { label: 'Cloudy', value: 'PARTLY_CLOUDY' },
  { label: 'Rain', value: 'RAIN' },
  { label: 'Windy', value: 'WINDY' },
];

export const ComputerMemoryPanel: React.FC<ComputerMemoryPanelProps> = ({ snap }) => {
  const WeatherIcon = snap.weather.isRaining
    ? CloudRain
    : snap.weather.condition === 'WINDY'
      ? Wind
      : snap.weather.condition === 'CLEAR'
        ? Sun
        : Cloud;

  const triggerIntent = (id: StationId | 'BIKE') => {
    soundEngine.unlock();
    soundEngine.playUiClick(600);
    if (id === 'BIKE') {
      gameStore.toggleBikeRide();
    } else if (id === 'SHOP') {
      gameStore.openShop();
    } else {
      gameStore.commandStation(id);
    }
    gameStore.closeBrowser();
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-[#0a1017] text-slate-200 flex flex-col gap-4">
      {/* Row 1: Real-Time Clock & Live Weather + Player Mind Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Live Time & Weather Card */}
        <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <WeatherIcon className="w-4 h-4 text-amber-300" />
              <div>
                <h3 className="text-xs font-semibold text-white">Time &amp; Live Weather</h3>
                <p className="text-[10px] text-slate-400">
                  {snap.weather.locationLabel} · {snap.weather.source === 'LIVE' ? 'Live Open-Meteo' : 'Offline Fallback'} · Updated {snap.weather.lastUpdatedLabel}
                </p>
              </div>
            </div>
            <button
              title="Refresh live weather"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick(640);
                void gameStore.refreshLiveWeather();
              }}
              className="p-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-cyan-300"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-lg bg-white/[0.04] border border-white/8 py-2 px-1">
              <div className="text-sm font-bold text-white tabular-nums">{snap.weather.timeLabel}</div>
              <div className="text-[9px] text-cyan-300 uppercase tracking-wider">{snap.weather.dayPhase}</div>
            </div>
            <div className="rounded-lg bg-white/[0.04] border border-white/8 py-2 px-1">
              <div className="text-sm font-bold text-amber-300 tabular-nums">{snap.weather.temperatureC}°C</div>
              <div className="text-[9px] text-slate-400 truncate">{snap.weather.conditionLabel}</div>
            </div>
            <div className="rounded-lg bg-white/[0.04] border border-white/8 py-2 px-1">
              <div className="text-sm font-bold text-sky-300 tabular-nums">{snap.weather.humidityPct}%</div>
              <div className="text-[9px] text-slate-400">Humidity</div>
            </div>
            <div className="rounded-lg bg-white/[0.04] border border-white/8 py-2 px-1">
              <div className="text-sm font-bold text-emerald-300 tabular-nums">{snap.weather.windKmh} km/h</div>
              <div className="text-[9px] text-slate-400">Wind</div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-[10px]">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-slate-400 w-14 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Time
              </span>
              {TIME_PRESETS.map((tp) => {
                const active =
                  tp.mode === 'LIVE'
                    ? snap.weather.timeMode === 'LIVE'
                    : snap.weather.timeMode === 'CUSTOM' && Math.abs(snap.weather.customHour - (tp.hour ?? 0)) < 0.5;
                return (
                  <button
                    key={tp.label}
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick(560);
                      gameStore.setTimeMode(tp.mode, tp.hour);
                    }}
                    className={`px-2 py-0.5 rounded border font-medium transition-colors ${
                      active
                        ? 'bg-cyan-500/25 border-cyan-400/45 text-cyan-200'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {tp.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-slate-400 w-14 flex items-center gap-1">
                <Cloud className="w-3 h-3" /> Sky
              </span>
              {WEATHER_PRESETS.map((wp) => {
                const active = snap.weather.weatherOverride === wp.value;
                return (
                  <button
                    key={wp.label}
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick(560);
                      gameStore.setWeatherOverride(wp.value);
                    }}
                    className={`px-2 py-0.5 rounded border font-medium transition-colors ${
                      active
                        ? 'bg-amber-500/25 border-amber-400/45 text-amber-200'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {wp.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mind Pillars & Live Awareness */}
        <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-cyan-300" />
              <h3 className="text-xs font-semibold text-white">Player Mind &amp; Consciousness</h3>
            </div>
            <span className="text-[10.5px] font-semibold text-emerald-300">{snap.mind.mood} · {snap.mind.harmony}%</span>
          </div>

          {[
            { label: 'Sense', val: snap.mind.sense, color: 'bg-cyan-400' },
            { label: 'Intelligence', val: snap.mind.intelligence, color: 'bg-indigo-400' },
            { label: 'Wisdom', val: snap.mind.wisdom, color: 'bg-amber-400' },
          ].map((bar) => (
            <div key={bar.label} className="flex items-center gap-2 text-[10.5px]">
              <span className="w-20 text-slate-400">{bar.label}</span>
              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className={`h-full ${bar.color}`} style={{ width: `${Math.round(bar.val)}%` }} />
              </div>
              <span className="w-8 text-right tabular-nums text-slate-200">{bar.val}</span>
            </div>
          ))}

          <p className="text-[11px] leading-snug text-slate-200 bg-white/[0.04] border border-white/10 rounded-lg p-2">
            “{snap.mind.currentThought}”
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
            <button
              onClick={() => {
                soundEngine.unlock();
                gameStore.speakCurrentThought();
              }}
              className="flex items-center justify-center gap-1 py-1.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 font-medium"
            >
              <MessageSquare className="w-3 h-3" /> Speak
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                gameInput.actions.mindCheckQueued = true;
              }}
              className="flex items-center justify-center gap-1 py-1.5 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 text-cyan-200 font-medium"
            >
              <Brain className="w-3 h-3" /> Reflect
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick(640);
                gameStore.toggleSightCone();
              }}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-md border font-medium ${
                snap.showSightCone
                  ? 'bg-cyan-500/25 border-cyan-300/60 text-cyan-100'
                  : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
              }`}
            >
              <Eye className="w-3 h-3" /> Sight
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playGoalChime();
                gameStore.followWisestAdvice(sceneTimer.getElapsed());
                gameStore.closeBrowser();
              }}
              className="flex items-center justify-center gap-1 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-medium"
            >
              <Compass className="w-3 h-3" />
              <span className="truncate">{STATIONS[snap.mind.wisestChoice].shortLabel}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Row 2: Mental Activity Intents (Moved out of bottom dock into Player Mentality / Computer Memory) */}
      <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="text-xs font-semibold text-white">Mental Activity Intents &amp; Wallet</h3>
            <p className="text-[10px] text-slate-400">
              Choose what the player thinks about doing next — kept in computer memory instead of cluttering the screen.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10.5px] font-semibold tabular-nums">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
              K {snap.walletK}
            </span>
            <span className="text-amber-300">{snap.stats.score} pts</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="text-slate-400 mr-1">Owned Gear:</span>
          {[
            { label: 'Umbrella', active: snap.ownedUpgrades.umbrella },
            { label: 'Raincoat', active: snap.ownedUpgrades.raincoat },
            { label: 'Bike Tune-Up', active: snap.ownedUpgrades.bikeTune },
            { label: 'Solar Care', active: snap.ownedUpgrades.solarUpgrade },
          ].map((u) => (
            <span
              key={u.label}
              className={`px-2 py-0.5 rounded border ${
                u.active
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/[0.03] border-white/10 text-slate-500'
              }`}
            >
              {u.active ? `✓ ${u.label}` : u.label}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {MENTAL_INTENTS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => triggerIntent(item.id)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-emerald-500/20 hover:border-emerald-400/40 text-[11px] font-medium text-slate-100 transition-colors"
              >
                <Icon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Row 3: Body Stats, Daily Goals & Vocal Awareness Protocol */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        {/* Body & Physics Stats */}
        <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Target className="w-3.5 h-3.5 text-emerald-400" /> Body &amp; Physics
          </div>
          {[
            { label: 'Energy', val: snap.stats.energy, color: 'bg-emerald-400' },
            { label: 'Hunger', val: snap.stats.hunger, color: 'bg-amber-400' },
            { label: 'Fitness', val: snap.stats.fitness, color: 'bg-sky-400' },
            { label: 'Focus', val: snap.stats.focus, color: 'bg-indigo-400' },
          ].map((bar) => (
            <div key={bar.label} className="flex items-center gap-2 text-[10.5px]">
              <span className="w-12 text-slate-400">{bar.label}</span>
              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className={`h-full ${bar.color}`} style={{ width: `${Math.round(bar.val)}%` }} />
              </div>
              <span className="w-7 text-right tabular-nums text-slate-300">{Math.round(bar.val)}</span>
            </div>
          ))}
          <div className="pt-1.5 border-t border-white/10 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-slate-300 tabular-nums">
            <span className="text-slate-400">Zone</span>
            <span className="text-right truncate">{snap.mind.zone}</span>
            <span className="text-slate-400">Surface</span>
            <span className="text-right capitalize">{snap.physics.surface}</span>
            <span className="text-slate-400">Speed</span>
            <span className="text-right">{snap.physics.speedMs.toFixed(2)} m/s</span>
            <span className="text-slate-400">Steps / Reps</span>
            <span className="text-right">{snap.stats.steps} / {snap.stats.pushups}</span>
          </div>
        </section>

        {/* Daily Goals */}
        <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-white">
            <span>Daily Goals</span>
            <span className="tabular-nums text-emerald-300">
              {snap.dailyGoals.filter((g) => g.done).length}/{snap.dailyGoals.length}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {snap.dailyGoals.map((goal) => (
              <div
                key={goal.id}
                className={`flex items-center gap-2 text-[11px] ${
                  goal.done ? 'text-emerald-300 line-through opacity-80' : 'text-slate-200'
                }`}
              >
                {goal.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <Circle className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                )}
                <span className="truncate">{goal.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Vocal Awareness Protocol */}
        <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-white">
            <span>Vocal Awareness</span>
            <span
              className={`text-[10px] font-semibold ${
                snap.voice.protocolMode === 'MALE_LOCKED'
                  ? 'text-emerald-300'
                  : snap.voice.protocolMode === 'BARITONE_GUARDED'
                    ? 'text-amber-300'
                    : 'text-rose-300'
              }`}
            >
              {snap.voice.protocolMode === 'MALE_LOCKED'
                ? 'Male Locked'
                : snap.voice.protocolMode === 'BARITONE_GUARDED'
                  ? 'Baritone Guard'
                  : 'Female Blocked'}
            </span>
          </div>
          <div className="text-[10.5px] text-slate-300 truncate" title={snap.voice.activeVoiceName}>
            {snap.voice.activeVoiceName}
          </div>
          <div className="text-[10px] text-cyan-300 tabular-nums">
            Register: {snap.voice.activeRegister.toLowerCase()} · Pitch {snap.voice.effectivePitch.toFixed(2)}
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] pt-1">
            <button
              onClick={() => {
                soundEngine.unlock();
                gameStore.runVoiceCheck();
              }}
              className="py-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 text-cyan-200 font-medium"
            >
              Check
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                gameStore.adjustBaritone(-0.02);
              }}
              className="py-1.5 rounded bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-medium"
            >
              Deeper
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                gameStore.cycleSafeVoice();
              }}
              className="py-1.5 rounded bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-medium"
            >
              Next
            </button>
          </div>
          <div className="pt-2 mt-auto border-t border-white/10 flex items-center justify-between gap-2">
            <span className="text-[9.5px] text-slate-500">O Shop · K Bike · R Roof · C Cam · T Voice</span>
            <button
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick(420);
                gameStore.resetProgress();
              }}
              className="flex items-center gap-1 px-2 py-1 rounded bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/40 text-[10px] text-slate-300 hover:text-rose-200"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </section>
      </div>

      {/* Row 4: Interests, Room Memory & Thought Journal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-white">
            <span>Interests</span>
            <button
              onClick={() => gameStore.setComputerApp('WEB')}
              className="flex items-center gap-1 text-[10px] text-cyan-300 hover:text-cyan-200"
            >
              <Globe className="w-3 h-3" /> Browse
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {snap.mind.interests.slice(0, 6).map((item) => {
              const meta = INTERESTS[item.id];
              return (
                <button
                  key={item.id}
                  onClick={() => gameStore.openBrowser(item.id, 'WEB')}
                  className="text-left px-2 py-1.5 rounded bg-white/[0.04] hover:bg-white/10 border border-white/8 text-[10px]"
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="truncate flex items-center gap-0.5 text-slate-200">
                      {item.favorite && <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400 shrink-0" />}
                      <span className="truncate">{meta.shortLabel}</span>
                    </span>
                    <span className="tabular-nums text-slate-400">{item.affinity}</span>
                  </div>
                  <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full" style={{ width: `${item.affinity}%`, backgroundColor: meta.color }} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-white">Room Memory</h3>
          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            {snap.mind.topMemories.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between px-2 py-1 rounded bg-white/[0.04] border border-white/8"
              >
                <span className="text-slate-300 truncate">{STATIONS[m.id].shortLabel}</span>
                <span className="tabular-nums text-cyan-300 ml-1 shrink-0">{m.visits}× · {m.familiarity}%</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#101824] p-3.5 flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-white">Thought Journal</h3>
          <div className="flex flex-col gap-1.5">
            {snap.mind.journal.slice(0, 5).map((entry) => (
              <div key={entry.id} className="flex items-start gap-1.5 text-[10px] leading-snug">
                <span className="text-slate-500 tabular-nums shrink-0">{entry.timeLabel}</span>
                <span
                  className={`font-semibold shrink-0 ${
                    entry.pillar === 'WISDOM'
                      ? 'text-amber-300'
                      : entry.pillar === 'INTELLIGENCE'
                        ? 'text-indigo-300'
                        : 'text-cyan-300'
                  }`}
                >
                  {entry.pillar[0]}
                </span>
                <span className="text-slate-300 line-clamp-2">{entry.text}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
