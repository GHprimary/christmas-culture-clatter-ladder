import finaleFile from "../content/finale.json";
import type { AnswerMode } from "./answers";
import { answerChoices } from "./movieRound";
import type { ShowState } from "./scenes";

export type { AnswerMode };

export interface FinaleQuestion {
  text: string;
  /** When set, the TV shows `text` huge and this line above it. Used for Emoji Blitz. */
  prompt?: string;
  answers: string[];
  /** Index into `answers` in the file. Phones shuffle the four choices. */
  correct: number;
}

export interface FinaleCategory {
  id: string;
  name: string;
  questions: FinaleQuestion[];
}

export interface FinaleConfig {
  id: string;
  title: string;
  titleReadMs: number;
  /** retry uses the shared cross-out, deduction, and lockout. one-shot locks the phone after a single tap. */
  answerMode: AnswerMode;
  questionMs: number;
  pointsAtStart: number;
  pointsAtEnd: number;
  questionsPerCategory: number;
  openMs: number;
  categories: FinaleCategory[];
}

export const FINALE = finaleFile as FinaleConfig;
export const FINALE_ROUND = 2;

export function finalePoints(elapsedMs: number): number {
  const span = Math.max(1, FINALE.questionMs);
  const t = Math.min(1, Math.max(0, elapsedMs) / span);
  return Math.round(FINALE.pointsAtStart + (FINALE.pointsAtEnd - FINALE.pointsAtStart) * t);
}

export function voteCounts(votes: Record<string, number>, categoryCount = FINALE.categories.length): number[] {
  const counts = Array.from({ length: categoryCount }, () => 0);
  for (const index of Object.values(votes)) {
    if (index >= 0 && index < categoryCount) counts[index] += 1;
  }
  return counts;
}

/** Most votes wins. A tie, or nobody voting, spotlights one of the tied suitcases at random. */
export function pickCategory(counts: number[], random: () => number = Math.random): number {
  let best = -1;
  let leaders: number[] = [];
  counts.forEach((count, index) => {
    if (count > best) {
      best = count;
      leaders = [index];
    } else if (count === best) leaders.push(index);
  });
  if (leaders.length === 0) return 0;
  const slot = Math.min(leaders.length - 1, Math.floor(random() * leaders.length));
  return leaders[slot] ?? 0;
}

export function playedQuestions(category: number): FinaleQuestion[] {
  const bank = FINALE.categories[category]?.questions ?? [];
  return bank.slice(0, FINALE.questionsPerCategory);
}

export function finaleQuestion(category: number, slide: number): FinaleQuestion | null {
  return playedQuestions(category)[slide] ?? null;
}

export function finaleCorrect(question: FinaleQuestion): string {
  return question.answers[question.correct] ?? "";
}

/** Same four titles for every phone, not in file order, so the right answer is not always on top. */
export function finaleChoices(question: FinaleQuestion): string[] {
  const correct = finaleCorrect(question);
  const decoys = question.answers.filter((_, index) => index !== question.correct);
  return answerChoices({ id: question.text, correct, decoys });
}

export function finaleCategoryName(category: number | null): string {
  if (category == null) return FINALE.categories[0]?.name ?? "";
  return FINALE.categories[category]?.name ?? "";
}

export function showingFinale(show: ShowState): boolean {
  return show.round === FINALE_ROUND && (show.scene === "question" || show.scene === "reveal");
}
