import { AnswerBoard } from "./AnswerBoard";
import { useEffect, useState } from "react";
import { GAME_RULES } from "../../shared/answers";
import type { PlayState } from "../../shared/movieRound";
import type { Player } from "../../shared/room";
import { SONG_ROUND, songPhase, type SongQuestion } from "../../shared/songRound";
import { loadClip, playSlice } from "../audio/clips";
import { ensureAudio, onAudioChange } from "../audio/sfx";
import { setQuizMute } from "../audio/music";
import { CharacterView } from "../character/CharacterView";

const EMPTY_BARS = [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8];

export function SongStage({ song, startedAt }: { song: SongQuestion; startedAt: number }) {
  useEffect(() => {
    setQuizMute(true);
    return () => setQuizMute(false);
  }, []);
  const [now, setNow] = useState(() => Date.now());
  const [bars, setBars] = useState(EMPTY_BARS);
  const elapsed = Math.max(0, now - startedAt);
  const phase = songPhase(elapsed);
  const playKey = phase.playing ? `${song.id}:${phase.clip}` : "";
  const [audioTick, setAudioTick] = useState(0);

  useEffect(() => onAudioChange(() => setAudioTick((n) => n + 1)), []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!playKey) {
      setBars(EMPTY_BARS);
      return;
    }
    let cancelled = false;
    let handle: { stop: () => void; analyser: AnalyserNode } | null = null;
    let frame = 0;
    const clip = SONG_ROUND.clips[phase.clip];
    void loadClip(song.audio).then(async (buffer) => {
      if (cancelled || !buffer || !clip) return;
      if (!(await ensureAudio()) || cancelled) return;
      const last = phase.clip === SONG_ROUND.clips.length - 1;
      // The final clip plays to the very end of the song file and fades out slowly.
      const seconds = last ? Math.max(clip.seconds, buffer.duration - song.start) : clip.seconds;
      handle = playSlice(buffer, song.start, seconds, { fadeOut: last ? 2 : 0.12 });
      if (!handle) return;
      const analyser = handle.analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        analyser.getByteFrequencyData(data);
        const used = Math.floor(data.length * 0.45);
        const next = Array.from({ length: 12 }, (_, index) => {
          const from = Math.floor((index / 12) * used);
          const to = Math.max(from + 1, Math.floor(((index + 1) / 12) * used));
          let sum = 0;
          for (let bin = from; bin < to; bin++) sum += data[bin] ?? 0;
          return Math.max(10, Math.min(255, Math.round((sum / (to - from)) * 1.35)));
        });
        setBars(next);
        frame = window.requestAnimationFrame(draw);
      };
      draw();
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      handle?.stop();
    };
  }, [playKey, song.audio, song.start, phase.clip, audioTick]);

  return (
    <div className="song-stage" data-testid="song-stage" data-clip={phase.clip} data-playing={phase.playing ? "1" : "0"}>
      <div className={phase.playing ? "speaker is-on" : "speaker"} data-testid="speaker" aria-hidden="true">
        <svg viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" />
          <path d="M38 48 H52 L72 32 V88 L52 72 H38 Z" />
          <path d="M80 46 Q92 60 80 74" />
          <path d="M86 36 Q104 60 86 84" />
        </svg>
      </div>
      <div className="clip-meter" data-testid="clip-meter">
        {SONG_ROUND.clips.map((clip, index) => {
          const mode = index < phase.clip ? "done" : index === phase.clip ? (phase.playing ? "on" : "heard") : "wait";
          return (
            <div key={clip.label} className={`clip-seg ${mode}`}>
              {clip.label}
            </div>
          );
        })}
      </div>
      <div className="viz" aria-hidden="true">
        {bars.map((height, index) => (
          <span key={index} style={{ height: `${Math.round((height / 255) * 100)}%` }} />
        ))}
      </div>
    </div>
  );
}

export function SongReveal({ song, players, play }: { song: SongQuestion; players: Player[]; play: PlayState }) {
  useEffect(() => {
    setQuizMute(true);
    return () => setQuizMute(false);
  }, []);
  useEffect(() => {
    let stop = () => {};
    let cancelled = false;
    void loadClip(song.audio).then(async (buffer) => {
      if (cancelled || !buffer) return;
      if (!(await ensureAudio()) || cancelled) return;
      const handle = playSlice(buffer, song.start, SONG_ROUND.celebrateSeconds, { fadeOut: 0.6 });
      if (handle) stop = handle.stop;
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [song.audio, song.id, song.start]);

  return (
    <div className="song-reveal" data-testid="reveal">
      <p className="reveal-kicker">The song was</p>
      <h2 className="led">{song.correct}</h2>
      <AnswerBoard players={players} play={play} />
    </div>
  );
}

export function ResultRow({ players, play }: { players: Player[]; play: PlayState }) {
  const solved = players.filter((player) => play.byPlayer[player.id]?.correct);
  if (solved.length === 0) return null;
  return (
    <ul className="reveal-row">
      {solved.map((player) => {
        const result = play.byPlayer[player.id];
        const standing = play.standings[player.id];
        const multiplier = GAME_RULES.ladder[standing?.ladder ?? 0] ?? 1;
        const delta = result?.ladderDelta ?? 0;
        return (
          <li key={player.id}>
            <CharacterView spec={player.spec} className="reveal-face" />
            <strong>{player.name}</strong>
            <span>{(result?.points ?? 0) > 0 ? `+${result?.points}` : result?.points}</span>
            <span className={delta < 0 ? "down" : delta > 0 ? "up" : ""}>
              {delta > 0 ? "▲" : delta < 0 ? "▼" : ""}{Math.abs(delta) > 1 ? Math.abs(delta) : ""} {multiplier}×
            </span>
          </li>
        );
      })}
    </ul>
  );
}
