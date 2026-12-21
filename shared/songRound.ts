import songFile from "../content/song-snippet.json";
import { blankAttempt } from "./answers";
import type { PlayState } from "./movieRound";
import type { ShowState } from "./scenes";

export interface SongClip {
  label: string;
  seconds: number;
  points: number;
}

export interface SongQuestion {
  id: string;
  audio: string;
  /** Seconds into the file where every clip begins. */
  start: number;
  correct: string;
  decoys: string[];
}

export interface SongRoundConfig {
  id: string;
  title: string;
  titleReadMs: number;
  pauseMs: number;
  graceMs: number;
  gracePoints: number;
  celebrateSeconds: number;
  /** Players who never get the song right slide one rung when the last pass ends. */
  missSlide: boolean;
  clips: SongClip[];
  songs: SongQuestion[];
}

export const SONG_ROUND = songFile as SongRoundConfig;

export interface SongPhase {
  /** Which clip this moment belongs to. The last clip stays selected during the grace. */
  clip: number;
  playing: boolean;
  points: number;
  seconds: number;
}

export function songPhase(elapsedMs: number): SongPhase {
  const { clips, pauseMs, gracePoints } = SONG_ROUND;
  let cursor = 0;
  const elapsed = Math.max(0, elapsedMs);
  for (let index = 0; index < clips.length; index++) {
    const clip = clips[index]!;
    const playMs = clip.seconds * 1000;
    if (elapsed < cursor + playMs) {
      return { clip: index, playing: true, points: clip.points, seconds: clip.seconds };
    }
    cursor += playMs;
    const pause = index < clips.length - 1 ? pauseMs : 0;
    if (pause > 0 && elapsed < cursor + pause) {
      return { clip: index, playing: false, points: clip.points, seconds: 0 };
    }
    cursor += pause;
  }
  const last = clips.length - 1;
  return { clip: last, playing: false, points: gracePoints, seconds: 0 };
}

export function songDeadline(startedAt: number): number {
  const { clips, pauseMs, graceMs } = SONG_ROUND;
  let ms = 0;
  for (let index = 0; index < clips.length; index++) {
    ms += clips[index]!.seconds * 1000;
    if (index < clips.length - 1) ms += pauseMs;
  }
  return startedAt + ms + graceMs;
}

export function slideUnsolved(play: PlayState): PlayState {
  if (!SONG_ROUND.missSlide) return play;
  const standings = { ...play.standings };
  const byPlayer = { ...play.byPlayer };
  for (const id of play.roster) {
    const attempt = byPlayer[id];
    if (attempt?.correct) continue;
    // Wrong guesses already slid the player down when they were made.
    if (attempt && attempt.guesses.length > 0) continue;
    const standing = standings[id] ?? { score: 0, ladder: 0 };
    const ladder = Math.max(0, standing.ladder - 1);
    const ladderDelta = (attempt?.ladderDelta ?? 0) + (ladder - standing.ladder);
    standings[id] = { ...standing, ladder };
    byPlayer[id] = {
      ...(attempt ?? blankAttempt()),
      ladderDelta,
    };
  }
  return { ...play, standings, byPlayer };
}

export function currentSong(show: ShowState): SongQuestion | null {
  if (show.round !== 1 || (show.scene !== "question" && show.scene !== "reveal")) return null;
  return SONG_ROUND.songs[show.slide] ?? null;
}
