export type SurfaceType = 'tile' | 'mat' | 'bath';

/**
 * Procedural Web Audio synthesizer for footsteps, room ambience,
 * furniture interactions, and feedback chimes. Zero external audio files.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private fanFilter: BiquadFilterNode | null = null;
  private fanSubGain: GainNode | null = null;
  private serverOsc: OscillatorNode | null = null;
  private serverGain: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private unlocked = false;
  private ambienceStarted = false;
  private stepParity = 0;
  private isRaining = false;

  public setRaining(raining: boolean): void {
    this.isRaining = raining;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.75, now, 0.04);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
      this.playUiClick(620);
    }
    return this.muted;
  }

  /**
   * Call from a user pointer/key gesture to satisfy browser autoplay rules.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.75;
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambienceStarted && this.ctx && this.masterGain) {
      this.startAmbience();
      this.ambienceStarted = true;
    }
    this.unlocked = true;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Slightly pink-tinted noise sounds warmer and less harsh
      data[i] = (lastOut + 0.08 * white) / 1.08;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    this.noiseBuffer = buffer;
  }

  private startAmbience(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ambGain = this.ctx.createGain();
    ambGain.gain.value = 0.055;
    ambGain.connect(this.masterGain);
    this.ambienceGain = ambGain;

    // Ceiling fan soft air whoosh
    const fanSource = this.ctx.createBufferSource();
    fanSource.buffer = this.noiseBuffer;
    fanSource.loop = true;

    const fanFilter = this.ctx.createBiquadFilter();
    fanFilter.type = 'lowpass';
    fanFilter.frequency.value = 260;
    fanFilter.Q.value = 0.8;

    const fanLfo = this.ctx.createOscillator();
    fanLfo.frequency.value = 0.72; // matches blade cadence
    const fanLfoGain = this.ctx.createGain();
    fanLfoGain.gain.value = 65;
    fanLfo.connect(fanLfoGain);
    fanLfoGain.connect(fanFilter.frequency);

    const fanSubGain = this.ctx.createGain();
    fanSubGain.gain.value = 0.5;
    fanSource.connect(fanFilter);
    fanFilter.connect(fanSubGain);
    fanSubGain.connect(ambGain);
    fanSource.start();
    fanLfo.start();
    this.fanFilter = fanFilter;
    this.fanSubGain = fanSubGain;

    // Subtle GPU server rack hum (distance-attenuated in updateRoomAmbience)
    const srvOsc = this.ctx.createOscillator();
    srvOsc.type = 'triangle';
    srvOsc.frequency.value = 58;
    const srvFilter = this.ctx.createBiquadFilter();
    srvFilter.type = 'lowpass';
    srvFilter.frequency.value = 140;
    const srvGain = this.ctx.createGain();
    srvGain.gain.value = 0.08;
    srvOsc.connect(srvFilter);
    srvFilter.connect(srvGain);
    srvGain.connect(ambGain);
    srvOsc.start();
    this.serverOsc = srvOsc;
    this.serverGain = srvGain;

    // Soft outdoor breeze layer audible near window or open front door
    const breezeSrc = this.ctx.createBufferSource();
    breezeSrc.buffer = this.noiseBuffer;
    breezeSrc.loop = true;
    const breezeFilter = this.ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.value = 620;
    breezeFilter.Q.value = 0.9;
    const breezeGain = this.ctx.createGain();
    breezeGain.gain.value = 0.04;
    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(ambGain);
    breezeSrc.start();
    this.breezeGain = breezeGain;
  }

  public updateRoomAmbience(
    fanOn: boolean,
    isDay: boolean,
    charX = 0,
    charZ = 0,
    doorOpen = false,
    monitorsActive = true
  ): void {
    if (!this.ctx || !this.ambienceGain || !this.fanFilter) return;
    const now = this.ctx.currentTime;

    const dFan = Math.hypot(charX - 0.2, charZ - -0.3);
    const fanProx = Math.max(0.28, 1 - dFan / 6.2);
    const dServer = Math.hypot(charX - 3.76, charZ - -1.6);
    const serverProx = Math.max(0.12, 1 - dServer / 5.4);
    const dWindow = Math.hypot(charX - 0, charZ - -3.6);
    const dDoor = Math.hypot(charX - -4.0, charZ - -0.78);
    const outdoorProx = Math.max(
      Math.max(0, 1 - dWindow / 4.2) * 0.65,
      doorOpen ? Math.max(0.35, 1 - dDoor / 4.8) : 0
    );

    this.ambienceGain.gain.setTargetAtTime(0.068, now, 0.25);
    this.fanFilter.frequency.setTargetAtTime(fanOn ? (isDay ? 275 : 225) : 90, now, 0.35);
    if (this.fanSubGain) {
      this.fanSubGain.gain.setTargetAtTime(fanOn ? 0.56 * fanProx : 0.04, now, 0.25);
    }
    if (this.serverOsc && this.serverGain) {
      this.serverOsc.frequency.setTargetAtTime(isDay ? 58 : 54, now, 0.5);
      this.serverGain.gain.setTargetAtTime((monitorsActive ? 0.22 : 0.07) * serverProx, now, 0.3);
    }
    if (this.breezeGain) {
      const baseBreeze = isDay ? 0.22 : 0.14;
      const rainBoost = this.isRaining ? 0.65 : 0;
      this.breezeGain.gain.setTargetAtTime(Math.max(baseBreeze * outdoorProx, rainBoost * (0.45 + 0.55 * outdoorProx)), now, 0.3);
    }
  }

  private ready(): boolean {
    return this.unlocked && !this.muted && !!this.ctx && !!this.masterGain && this.ctx.state === 'running';
  }

  public playFootstep(surface: SurfaceType = 'tile', sprint = false): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    this.stepParity = 1 - this.stepParity;
    const pitchJitter = 0.92 + Math.random() * 0.16 + this.stepParity * 0.04;
    const volBoost = sprint ? 1.3 : 1.0;

    // Noise burst for sole friction/tap
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    if (surface === 'mat') {
      filter.type = 'bandpass';
      filter.frequency.value = 420 * pitchJitter;
      filter.Q.value = 1.2;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.11 * volBoost, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    } else if (surface === 'bath') {
      filter.type = 'bandpass';
      filter.frequency.value = 1850 * pitchJitter;
      filter.Q.value = 2.5;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.13 * volBoost, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    } else {
      // Red oxide glazed tile
      filter.type = 'bandpass';
      filter.frequency.value = 1150 * pitchJitter;
      filter.Q.value = 1.8;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.12 * volBoost, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    }

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now, Math.random() * 1.2, 0.12);

    // Subtle heel thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = surface === 'mat' ? 72 : surface === 'bath' ? 125 : 98;
    osc.frequency.setValueAtTime(baseFreq * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.05);
    const thumpGain = this.ctx.createGain();
    thumpGain.gain.setValueAtTime(0.09 * volBoost, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(thumpGain);
    thumpGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playKeyClick(): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2100 + Math.random() * 900;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), 0.03);
  }

  public playSizzleBurst(): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3400 + Math.random() * 1400;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, 0.3);
  }

  public playShowerSplash(): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400 + Math.random() * 700;
    filter.Q.value = 0.45;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.6, 0.38);
  }

  public playFridgeDoor(opening: boolean): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(opening ? 130 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 250 : 88, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playLightSwitch(): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.03);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playPushupRep(): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.1);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playPulseWave(): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Resonant warm synth sweep
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.65);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(480, now);
    osc2.frequency.exponentialRampToValueAtTime(960, now + 0.22);
    osc2.frequency.exponentialRampToValueAtTime(240, now + 0.65);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.74);
    osc2.stop(now + 0.74);
  }

  public playSleepChime(): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const notes = [329.63, 392.0, 493.88];
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t = now + idx * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.62);
    });
  }

  public playGoalChime(): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playUiClick(freq = 540): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.05);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playJump(): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Soft air push + upward swoosh
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 780;
    filter.Q.value = 1.0;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.055, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    src.start(now, Math.random() * 0.5, 0.12);
  }

  public playLand(surface: SurfaceType = 'tile', impactSpeed = 3.0): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const strength = Math.max(0.35, Math.min(1.4, impactSpeed / 3.2));

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = surface === 'mat' ? 68 : surface === 'bath' ? 115 : 88;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.1);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.16 * strength, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(tg);
    tg.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = surface === 'mat' ? 420 : surface === 'bath' ? 1600 : 980;
    filter.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.14 * strength, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, 0.1);
  }

  public playWaterTap(): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2100 + Math.random() * 600;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.7, 0.36);
  }

  public playEatCrunch(): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 920 + Math.random() * 480;
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, 0.1);
  }

  public playDoorSwing(opening: boolean): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(opening ? 95 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 185 : 68, now + 0.18);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playOutfitZip(): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(3200, now + 0.14);
    filter.Q.value = 3.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.6, 0.18);
  }

  public playWallBump(isWall = true): void {
    if (!this.ready() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isWall ? 82 : 118, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.085);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playBikeBell(): void {
    if (!this.ready() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.11].forEach((offset) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(1980, t);
      osc2.frequency.setValueAtTime(3960, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.095, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.28;
      osc1.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(this.masterGain);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.44);
      osc2.stop(t + 0.44);
    });
  }
}

export const soundEngine = new SoundEngine();
