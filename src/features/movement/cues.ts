/**
 * Sound for a session: short tones for what just happened, and optional spoken
 * instructions. A phone pointed at the hand often cannot be seen by the person
 * using it, so the session has to be followable by ear. Every cue is also shown
 * on screen: sound is never the only way anything is said.
 *
 * Spoken instructions use recorded clips when the folder has them (public/voice,
 * made by scripts/voice/generate.ts), and the device's own voice otherwise. The
 * clips are files served with the app: nothing is sent anywhere to speak.
 */

export type Tone = 'ready' | 'reached' | 'recorded' | 'rejected' | 'complete';

const NOTES: Record<Tone, { hz: number[]; ms: number }> = {
  ready: { hz: [523], ms: 90 },
  reached: { hz: [659], ms: 90 },
  recorded: { hz: [659, 880], ms: 110 },
  rejected: { hz: [330, 262], ms: 130 },
  complete: { hz: [659, 784, 1047], ms: 130 },
};

interface VoiceManifest {
  voice: string;
  lines: Record<string, string>;
}

const VOICE_BASE = `${import.meta.env?.BASE_URL ?? '/'}voice/`;
let manifestRequest: Promise<VoiceManifest | null> | null = null;

/** The recorded lines, if there are any. Missing, or not valid, means the device voice is used. */
export function loadVoiceManifest(): Promise<VoiceManifest | null> {
  if (!manifestRequest) {
    manifestRequest =
      typeof fetch === 'function'
        ? fetch(`${VOICE_BASE}manifest.json`)
            .then((response) => (response.ok ? response.json() : null))
            .then((data: unknown) => (data && typeof data === 'object' && 'lines' in data ? (data as VoiceManifest) : null))
            .catch(() => null)
        : Promise.resolve(null);
  }
  return manifestRequest;
}

const nowMs = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** About how long a line takes to say, for when the length of the sound is not known. */
const estimateMs = (text: string): number => 400 + text.split(/\s+/).length * 330;

/** The pause between one spoken line and the next. */
const LINE_GAP_MS = 250;
/** The same line is not said again within this long. */
const REPEAT_MS = 9000;

interface AudioWindow {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

export class Cues {
  private context: AudioContext | null = null;
  private lastSpoken = '';
  private lastSpokenAt = -Infinity;
  private voiceOn = false;
  private manifest: VoiceManifest | null = null;
  private clips = new Map<string, AudioBuffer>();
  private playing: { stop(): void } | null = null;
  /** When what is being said now will have finished, on the performance clock. */
  private speakingUntil = 0;
  /** The newest line that arrived while another was being said. It is said next; anything older is dropped. */
  private pending: string | null = null;
  private pendingTimer: ReturnType<typeof setTimeout> | null = null;
  sound = true;

  /** How long, in milliseconds, until everything waiting to be said has been said. Zero when nothing is. */
  remainingSpeechMs(): number {
    const now = Math.max(0, this.speakingUntil - nowMs());
    return this.pending === null ? now : now + LINE_GAP_MS + this.lengthOf(this.pending);
  }

  private lengthOf(text: string): number {
    const buffer = this.clips.get(text);
    return buffer ? buffer.duration * 1000 : estimateMs(text);
  }

  get voice(): boolean {
    return this.voiceOn;
  }

  /** Turning the voice on fetches the recorded lines, so the first instruction is not late. */
  set voice(on: boolean) {
    this.voiceOn = on;
    if (on) void this.prepare();
  }

  private async prepare(): Promise<void> {
    const manifest = await loadVoiceManifest();
    if (!manifest || !this.voiceOn) return;
    this.manifest = manifest;
    const context = this.context;
    if (!context) return;
    await Promise.all(
      Object.entries(manifest.lines).map(async ([line, file]) => {
        if (this.clips.has(line)) return;
        try {
          const data = await (await fetch(`${VOICE_BASE}${file}`)).arrayBuffer();
          this.clips.set(line, await context.decodeAudioData(data));
        } catch {
          // That line falls back to the device voice.
        }
      }),
    );
  }

  /** Call from a tap: browsers only allow sound that a person started. */
  unlock(): void {
    if (this.context || typeof window === 'undefined') return;
    try {
      const Context = (window as unknown as AudioWindow).AudioContext ?? (window as unknown as AudioWindow).webkitAudioContext;
      if (Context) this.context = new Context();
      void this.context?.resume();
    } catch {
      this.context = null;
    }
    if (this.voiceOn) void this.prepare();
  }

  /** Plays a recorded line. False when there is no recording of it, so the device voice says it instead. */
  private playRecorded(text: string): boolean {
    const file = this.manifest?.lines[text];
    if (!file) return false;
    this.playing = null;
    const context = this.context;
    const buffer = this.clips.get(text);
    try {
      if (context && buffer) {
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.start();
        this.playing = { stop: () => source.stop() };
        this.speakingUntil = nowMs() + buffer.duration * 1000;
        return true;
      }
      // Not decoded yet: play the file directly.
      const audio = new Audio(`${VOICE_BASE}${file}`);
      void audio.play().catch(() => undefined);
      this.playing = { stop: () => audio.pause() };
      this.speakingUntil = nowMs() + estimateMs(text);
      audio.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(audio.duration)) this.speakingUntil = nowMs() + audio.duration * 1000 - audio.currentTime * 1000;
      });
      return true;
    } catch {
      return false;
    }
  }

  tone(kind: Tone): void {
    const context = this.context;
    if (!this.sound || !context) return;
    try {
      const { hz, ms } = NOTES[kind];
      hz.forEach((frequency, index) => {
        const start = context.currentTime + (index * ms) / 1000;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + ms / 1000);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + ms / 1000 + 0.02);
      });
    } catch {
      // Sound is a convenience. The screen says the same thing.
    }
  }

  /**
   * Speaks an instruction. A line is never cut off: one that arrives while another
   * is being said waits for it to finish, and a short breath, and only the newest
   * waiting line is said (it is what the screen says by then). The same line is not
   * repeated within a few seconds.
   */
  say(text: string): void {
    if (!this.voiceOn || typeof window === 'undefined') return;
    if (text === this.lastSpoken && nowMs() - this.lastSpokenAt < REPEAT_MS) {
      this.pending = null;
      return;
    }
    const busy = Math.max(0, this.speakingUntil - nowMs());
    if (busy > 0) {
      this.pending = text;
      if (this.pendingTimer === null) this.pendingTimer = setTimeout(() => this.sayPending(), busy + LINE_GAP_MS);
      return;
    }
    this.speakNow(text);
  }

  private sayPending(): void {
    this.pendingTimer = null;
    const text = this.pending;
    this.pending = null;
    if (text !== null) this.say(text);
  }

  private speakNow(text: string): void {
    if (this.playRecorded(text)) {
      this.lastSpoken = text;
      this.lastSpokenAt = nowMs();
      return;
    }
    if (!('speechSynthesis' in window)) return;
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-GB';
      utterance.rate = 1;
      window.speechSynthesis.speak(utterance);
      this.speakingUntil = nowMs() + estimateMs(text);
      this.lastSpoken = text;
      this.lastSpokenAt = nowMs();
    } catch {
      // No voice on this device.
    }
  }

  static get voiceAvailable(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  close(): void {
    if (this.pendingTimer !== null) clearTimeout(this.pendingTimer);
    this.pendingTimer = null;
    this.pending = null;
    try {
      this.playing?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      void this.context?.close();
    } catch {
      // Already closed.
    }
    this.context = null;
  }
}
