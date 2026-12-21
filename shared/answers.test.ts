import assert from "node:assert/strict";
import test from "node:test";
import { GAME_RULES, applyAnswer, blankAttempt, isLocked } from "./answers.ts";

const options = ["Home Alone", "Elf", "The Grinch", "Rudolph"];

test("a wrong answer deducts points and freezes the player for the configured lockout", () => {
  assert.equal(GAME_RULES.lockoutMs, 2000);
  assert.equal(GAME_RULES.ladderRule, "clean-climb-or-slide");
  const result = applyAnswer({
    attempt: blankAttempt(),
    standing: { score: 500, ladder: 1 },
    choice: "Elf",
    options,
    correctChoice: "Home Alone",
    now: 1000,
    pointsIfCorrect: 1000,
  });
  assert.ok(result);
  assert.equal(result.attempt.points, -150);
  assert.equal(result.attempt.lockedUntil, 3000);
  assert.equal(result.standing.ladder, 0, "a wrong guess slides down one rung right away");
  assert.equal(isLocked(result.attempt, 2999), true);
  assert.equal(isLocked(result.attempt, 3000), false);

  const during = applyAnswer({
    attempt: result.attempt,
    standing: result.standing,
    choice: "Home Alone",
    options,
    correctChoice: "Home Alone",
    now: 2000,
    pointsIfCorrect: 1000,
  });
  assert.equal(during, null);
});

test("after the lockout a new guess is allowed and a repeat stays crossed out", () => {
  const wrong = applyAnswer({
    attempt: blankAttempt(),
    standing: { score: 0, ladder: 2 },
    choice: "Elf",
    options,
    correctChoice: "Home Alone",
    now: 0,
    pointsIfCorrect: 800,
  });
  assert.ok(wrong);
  const repeat = applyAnswer({
    attempt: wrong.attempt,
    standing: wrong.standing,
    choice: "Elf",
    options,
    correctChoice: "Home Alone",
    now: 2000,
    pointsIfCorrect: 800,
  });
  assert.equal(repeat, null);
  const right = applyAnswer({
    attempt: wrong.attempt,
    standing: wrong.standing,
    choice: "Home Alone",
    options,
    correctChoice: "Home Alone",
    now: 2000,
    pointsIfCorrect: 800,
  });
  assert.ok(right);
  assert.equal(right.attempt.correct, true);
  assert.equal(right.attempt.lockedUntil, null);
  assert.equal(right.attempt.ladderDelta, 0, "down one for the miss, up one for the correct answer");
  assert.equal(right.standing.ladder, 2);
});

test("one-shot answers stop after the first tap and skip the lockout", () => {
  const wrong = applyAnswer({
    attempt: blankAttempt(),
    standing: { score: 0, ladder: 0 },
    choice: "Elf",
    options,
    correctChoice: "Home Alone",
    now: 0,
    pointsIfCorrect: 1000,
    answerMode: "one-shot",
  });
  assert.ok(wrong);
  assert.equal(wrong.attempt.lockedUntil, null);
  assert.equal(wrong.attempt.points, -100);
  const again = applyAnswer({
    attempt: wrong.attempt,
    standing: wrong.standing,
    choice: "Home Alone",
    options,
    correctChoice: "Home Alone",
    now: 3000,
    pointsIfCorrect: 1000,
    answerMode: "one-shot",
  });
  assert.equal(again, null);
});
