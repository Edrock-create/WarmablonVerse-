/**
 * Vocal Awareness Protocol & Browser Web Speech API Engine.
 * Strictly enforces a grounded male baritone voice identity (hard-blocking female voices),
 * modulates tone dynamically based on room acoustics & physical state, and degrades
 * cleanly to subtitles when no safe male voice is available on the device.
 */

export type VocalProtocolMode =
  | 'MALE_LOCKED'
  | 'BARITONE_GUARDED'
  | 'FEMALE_BLOCKED'
  | 'UNSUPPORTED';

export type VocalRegister =
  | 'CALM'
  | 'FOCUSED'
  | 'EXERTION'
  | 'HUSHED'
  | 'PROJECTED'
  | 'REFLEX';

export interface VoiceTelemetry {
  text: string | null;
  speaking: boolean;
  protocolMode: VocalProtocolMode;
  activeVoiceName: string;
  activeVoiceLang: string;
  safeVoiceCount: number;
  confirmedMaleCount: number;
  blockedFemaleCount: number;
  activeRegister: VocalRegister;
  baritoneShift: number; // -0.14 (deeper) .. +0.04 (natural baritone)
  effectivePitch: number;
}

type SpeechListener = (state: VoiceTelemetry) => void;

const STORAGE_KEY = 'lusaka_voice_prefs_v1';

/**
 * Hard exclusion list for known female voice names across Chrome, Edge, Safari,
 * Windows, macOS, Android, and Linux TTS engines.
 * NOTE: "Google US English" (without "Male") is female on Chrome desktop.
 */
const FEMALE_VOICE_RE =
  /\b(female|woman|girl|google us english|zira|samantha|victoria|karen|moira|tessa|fiona|kate|serena|susan|hazel|libby|sonia|aria|jenny|michelle|ava|emma|olivia|natasha|leah|allison|veena|martha|catherine|ellen|shelley|sandy|flo|grandma|monica|amelie|anna|helena|laura|paulina|melina|joana|kyoko|sarah|emily|claire|amy|maya|zoe|lily|grace|chloe|hannah|rachel|jessica|melissa|stephanie|rebecca|nicole|linda|kathy|julie|kim|salli|joanna|kendra|ivona|cortana|siri|clara|neja|elizabeth|eva|heera|priya|kaveri|swara|neerja|cathy|tina|tiffany|megan|tracy|donna|sharon|patricia|barbara|deborah|carol|nancy|betty|dorothy|margaret|lisa|sandra|ashley|brittany|christina|katherine|lauren|madison|natalie|vanessa|amber|alyssa|brooke|chelsea|courtney|danielle|destiny|erica|haley|heather|jamie|jennifer|julia|katie|kayla|kelly|kimberly|kristen|mackenzie|maria|morgan|paige|sydney|taylor|whitney|eloise|charlotte|sophie|amelia|freya|isla|mia|poppy|ruby|evie|alice|lucy|rosie|eleanor|beatrice|nora|cora|mabel|pearl|iris|juno|alma|daphne|nina|vera|yara|aisha|aysha|fatima|leila|nadia|rania|salma|tara|uma|yvonne|zelda|katja|hedda|sabine|petra|yvette|celine|audrey|cheryl|diana|gloria|irene|janet|joyce|judy|lois|marilyn|norma|pamela|phyllis|ruth|teresa|wanda|wilma|bonnie|debra|denise|elaine|gail|heidi|holly|jean|joan|june|lynn|marcia|marie|peggy|rita|rosa|stacy|sue|tanya|wendy|winnie|nia|zuri|amara|kendra|kimberly|ivy|salli|nicole|astrid|bianca|camila|carla|filomena|ines|lucia|lupe|penelope|vitoria|mia|conchita|mia)\b/i;

/**
 * Confirmed male English voice names across major OS and browser TTS engines.
 */
const MALE_VOICE_RE =
  /\b(male|man|daniel|arthur|david|ryan|guy|oliver|george|luke|mark|christopher|eric|steffan|andrew|brian|roger|thomas|william|james|john|robert|michael|richard|charles|joseph|matthew|anthony|paul|steven|kenneth|kevin|edward|timothy|jason|jeffrey|jacob|gary|nicholas|jonathan|stephen|larry|justin|scott|brandon|benjamin|samuel|gregory|alexander|alex|fred|aaron|reed|rishi|gordon|lee|sean|bruce|ralph|albert|henry|peter|philip|adam|nathan|ian|colin|malcolm|graham|nigel|clive|neil|alan|stuart|derek|keith|barry|trevor|wayne|derrick|kofi|kwame|thabo|sipho|bryan|liam|connor|dylan|ethan|logan|noah|lucas|mason|jackson|caleb|owen|eli|marcus|darius|malik|isaiah|elijah|joshua|gabriel|sam|ben|tom|jack|alfie|theo|leo|max|oscar|toby|felix|hugo|finn|jude|rory|euan|callum|hamish|angus|evan|craig|ross|grant|dale|blake|cole|chase|dean|glenn|kent|kurt|lars|nils|erik|hans|otto|karl|frank|hank|carl|earl|glen|hugh|ivan|joel|leon|omar|raul|saul|seth|todd|troy|vernon|wade|walt|zack|zeke|rocko|eddy|grandpa|junior|brent|chad|clay|dwayne|floyd|hal|jesse|lance|lloyd|lonnie|merle|mitch|neal|pete|ray|rex|rick|rod|ron|roy|stan|ted|vic|wes|martin|stefan|jan|henrik|niklas|magnus|jorge|miguel|diego|carlos|mateo|pablo|enrique|rafael|antonio|ricardo|giorgio|filippo|luca|marco|matteo|hans|dieter|lukas|tobias|pascal|remy|henri|jean|luc|pierre|mathieu|nicolas|seamus|declan|cillian|niall|ronan|orlando|dominic|victor|walter|warren|bernard|harold|edwin|hector|xavier|cesar|sergio|russell|douglas|clarence|ernest|eugene|gerald|howard|norman|ralph|raymond|arron|conrad|curtis|damon|desmond|devon|donovan|edgar|felix|francis|gavin|isaac|jerome|julian|kelvin|lawrence|lester|marvin|maurice|melvin|nelson|nolan|quentin|reginald|roland|ronald|rupert|simon|spencer|sterling|terrence|travis|tyler|vincent|winston|zavier|eric|wayne|davis|tony|jason|brandon|jacob)\b/i;

const REGISTER_PROFILES: Record<VocalRegister, { rateMul: number; pitchDelta: number; volMul: number }> = {
  CALM: { rateMul: 0.94, pitchDelta: 0.0, volMul: 0.88 },
  FOCUSED: { rateMul: 0.96, pitchDelta: -0.01, volMul: 0.82 },
  EXERTION: { rateMul: 1.02, pitchDelta: -0.025, volMul: 0.96 },
  HUSHED: { rateMul: 0.88, pitchDelta: -0.035, volMul: 0.55 },
  PROJECTED: { rateMul: 0.96, pitchDelta: -0.015, volMul: 1.0 },
  REFLEX: { rateMul: 1.01, pitchDelta: -0.04, volMul: 0.94 },
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function isEnglishVoice(v: SpeechSynthesisVoice): boolean {
  return v.lang.toLowerCase().startsWith('en');
}

function isConfirmedFemale(v: SpeechSynthesisVoice): boolean {
  const name = v.name.toLowerCase();
  // Explicitly allow "Google UK English Male" etc. before general checks
  if (/\bmale\b/.test(name) && !/\bfemale\b/.test(name)) return false;
  return FEMALE_VOICE_RE.test(name);
}

function isConfirmedMale(v: SpeechSynthesisVoice): boolean {
  const name = v.name.toLowerCase();
  if (/\bfemale\b/.test(name)) return false;
  if (isConfirmedFemale(v)) return false;
  return MALE_VOICE_RE.test(name);
}

function shortVoiceLabel(name: string): string {
  return name
    .replace(/^Microsoft\s+/i, '')
    .replace(/^Google\s+/i, '')
    .replace(/\s+Online\s+\(Natural\)\s*-\s*/i, ' · ')
    .replace(/\s*\(English[^)]*\)/i, '')
    .replace(/\s*English\s*/i, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export class VoiceEngine {
  private enabled = true;
  private muted = false;
  private unlocked = false;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private preferredVoiceURI: string | null = null;
  private safeVoices: SpeechSynthesisVoice[] = [];
  private confirmedMaleCount = 0;
  private blockedFemaleCount = 0;
  private protocolMode: VocalProtocolMode = 'UNSUPPORTED';
  private activeRegister: VocalRegister = 'CALM';
  private baritoneShift = -0.02; // slightly warmer low baritone default
  private effectivePitch = 0.82;
  private speakingText: string | null = null;
  private isSpeaking = false;
  private lastSpokenAt = 0;
  private lastText = '';
  private clearTimer: number | null = null;
  private listeners = new Set<SpeechListener>();
  private queuedFirstGreeting = false;

  constructor() {
    this.loadPrefs();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.pickVoice();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.pickVoice());
    } else {
      this.protocolMode = 'UNSUPPORTED';
    }
  }

  private loadPrefs(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed?.baritoneShift === 'number') {
        this.baritoneShift = clamp(parsed.baritoneShift, -0.14, 0.04);
      }
      if (typeof parsed?.preferredVoiceURI === 'string') {
        this.preferredVoiceURI = parsed.preferredVoiceURI;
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
          baritoneShift: this.baritoneShift,
          preferredVoiceURI: this.preferredVoiceURI,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getTelemetry(): VoiceTelemetry {
    return {
      text: this.speakingText,
      speaking: this.isSpeaking,
      protocolMode: this.protocolMode,
      activeVoiceName: this.preferredVoice ? shortVoiceLabel(this.preferredVoice.name) : 'Subtitles Only',
      activeVoiceLang: this.preferredVoice?.lang ?? '—',
      safeVoiceCount: this.safeVoices.length,
      confirmedMaleCount: this.confirmedMaleCount,
      blockedFemaleCount: this.blockedFemaleCount,
      activeRegister: this.activeRegister,
      baritoneShift: this.baritoneShift,
      effectivePitch: this.effectivePitch,
    };
  }

  public subscribe(fn: SpeechListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    const snap = this.getTelemetry();
    this.listeners.forEach((fn) => fn(snap));
  }

  public unlock(): void {
    this.unlocked = true;
    if (this.isSupported()) {
      this.pickVoice();
    }
    if (!this.queuedFirstGreeting && this.enabled && !this.muted) {
      this.queuedFirstGreeting = true;
      window.setTimeout(() => {
        const line =
          this.protocolMode === 'MALE_LOCKED'
            ? `Vocal protocol locked. ${shortVoiceLabel(this.preferredVoice?.name || 'Male voice')} on baritone register. Good to be inside this simulation with you.`
            : this.protocolMode === 'BARITONE_GUARDED'
              ? 'Vocal guard active. No named male voice found, so I am holding a low baritone pitch. Good to be here.'
              : 'Vocal guard active. I blocked female voices on this device, so I will speak through captions for now.';
        this.speak(line, { priority: true, cooldownMs: 0, register: 'CALM' });
      }, 320);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stop();
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
    this.emit();
  }

  public toggleEnabled(): boolean {
    this.setEnabled(!this.enabled);
    if (this.enabled && !this.muted) {
      this.unlock();
      this.runVoiceCheck();
    }
    return this.enabled;
  }

  public adjustBaritone(delta: number): number {
    this.baritoneShift = Math.round(clamp(this.baritoneShift + delta, -0.14, 0.04) * 100) / 100;
    this.effectivePitch = this.computePitch('CALM');
    this.savePrefs();
    this.emit();
    return this.baritoneShift;
  }

  public cycleSafeVoice(): string {
    this.unlock();
    if (!this.isSupported()) {
      this.speak('Speech synthesis is unavailable in this browser. Keeping subtitles on.', {
        priority: true,
        cooldownMs: 0,
        register: 'CALM',
      });
      return 'Subtitles Only';
    }
    this.pickVoice();
    const pool =
      this.confirmedMaleCount > 0
        ? this.safeVoices.filter((v) => isConfirmedMale(v))
        : this.safeVoices;

    if (pool.length === 0) {
      this.runVoiceCheck();
      return 'Subtitles Only';
    }

    const curIdx = this.preferredVoice
      ? pool.findIndex((v) => v.voiceURI === this.preferredVoice?.voiceURI)
      : -1;
    const next = pool[(curIdx + 1) % pool.length];
    this.preferredVoice = next;
    this.preferredVoiceURI = next.voiceURI;
    this.protocolMode = isConfirmedMale(next) ? 'MALE_LOCKED' : 'BARITONE_GUARDED';
    this.effectivePitch = this.computePitch('CALM');
    this.savePrefs();
    this.emit();
    this.runVoiceCheck();
    return shortVoiceLabel(next.name);
  }

  public runVoiceCheck(): void {
    this.unlock();
    const voiceName = this.preferredVoice ? shortVoiceLabel(this.preferredVoice.name) : 'none';
    const msg =
      this.protocolMode === 'MALE_LOCKED'
        ? `Vocal check. Baritone register locked on ${voiceName}. I sound grounded and fully aware in here.`
        : this.protocolMode === 'BARITONE_GUARDED'
          ? `Vocal check. Guarded low baritone on ${voiceName}. No named male voice detected, so pitch stays strictly low.`
          : this.protocolMode === 'FEMALE_BLOCKED'
            ? 'Vocal awareness guard active. Only female voices exist on this browser, so speech audio is blocked and captions are active.'
            : 'Voice audio is unavailable here. Subtitles remain active.';
    this.speak(msg, { priority: true, cooldownMs: 0, register: 'FOCUSED' });
  }

  public stop(): void {
    if (this.clearTimer !== null) {
      window.clearTimeout(this.clearTimer);
      this.clearTimer = null;
    }
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Safe fallback
      }
    }
    this.isSpeaking = false;
    this.speakingText = null;
    this.emit();
  }

  private scoreVoice(v: SpeechSynthesisVoice): number {
    if (!isEnglishVoice(v)) return -999;
    // HARD BLOCK: never allow a known female voice to be ranked or selected
    if (isConfirmedFemale(v)) return -999;

    const lang = v.lang.toLowerCase();
    const name = v.name.toLowerCase();
    const male = isConfirmedMale(v);

    let s = male ? 120 : 12;

    if (lang.startsWith('en-za')) s += 26;
    else if (lang.startsWith('en-gb')) s += 22;
    else if (lang.startsWith('en-au') || lang.startsWith('en-ie') || lang.startsWith('en-nz')) s += 18;
    else if (lang.startsWith('en-us')) s += 15;
    else s += 10;

    if (/(natural|neural|online|enhanced|premium)/.test(name)) s += 16;
    if (/(google uk english male|daniel|arthur|luke|george|ryan|guy|david|mark|andrew|brian|oliver)/.test(name)) {
      s += 14;
    }
    if (v.localService) s += 4;
    if (/(compact|espeak|festival|robot)/.test(name)) s -= 26;
    return s;
  }

  private pickVoice(): void {
    if (!this.isSupported()) {
      this.protocolMode = 'UNSUPPORTED';
      this.emit();
      return;
    }
    try {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) {
        return;
      }

      const englishVoices = voices.filter(isEnglishVoice);
      const blockedFemale = englishVoices.filter(isConfirmedFemale);
      const safe = englishVoices
        .filter((v) => !isConfirmedFemale(v))
        .sort((a, b) => this.scoreVoice(b) - this.scoreVoice(a));

      const confirmedMales = safe.filter(isConfirmedMale);

      this.safeVoices = safe;
      this.confirmedMaleCount = confirmedMales.length;
      this.blockedFemaleCount = blockedFemale.length;

      // Preserve manual override ONLY if it is still safe (never female)
      if (this.preferredVoiceURI) {
        const manual = safe.find((v) => v.voiceURI === this.preferredVoiceURI);
        if (manual) {
          this.preferredVoice = manual;
          this.protocolMode = isConfirmedMale(manual) ? 'MALE_LOCKED' : 'BARITONE_GUARDED';
          this.effectivePitch = this.computePitch(this.activeRegister);
          this.emit();
          return;
        }
      }

      if (confirmedMales.length > 0) {
        this.preferredVoice = confirmedMales[0];
        this.protocolMode = 'MALE_LOCKED';
      } else if (safe.length > 0) {
        this.preferredVoice = safe[0];
        this.protocolMode = 'BARITONE_GUARDED';
      } else {
        // Every English voice on the system is female — refuse to speak female!
        this.preferredVoice = null;
        this.protocolMode = 'FEMALE_BLOCKED';
      }

      this.effectivePitch = this.computePitch(this.activeRegister);
      this.emit();
    } catch {
      // Ignore enumeration errors
    }
  }

  private computePitch(register: VocalRegister, explicitOffset = 0): number {
    const profile = REGISTER_PROFILES[register];
    if (this.protocolMode === 'MALE_LOCKED') {
      // Strictly grounded male baritone ceiling (never rises above 0.90)
      return Math.round(clamp(0.84 + this.baritoneShift + profile.pitchDelta + explicitOffset, 0.58, 0.9) * 100) / 100;
    }
    // Unverified/neutral voice fallback: hold deep baritone ceiling (<= 0.72)
    return Math.round(clamp(0.68 + this.baritoneShift * 0.6 + profile.pitchDelta + explicitOffset, 0.52, 0.72) * 100) / 100;
  }

  public speak(
    text: string,
    opts?: {
      priority?: boolean;
      cooldownMs?: number;
      register?: VocalRegister;
      rate?: number;
      pitchOffset?: number;
      volume?: number;
      captionOnly?: boolean;
    }
  ): boolean {
    const clean = text.trim();
    if (!clean) return false;
    const now = performance.now();
    const cooldown = opts?.cooldownMs ?? 4800;

    if (!opts?.priority && now - this.lastSpokenAt < cooldown) {
      return false;
    }
    if (!opts?.priority && clean === this.lastText && now - this.lastSpokenAt < 18000) {
      return false;
    }

    const register: VocalRegister = opts?.register ?? 'CALM';
    const profile = REGISTER_PROFILES[register];

    this.lastSpokenAt = now;
    this.lastText = clean;
    this.activeRegister = register;
    this.effectivePitch = this.computePitch(register, opts?.pitchOffset ?? 0);

    // Always display crisp subtitle caption regardless of audio block/mute state
    this.speakingText = clean;
    this.isSpeaking = true;
    this.emit();

    const estDurationMs = Math.max(2400, Math.min(7600, clean.length * 64 + 1000));
    if (this.clearTimer !== null) {
      window.clearTimeout(this.clearTimer);
    }
    this.clearTimer = window.setTimeout(() => {
      this.isSpeaking = false;
      this.speakingText = null;
      this.clearTimer = null;
      this.emit();
    }, estDurationMs);

    // Refresh voice list lazily if voices finished loading after mount
    if (this.isSupported() && this.safeVoices.length === 0 && this.blockedFemaleCount === 0) {
      this.pickVoice();
    }

    // Enforce Vocal Awareness Protocol: NEVER play audio with a blocked/female voice
    if (
      opts?.captionOnly ||
      !this.enabled ||
      this.muted ||
      !this.unlocked ||
      !this.isSupported() ||
      this.protocolMode === 'FEMALE_BLOCKED' ||
      this.protocolMode === 'UNSUPPORTED' ||
      !this.preferredVoice
    ) {
      return false;
    }

    // Final safety check immediately before invoking speechSynthesis
    if (isConfirmedFemale(this.preferredVoice)) {
      this.protocolMode = 'FEMALE_BLOCKED';
      this.preferredVoice = null;
      this.emit();
      return false;
    }

    try {
      const synth = window.speechSynthesis;
      if (opts?.priority || synth.speaking || synth.pending) {
        synth.cancel();
      }
      const utt = new SpeechSynthesisUtterance(clean);
      utt.voice = this.preferredVoice;
      utt.lang = this.preferredVoice.lang || 'en-GB';
      utt.rate = clamp((opts?.rate ?? 1.0) * profile.rateMul, 0.78, 1.12);
      utt.pitch = this.effectivePitch;
      utt.volume = clamp((opts?.volume ?? 0.9) * profile.volMul, 0.3, 1.0);

      utt.onend = () => {
        if (this.speakingText === clean) {
          this.isSpeaking = false;
          if (this.clearTimer !== null) {
            window.clearTimeout(this.clearTimer);
          }
          this.clearTimer = window.setTimeout(() => {
            if (this.speakingText === clean) {
              this.speakingText = null;
              this.emit();
            }
          }, 900);
          this.emit();
        }
      };
      utt.onerror = () => {
        this.isSpeaking = false;
        this.emit();
      };

      synth.speak(utt);
      return true;
    } catch {
      return false;
    }
  }
}

export const voiceEngine = new VoiceEngine();
