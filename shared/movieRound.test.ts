import assert from "node:assert/strict";
import test from "node:test";
import { GAME_RULES } from "./answers.ts";
import { emptyPlay, applyGuessToQuestion, questionShouldEnd, zoomPlacement, zoomStep, MOVIE_ROUND, answerChoices, type PlayState } from "./movieRound.ts";

const question = MOVIE_ROUND.questions[0]!;

test("points drop as the picture zooms out and the ladder multiplies them", () => {
  const play = { ...emptyPlay(), questionStartedAt: 0, roster: ["p1"], standings: { p1: { score: 0, ladder: 2 } } };
  const fast = applyGuessToQuestion(play, question, "p1", question.correct, 1000);
  assert.ok(fast);
  assert.equal(fast.play.byPlayer.p1?.points, Math.round(1000 * 2));
  assert.equal(fast.play.byPlayer.p1?.ladderDelta, 1);
  assert.equal(fast.play.standings.p1?.ladder, 3);

  const late = applyGuessToQuestion(play, question, "p1", question.correct, 9_000);
  assert.equal(zoomStep(9_000), 3);
  assert.equal(late?.play.byPlayer.p1?.points, Math.round(150 * 2));
});

test("a wrong guess is deducted, crossed off, and slides the ladder down one rung right away", () => {
  let play: PlayState = { ...emptyPlay(), questionStartedAt: 0, roster: ["p1"], standings: { p1: { score: 500, ladder: 2 } } };
  const wrong = applyGuessToQuestion(play, question, "p1", question.decoys[0]!, 500);
  assert.ok(wrong);
  play = wrong.play;
  assert.equal(play.byPlayer.p1?.correct, false);
  assert.equal(play.byPlayer.p1?.points, -200);
  assert.equal(play.standings.p1?.ladder, 1);

  const again = applyGuessToQuestion(play, question, "p1", question.decoys[0]!, 800);
  assert.equal(again, null);

  const right = applyGuessToQuestion(play, question, "p1", question.correct, 2500);
  assert.ok(right);
  assert.equal(right.play.byPlayer.p1?.correct, true);
  assert.equal(right.play.byPlayer.p1?.ladderDelta, 0);
  assert.equal(right.play.standings.p1?.ladder, 2);
  // Movie Snapshot keeps zooming out to the full picture even after everyone is correct.
  assert.equal(right.finished, false);
});

test("the question plays the full zoom-out even when every rostered player is correct, and ends after the last zoom", () => {
  const open = { ...emptyPlay(), questionStartedAt: 1000, roster: ["a", "b"], byPlayer: {} };
  assert.equal(questionShouldEnd(open, 5000), false);
  const one = {
    ...open,
    byPlayer: { a: { guesses: [], correct: true, points: 1, ladderDelta: 1 as const } },
  };
  assert.equal(questionShouldEnd(one, 5000), false);
  const both = {
    ...one,
    byPlayer: {
      ...one.byPlayer,
      b: { guesses: [], correct: true, points: 1, ladderDelta: 0 as const },
    },
  };
  assert.equal(questionShouldEnd(both, 2000), false);
  assert.equal(questionShouldEnd(open, 1000 + 9_000 + 4000), true);
});

test("the full picture is letterboxed and a close-up stays inside the photo", () => {
  const stage = { w: 1440, h: 810 };
  const image = { w: 1146, h: 907 };
  const focus = { x: 0.85, y: 0.65 };
  const full = zoomPlacement(image, stage, focus, 1);
  assert.ok(Math.abs(full.tx - (stage.w - full.dw) / 2) < 0.01);
  assert.ok(Math.abs(full.ty - (stage.h - full.dh) / 2) < 0.01);
  const tight = zoomPlacement(image, stage, focus, 6);
  assert.ok(tight.tx <= 0.01);
  assert.ok(tight.ty <= 0.01);
  assert.ok(tight.tx + tight.dw * 6 >= stage.w - 0.5);
  assert.ok(tight.ty + tight.dh * 6 >= stage.h - 0.5);
});

test("each question offers the correct title and three decoys", () => {
  assert.equal(MOVIE_ROUND.questions.length, 6);
  assert.equal(GAME_RULES.ladderRule, "clean-climb-or-slide");
  for (const item of MOVIE_ROUND.questions) {
    const choices = answerChoices(item);
    assert.equal(choices.length, 4);
    assert.ok(choices.includes(item.correct));
    assert.equal(new Set(choices).size, 4);
  }
});
