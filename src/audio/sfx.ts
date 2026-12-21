let ctx: AudioContext | null = null;
let muted = false;
let blocked = false;
/** Kept playing after the tap so iPhone uses the media channel and ignores the silent switch. */
let keeper: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();
const voiceListeners = new Set<(speaking: boolean) => void>();
export function onVoiceState(listener: (speaking: boolean) => void): () => void {
  voiceListeners.add(listener);
  return () => voiceListeners.delete(listener);
}
function notifyVoice(speaking: boolean) {
  for (const listener of voiceListeners) listener(speaking);
}

/** A real silent WAV. Started during the tap so later playback is allowed. */
const SILENT_WAV =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==";

function notify() {
  for (const listener of listeners) listener();
}

export function onAudioChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isMuted(): boolean {
  return muted;
}

export function isAudioBlocked(): boolean {
  return blocked;
}

export function setMuted(next: boolean): void {
  muted = next;
  if (keeper) keeper.muted = next;
  notify();
}

function context(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

function chime(audio: AudioContext) {
  const t = audio.currentTime;
  for (const [freq, delay] of [[880, 0], [1318.5, 0.12]] as const) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t + delay);
    gain.gain.exponentialRampToValueAtTime(0.22, t + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.22);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t + delay);
    osc.stop(t + delay + 0.24);
  }
}

/**
 * Call directly from the tap handler, before any await.
 * iPhone only allows audio that starts inside that tap.
 */
export function unlockAudio(): void {
  const audio = context();
  // resume() must be invoked inside the tap. Do not await it first.
  void audio.resume();
  const tick = audio.createBuffer(1, 1, audio.sampleRate);
  const source = audio.createBufferSource();
  source.buffer = tick;
  source.connect(audio.destination);
  source.start(0);
  if (!muted) chime(audio);

  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";

  if (!keeper) {
    keeper = new Audio(SILENT_WAV);
    keeper.loop = true;
    keeper.setAttribute("playsinline", "true");
  }
  keeper.muted = muted;
  const play = keeper.play();
  if (play) {
    void play.then(() => {
      blocked = false;
      notify();
    }).catch(() => {
      blocked = true;
      notify();
    });
  }
  blocked = false;
  notify();
}

/** Resume if the browser suspended the context, for example after the tab was hidden. */
export async function ensureAudio(): Promise<AudioContext | null> {
  if (!ctx) return null;
  if (ctx.state !== "running") {
    try {
      await ctx.resume();
    } catch {
      blocked = true;
      notify();
      return null;
    }
  }
  if (ctx.state !== "running") {
    blocked = true;
    notify();
    return null;
  }
  return ctx;
}

function live(): AudioContext | null {
  return ctx && ctx.state === "running" && !muted ? ctx : null;
}

export function audioContext(): AudioContext | null {
  return live();
}

export interface VoiceHandle {
  stop: () => void;
  /** Seconds since this line started, from the audio clock. */
  time: () => number;
  duration: number;
}

const voiceCache = new Map<string, Promise<AudioBuffer | null>>();

/** Decode and play a host line on the shared audio context. */
export async function playVoiceUrl(url: string): Promise<VoiceHandle | null> {
  const audio = await ensureAudio();
  if (!audio || muted) return null;
  let pending = voiceCache.get(url);
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) return null;
        const copy = (await response.arrayBuffer()).slice(0);
        return await audio.decodeAudioData(copy);
      } catch {
        return null;
      }
    })();
    voiceCache.set(url, pending);
    void pending.then((buffer) => {
      if (!buffer) voiceCache.delete(url);
    });
  }
  const buffer = await pending;
  if (!buffer) {
    blocked = true;
    notify();
    return null;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const gain = audio.createGain();
  gain.gain.value = 1;
  source.connect(gain);
  gain.connect(audio.destination);
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    notifyVoice(false);
  };
  notifyVoice(true);
  source.onended = finish;
  const startedAt = audio.currentTime;
  source.start(startedAt);
  return {
    duration: buffer.duration,
    time: () => Math.max(0, audio.currentTime - startedAt),
    stop: () => {
      finish();
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
    },
  };
}

/** Descending whistle for the fall. Synthesized, so the party needs no sound files. */
export function playFall(seconds = 0.58): void {
  const audio = live();
  if (!audio) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const over = audio.createOscillator();
  const gain = audio.createGain();
  const overGain = audio.createGain();
  osc.type = "sine";
  over.type = "triangle";
  osc.frequency.setValueAtTime(1550, t);
  osc.frequency.exponentialRampToValueAtTime(280, t + seconds);
  over.frequency.setValueAtTime(2100, t);
  over.frequency.exponentialRampToValueAtTime(420, t + seconds);
  overGain.gain.value = 0.22;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.2, t + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain);
  over.connect(overGain);
  overGain.connect(gain);
  gain.connect(audio.destination);
  osc.start(t);
  over.start(t);
  osc.stop(t + seconds + 0.02);
  over.stop(t + seconds + 0.02);
}

/** Soft landing thump: a low drop plus a short muffled knock. */
export function playThump(): void {
  const audio = live();
  if (!audio) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(170, t);
  osc.frequency.exponentialRampToValueAtTime(46, t + 0.18);
  gain.gain.setValueAtTime(0.5, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.26);

  const length = Math.floor(audio.sampleRate * 0.09);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
  }
  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 340;
  const noiseGain = audio.createGain();
  noiseGain.gain.value = 0.4;
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(audio.destination);
  noise.start(t);
}

/** Soft theater-curtain whoosh. Noise through a falling band-pass filter. */
export function playWhoosh(): void {
  const audio = live();
  if (!audio) return;
  const t = audio.currentTime;
  const seconds = 0.9;
  const length = Math.floor(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.7;
  filter.frequency.setValueAtTime(900, t);
  filter.frequency.exponentialRampToValueAtTime(180, t + seconds);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.22, t + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  const body = audio.createOscillator();
  const bodyGain = audio.createGain();
  body.type = "sine";
  body.frequency.setValueAtTime(160, t);
  body.frequency.exponentialRampToValueAtTime(70, t + seconds);
  bodyGain.gain.setValueAtTime(0.0001, t);
  bodyGain.gain.exponentialRampToValueAtTime(0.12, t + 0.1);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  body.connect(bodyGain);
  bodyGain.connect(audio.destination);
  noise.start(t);
  body.start(t);
  noise.stop(t + seconds);
  body.stop(t + seconds);
}

/** Short remote click. */
export function playClick(): void {
  const audio = live();
  if (!audio) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(1800, t);
  osc.frequency.exponentialRampToValueAtTime(600, t + 0.04);
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.06);
}
