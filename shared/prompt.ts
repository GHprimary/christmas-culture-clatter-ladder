import { applyAnswer, attemptSettled, type AnswerMode } from "./answers";
import { FINALE, finaleCategoryName, finaleChoices, finaleCorrect, finalePoints, finaleQuestion } from "./finaleRound";
import { answerChoices, applyGuessToQuestion, currentQuestion, questionDeadline, type PlayState } from "./movieRound";
import { currentSong, songDeadline, songPhase } from "./songRound";
import type { ShowState } from "./scenes";

export interface PromptView {
  eyebrow: string;
  headline: string;
  /** Huge TV art, such as the song emojis. The phone headline stays the prompt. */
  visual?: string;
  correct: string;
  choices: string[];
  oneShot: boolean;
}

export function answerModeFor(show: ShowState): AnswerMode {
  return show.round === 2 ? FINALE.answerMode : "retry";
}

export function currentPrompt(show: ShowState, play?: PlayState): PromptView | null {
  if (show.scene !== "question" && show.scene !== "reveal") return null;
  const oneShot = answerModeFor(show) === "one-shot";
  if (show.round === 1) {
    const song = currentSong(show);
    if (!song) return null;
    return {
      eyebrow: "Song Snippet",
      headline: "What song is it?",
      correct: song.correct,
      choices: answerChoices(song),
      oneShot,
    };
  }
  if (show.round === 2) {
    const question = finaleQuestion(play?.category ?? 0, show.slide);
    if (!question) return null;
    return {
      eyebrow: finaleCategoryName(play?.category ?? 0),
      headline: question.prompt ?? question.text,
      visual: question.prompt ? question.text : undefined,
      correct: finaleCorrect(question),
      choices: finaleChoices(question),
      oneShot,
    };
  }
  const question = currentQuestion(show);
  if (!question) return null;
  return {
    eyebrow: "Movie Snapshot",
    headline: "What movie is it?",
    correct: question.correct,
    choices: answerChoices(question),
    oneShot,
  };
}

export function promptDeadline(show: ShowState, startedAt: number): number {
  if (show.round === 1) return songDeadline(startedAt);
  if (show.round === 2) return startedAt + FINALE.questionMs;
  return questionDeadline(startedAt);
}

export function promptShouldEnd(show: ShowState, play: PlayState, now: number): boolean {
  if (play.questionStartedAt == null) return false;
  const mode = answerModeFor(show);
  // Movie Snapshot always plays the full zoom-out to the whole picture; only the host's Skip jumps ahead.
  const movieSnapshot = show.round === 0;
  if (!movieSnapshot && play.roster.length > 0 && play.roster.every((id) => attemptSettled(play.byPlayer[id], mode))) return true;
  return now >= promptDeadline(show, play.questionStartedAt);
}

export function applyPromptGuess(
  play: PlayState,
  show: ShowState,
  playerId: string,
  choice: string,
  now: number,
): { play: PlayState; finished: boolean } | null {
  if (show.round === 2) {
    const question = finaleQuestion(play.category ?? 0, show.slide);
    if (!question || play.questionStartedAt == null) return null;
    const correctChoice = finaleCorrect(question);
    const result = applyAnswer({
      attempt: play.byPlayer[playerId],
      standing: play.standings[playerId] ?? { score: 0, ladder: 0 },
      choice,
      options: finaleChoices(question),
      correctChoice,
      now,
      pointsIfCorrect: finalePoints(now - play.questionStartedAt),
      answerMode: FINALE.answerMode,
    });
    if (!result) return null;
    const next: PlayState = {
      ...play,
      byPlayer: { ...play.byPlayer, [playerId]: result.attempt },
      standings: { ...play.standings, [playerId]: result.standing },
    };
    return { play: next, finished: promptShouldEnd(show, next, now) };
  }
  if (show.round !== 1) {
    const question = currentQuestion(show);
    if (!question) return null;
    return applyGuessToQuestion(play, question, playerId, choice, now);
  }
  const song = currentSong(show);
  if (!song || play.questionStartedAt == null) return null;
  const result = applyAnswer({
    attempt: play.byPlayer[playerId],
    standing: play.standings[playerId] ?? { score: 0, ladder: 0 },
    choice,
    options: answerChoices(song),
    correctChoice: song.correct,
    now,
    pointsIfCorrect: songPhase(now - play.questionStartedAt).points,
  });
  if (!result) return null;
  const next: PlayState = {
    ...play,
    byPlayer: { ...play.byPlayer, [playerId]: result.attempt },
    standings: { ...play.standings, [playerId]: result.standing },
  };
  return { play: next, finished: promptShouldEnd(show, next, now) };
}
