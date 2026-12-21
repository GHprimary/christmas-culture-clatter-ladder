import { audioContext, ensureAudio } from "./sfx";

const cache = new Map<string, Promise<AudioBuffer | null>>();

export function loadClip(url: string): Promise<AudioBuffer | null> {
  const existing = cache.get(url);
  if (existing) return existing;
  const pending = (async () => {
    const audio = await ensureAudio();
    if (!audio) return null;
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      const copy = (await response.arrayBuffer()).slice(0);
      return await audio.decodeAudioData(copy);
    } catch {
      return null;
    }
  })();
  cache.set(url, pending);
  void pending.then((buffer) => {
    if (!buffer) cache.delete(url);
  });
  return pending;
}

export function playSlice(
  buffer: AudioBuffer,
  offset: number,
  duration: number,
  options: {
    /** Seconds of smooth fade-out ending exactly when the slice ends. */
    fadeOut?: number;
    /** Short fade-in to avoid a click at the start. */
    fadeIn?: number;
  } = {},
): { stop: () => void; analyser: AnalyserNode } | null {
  const audio = audioContext();
  if (!audio) return null;
  const start = Math.max(0, Math.min(offset, Math.max(0, buffer.duration - 0.05)));
  const available = Math.max(0.05, buffer.duration - start);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const analyser = audio.createAnalyser();
  analyser.fftSize = 64;
  const gain = audio.createGain();
  gain.gain.value = 0.9;
  source.connect(analyser);
  analyser.connect(gain);
  gain.connect(audio.destination);
  const length = Math.min(duration, available);
  const t0 = audio.currentTime;
  const level = 0.9;
  const fadeIn = Math.min(options.fadeIn ?? 0.015, length / 3);
  const fadeOut = Math.min(options.fadeOut ?? 0.12, Math.max(0, length - fadeIn));
  gain.gain.setValueAtTime(fadeIn > 0 ? 0.0001 : level, t0);
  if (fadeIn > 0) gain.gain.linearRampToValueAtTime(level, t0 + fadeIn);
  if (fadeOut > 0) {
    gain.gain.setValueAtTime(level, t0 + length - fadeOut);
    // Smooth curve down to silence so the end is never a harsh cut.
    const steps = 24;
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      gain.gain.linearRampToValueAtTime(Math.max(0.0001, level * (1 - k) * (1 - k)), t0 + length - fadeOut + fadeOut * k);
    }
  }
  source.start(t0, start, length);
  return {
    analyser,
    stop: () => {
      // Quick fade instead of an abrupt stop when the scene changes.
      try {
        const now = audio.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
        source.stop(now + 0.1);
      } catch {
        /* already stopped */
      }
    },
  };
}
