import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SPEC } from "./catalog.ts";
import { FINALE, finaleChoices, finaleCorrect, finalePoints, finaleQuestion, pickCategory, playedQuestions } from "./finaleRound.ts";
import { emptyPlay } from "./movieRound.ts";
import { emptyRoom, reduce } from "./room.ts";

const gage = {
  id: "player-abc-123",
  name: "Gage",
  spec: { ...DEFAULT_SPEC, base: "fox" as const },
  joinedAt: 10,
};

test("finale points shrink with the clock and the first five questions are played", () => {
  assert.equal(FINALE.answerMode, "retry");
  assert.equal(FINALE.categories.length, 3);
  assert.equal(finalePoints(0), 1000);
  assert.equal(finalePoints(FINALE.questionMs), FINALE.pointsAtEnd);
  assert.ok(finalePoints(1000) < finalePoints(0));
  assert.equal(FINALE.categories.map((category) => category.name).join(", "), "Christmas History, Actors, Emoji Blitz");
  assert.equal(playedQuestions(2).length, 5);
  assert.ok((FINALE.categories[2]?.questions.length ?? 0) >= 5);
  assert.equal(finaleCorrect(finaleQuestion(0, 0)!), "Germany");
  const emoji = finaleQuestion(2, 0)!;
  assert.equal(emoji.prompt, "Name that movie!");
  assert.equal(emoji.text, "✈️👨‍👩‍👧‍👦➖👦🪤");
  assert.equal(finaleCorrect(emoji), "Home Alone");
  const choices = finaleChoices(emoji);
  assert.deepEqual([...choices].sort(), [...emoji.answers].sort());
  const movies = [0, 1, 2].map((slide) => finaleChoices(finaleQuestion(2, slide)!));
  assert.ok(movies.some((row, slide) => row[0] !== finaleCorrect(finaleQuestion(2, slide)!)));
  const history = [0, 1, 2].map((slide) => finaleChoices(finaleQuestion(0, slide)!));
  assert.ok(history.some((row, slide) => row[0] !== finaleCorrect(finaleQuestion(0, slide)!)));
});

test("a tie spotlights one of the tied suitcases", () => {
  assert.equal(pickCategory([2, 2, 0], () => 0), 0);
  assert.equal(pickCategory([2, 2, 0], () => 0.9), 1);
  assert.equal(pickCategory([0, 0, 0], () => 0.5), 1);
});

test("votes open the winning suitcase, and the last finale question waits for the podium", () => {
  const nia = { ...gage, id: "player-xyz-987", name: "Nia" };
  const voting = {
    ...emptyRoom(),
    show: { scene: "vote" as const, slide: 0, round: 2 },
    players: [gage, nia],
    play: { ...emptyPlay(), roster: [gage.id, nia.id] },
  };
  const one = reduce(voting, { type: "vote", playerId: gage.id, category: 0 }, 1_000);
  assert.equal(one.state.show.scene, "vote");
  const opened = reduce(one.state, { type: "vote", playerId: nia.id, category: 0 }, 1_100);
  assert.equal(opened.state.show.scene, "open");
  assert.equal(opened.state.play.category, 0);

  const early = reduce(one.state, { type: "proceed" }, 5_000);
  assert.equal(early.state.show.scene, "open");
  assert.equal(early.state.play.category, 0);

  const last = emptyRoom();
  // Five finale questions: reveal of question 3 continues to question 4.
  const third = emptyRoom();
  third.show = { scene: "reveal", slide: 2, round: 2 };
  third.advancedAt = 0;
  assert.equal(reduce(third, { type: "proceed" }, 90_000).state.show.scene, "question");
  last.show = { scene: "reveal", slide: 4, round: 2 };
  last.advancedAt = 0;
  assert.equal(reduce(last, { type: "tick" }, 90_000).state.show.scene, "reveal");
  assert.equal(reduce(last, { type: "proceed" }, 90_000).state.show.scene, "winner");

  const songs = emptyRoom();
  songs.show = { scene: "reveal", slide: 3, round: 1 };
  songs.advancedAt = 0;
  const review = reduce(songs, { type: "proceed" }, 5_000);
  assert.equal(review.state.show.scene, "ladder");
  assert.equal(review.state.show.round, 1);
  const title = reduce(review.state, { type: "proceed" }, 10_000);
  assert.equal(title.state.show.scene, "round-title");
  assert.equal(title.state.show.round, 2);
});
