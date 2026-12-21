import rulesFile from "../content/rules.json";

export interface GameRules {
  /** How long a phone stays frozen after a wrong tap. */
  lockoutMs: number;
  wrongPenalty: number;
  ladder: number[];
  /** Each wrong guess slides down one rung right away. A correct answer climbs one rung. */
  ladderRule: "clean-climb-or-slide" | "none";
}

export const GAME_RULES = rulesFile as GameRules;

export interface Guess {
  choice: string;
  at: number;
  correct: boolean;
}

export interface AnswerAttempt {
  guesses: Guess[];
  correct: boolean;
  points: number;
  /** Net ladder movement for this question (can be -2, -3, ... with several wrong guesses). */
  ladderDelta: number;
  /** Server time when this player may tap again. Null when they are free to answer. */
  lockedUntil: number | null;
}

export interface Standing {
  score: number;
  ladder: number;
}

export function blankAttempt(): AnswerAttempt {
  return { guesses: [], correct: false, points: 0, ladderDelta: 0, lockedUntil: null };
}

export function isLocked(attempt: AnswerAttempt | undefined, now: number): boolean {
  return attempt?.lockedUntil != null && now < attempt.lockedUntil;
}

export type AnswerMode = "retry" | "one-shot";

/** retry waits for a correct tap. one-shot is finished after the first tap. */
export function attemptSettled(attempt: AnswerAttempt | undefined, mode: AnswerMode): boolean {
  if (!attempt) return false;
  if (mode === "one-shot") return attempt.guesses.length > 0;
  return attempt.correct;
}

/**
 * Shared answer step for every round.
 * A wrong choice is removed, costs points, and freezes that player until lockoutMs.
 * They can try a different choice after the freeze, until they are correct.
 */
export function applyAnswer(input: {
  attempt: AnswerAttempt | undefined;
  standing: Standing;
  choice: string;
  options: string[];
  correctChoice: string;
  now: number;
  /** Points for a correct tap before the ladder multiplier. */
  pointsIfCorrect: number;
  answerMode?: AnswerMode;
}): { attempt: AnswerAttempt; standing: Standing } | null {
  const { choice, options, correctChoice, now, pointsIfCorrect } = input;
  const mode = input.answerMode ?? "retry";
  if (!options.includes(choice)) return null;
  const prev = input.attempt ?? blankAttempt();
  if (prev.correct) return null;
  if (mode === "one-shot" && prev.guesses.length > 0) return null;
  if (isLocked(prev, now)) return null;
  if (prev.guesses.some((guess) => guess.choice === choice)) return null;

  const ladder = GAME_RULES.ladder;
  const standing = input.standing;
  const multiplier = ladder[standing.ladder] ?? 1;
  const correct = choice === correctChoice;
  let points = 0;
  let nextLadder = standing.ladder;
  let ladderDelta = 0;
  let lockedUntil: number | null = null;

  if (!correct) {
    points = -Math.round(GAME_RULES.wrongPenalty * multiplier);
    lockedUntil = mode === "one-shot" ? null : now + GAME_RULES.lockoutMs;
    if (GAME_RULES.ladderRule === "clean-climb-or-slide") {
      // Every wrong guess slides the player down one rung right away.
      nextLadder = Math.max(0, standing.ladder - 1);
      ladderDelta = prev.ladderDelta + (nextLadder - standing.ladder);
    }
  } else {
    points = Math.round(pointsIfCorrect * multiplier);
    if (GAME_RULES.ladderRule === "clean-climb-or-slide") {
      // A correct answer climbs one rung, even after earlier misses.
      nextLadder = Math.min(ladder.length - 1, standing.ladder + 1);
      ladderDelta = prev.ladderDelta + (nextLadder - standing.ladder);
    }
  }

  return {
    attempt: {
      guesses: [...prev.guesses, { choice, at: now, correct }],
      correct,
      points: prev.points + points,
      ladderDelta,
      lockedUntil,
    },
    standing: { score: standing.score + points, ladder: nextLadder },
  };
}
