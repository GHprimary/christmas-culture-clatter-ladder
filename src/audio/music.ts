import { isMuted, onAudioChange, onVoiceState } from "./sfx";

export type MusicSection = "lobby" | "movie" | "song" | "finale" | "winner";

export const SECTION_TRACKS: Record<MusicSection, { url: string; label: string }> = {
  lobby: { url: "/music/jingle-bells.mp3", label: "Jingle Bells" },
  movie: { url: "/music/deck-the-halls.mp3", label: "Deck the Halls" },
  song: { url: "/music/carol-of-the-bells.mp3", label: "Carol of the Bells" },
  finale: { url: "/music/joy-to-the-world.mp3", label: "Joy to the World" },
  winner: { url: "/music/we-wish-you-a-merry-christmas.mp3", label: "We Wish You a Merry Christmas" },
};

const BASE_VOL = 0.28;
const DUCK_VOL = 0.06;

let audioEl: HTMLAudioElement | null = null;
let activeSection: MusicSection | null = null;
let activeUrl: string | null = null;
let unlocked = false;
let voiceCount = 0;
let quizMuteCount = 0;
let targetVol = BASE_VOL;
let rampTimer = 0;

function desiredVolume(): number {
  if (isMuted() || !activeSection || quizMuteCount > 0) return 0;
  return voiceCount > 0 ? DUCK_VOL : BASE_VOL;
}

/** True while the soundtrack is supposed to be audible. */
function shouldBePlaying(): boolean {
  return unlocked && !!activeSection && !isMuted();
}

function restartIfStopped() {
  if (!audioEl || !shouldBePlaying()) return;
  if (audioEl.ended) audioEl.currentTime = 0;
  if (audioEl.paused || audioEl.ended) void audioEl.play().catch(() => undefined);
}

let watchdog = 0;
function ensureWatchdog() {
  if (watchdog) return;
  // Safety net: if a browser ever stops the track (loop failing at the end, an
  // interruption, iOS pausing background media), start it again within a second.
  watchdog = window.setInterval(restartIfStopped, 1000);
}

function ensureElement(): HTMLAudioElement {
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.loop = true;
    audioEl.setAttribute("loop", "");
    audioEl.preload = "auto";
    audioEl.volume = 0;
    audioEl.setAttribute("playsinline", "true");
    // Fallback if looping is ignored: jump back to the start and keep playing.
    audioEl.addEventListener("ended", () => {
      if (!audioEl) return;
      audioEl.loop = true;
      audioEl.currentTime = 0;
      if (shouldBePlaying()) void audioEl.play().catch(() => undefined);
    });
    // If the OS or browser pauses the music while it should be playing, resume.
    audioEl.addEventListener("pause", () => {
      window.setTimeout(restartIfStopped, 250);
    });
    ensureWatchdog();
  }
  audioEl.loop = true;
  return audioEl;
}

function startRamp() {
  targetVol = desiredVolume();
  if (rampTimer) return;
  rampTimer = window.setInterval(() => {
    if (!audioEl) {
      window.clearInterval(rampTimer);
      rampTimer = 0;
      return;
    }
    const diff = targetVol - audioEl.volume;
    if (Math.abs(diff) <= 0.015) {
      audioEl.volume = Math.max(0, Math.min(1, targetVol));
      window.clearInterval(rampTimer);
      rampTimer = 0;
      return;
    }
    audioEl.volume = Math.max(0, Math.min(1, audioEl.volume + diff * 0.28));
  }, 40);
}

function syncPlayback() {
  if (!unlocked || !activeSection) return;
  const track = SECTION_TRACKS[activeSection];
  const el = ensureElement();
  el.muted = isMuted();
  if (activeUrl !== track.url) {
    activeUrl = track.url;
    el.src = track.url;
    el.currentTime = 0;
    el.volume = 0;
  }
  if (!isMuted() && el.paused) {
    void el.play().catch(() => undefined);
  }
  startRamp();
}

onVoiceState((speaking) => setVoiceDuck(speaking));

onAudioChange(() => {
  if (audioEl) audioEl.muted = isMuted();
  if (unlocked) syncPlayback();
});

export function unlockMusic(): void {
  unlocked = true;
  if (!activeSection) activeSection = "lobby";
  syncPlayback();
}

export function setMusicSection(section: MusicSection | null): void {
  if (activeSection === section) {
    if (unlocked) syncPlayback();
    return;
  }
  activeSection = section;
  if (!section) {
    if (audioEl) {
      audioEl.pause();
      activeUrl = null;
    }
    return;
  }
  syncPlayback();
}

export function setVoiceDuck(active: boolean): void {
  voiceCount = Math.max(0, voiceCount + (active ? 1 : -1));
  startRamp();
}

export function setQuizMute(active: boolean): void {
  quizMuteCount = Math.max(0, quizMuteCount + (active ? 1 : -1));
  startRamp();
}

export function currentMusicSection(): MusicSection | null {
  return activeSection;
}
