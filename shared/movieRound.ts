import roundFile from "../content/movie-snapshot.json";
import { applyAnswer, type AnswerAttempt } from "./answers";
import type { ShowState } from "./scenes";

export interface MovieQuestion {
  id: string;
  image: string;
  focus: { x: number; y: number };
  correct: string;
  decoys: string[];
}

export interface MovieRoundConfig {
  id: string;
  title: string;
  zoomSteps: number;
  stepMs: number;
  graceMs: number;
  titleReadMs: number;
  pointsByStep: number[];
  questions: MovieQuestion[];
}

export const MOVIE_ROUND = roundFile as MovieRoundConfig;

/** Close-up, two steps wider, then the full letterboxed picture. */
export const ZOOM_SCALES = [3.6, 2.4, 1.5, 1];

export function zoomPlacement(
  image: { w: number; h: number },
  stage: { w: number; h: number },
  focus: { x: number; y: number },
  scale: number,
): { dw: number; dh: number; tx: number; ty: number } {
  const fit = Math.min(stage.w / image.w, stage.h / image.h);
  const dw = image.w * fit;
  const dh = image.h * fit;
  const scaledW = dw * scale;
  const scaledH = dh * scale;
  let tx = stage.w / 2 - focus.x * scaledW;
  let ty = stage.h / 2 - focus.y * scaledH;
  tx = scaledW >= stage.w ? Math.min(0, Math.max(stage.w - scaledW, tx)) : (stage.w - scaledW) / 2;
  ty = scaledH >= stage.h ? Math.min(0, Math.max(stage.h - scaledH, ty)) : (stage.h - scaledH) / 2;
  return { dw, dh, tx, ty };
}

export type PlayerQuestion = AnswerAttempt;

export interface Standing {
  score: number;
  ladder: number;
}

export interface PlayState {
  questionStartedAt: number | null;
  /** Players who must finish before the question can end early. */
  roster: string[];
  byPlayer: Record<string, PlayerQuestion>;
  standings: Record<string, Standing>;
  /** Finale suitcase votes, player id to category index. */
  votes: Record<string, number>;
  /** Winning suitcase, chosen when voting closes. */
  category: number | null;
}

export function emptyPlay(): PlayState {
  return { questionStartedAt: null, roster: [], byPlayer: {}, standings: {}, votes: {}, category: null };
}

export function zoomStep(elapsedMs: number, stepMs = MOVIE_ROUND.stepMs, steps = MOVIE_ROUND.zoomSteps): number {
  if (elapsedMs <= 0) return 0;
  return Math.min(steps - 1, Math.floor(elapsedMs / stepMs));
}

export function questionDeadline(startedAt: number): number {
  const { zoomSteps, stepMs, graceMs } = MOVIE_ROUND;
  return startedAt + (zoomSteps - 1) * stepMs + graceMs;
}

export function answerChoices(question: { id: string; correct: string; decoys: string[] }): string[] {
  const items = [question.correct, ...question.decoys];
  const seed = [...question.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return items
    .map((title, index) => ({ title, rank: (seed * (index + 3) * 17) % 97 }))
    .sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title))
    .map((item) => item.title);
}

export function currentQuestion(show: ShowState): MovieQuestion | null {
  if (show.round !== 0 || (show.scene !== "question" && show.scene !== "reveal")) return null;
  return MOVIE_ROUND.questions[show.slide] ?? null;
}

export function preparePlay(play: PlayState, roster: string[], previous: ShowState, next: ShowState, now: number): PlayState {
  const standings = { ...play.standings };
  for (const id of roster) {
    if (!standings[id]) standings[id] = { score: 0, ladder: 0 };
  }
  const newQuestion =
    next.scene === "question" &&
    (previous.scene !== "question" || previous.slide !== next.slide || previous.round !== next.round);
  if (newQuestion) {
    return { ...play, questionStartedAt: now, roster: [...roster], byPlayer: {}, standings };
  }
  if (next.scene === "vote" && previous.scene !== "vote") {
    return {
      ...play,
      votes: {},
      category: null,
      questionStartedAt: null,
      byPlayer: {},
      roster: [...roster],
      standings,
    };
  }
  return { ...play, standings };
}

export function questionShouldEnd(play: PlayState, now: number): boolean {
  if (play.questionStartedAt == null) return false;
  // No early end when everyone has answered: the zoom-out always finishes (host Skip still works).
  return now >= questionDeadline(play.questionStartedAt);
}

export function applyGuessToQuestion(
  play: PlayState,
  question: MovieQuestion,
  playerId: string,
  choice: string,
  now: number,
): { play: PlayState; finished: boolean } | null {
  if (play.questionStartedAt == null) return null;
  const step = zoomStep(now - play.questionStartedAt);
  const result = applyAnswer({
    attempt: play.byPlayer[playerId],
    standing: play.standings[playerId] ?? { score: 0, ladder: 0 },
    choice,
    options: answerChoices(question),
    correctChoice: question.correct,
    now,
    pointsIfCorrect: MOVIE_ROUND.pointsByStep[step] ?? MOVIE_ROUND.pointsByStep.at(-1) ?? 0,
  });
  if (!result) return null;
  const next: PlayState = {
    ...play,
    byPlayer: { ...play.byPlayer, [playerId]: result.attempt },
    standings: { ...play.standings, [playerId]: result.standing },
  };
  return { play: next, finished: questionShouldEnd(next, now) };
}
