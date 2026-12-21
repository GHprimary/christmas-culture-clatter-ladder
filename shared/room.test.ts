import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SPEC } from "./catalog.ts";
import { emptyRoom, reduce, type Player, type RoomState } from "./room.ts";
import { emptyPlay, MOVIE_ROUND, answerChoices, applyGuessToQuestion, type PlayState } from "./movieRound.ts";
import { currentPrompt, applyPromptGuess } from "./prompt.ts";
import { applyFace, randomSpec } from "./select.ts";

const player = {
  id: "player-abc-123",
  name: "Gage",
  spec: { ...DEFAULT_SPEC, base: "fox" as const },
  joinedAt: 10,
};

test("join then update keeps the original arrival time", () => {
  const joined = reduce(emptyRoom(), { type: "join", player });
  assert.equal(joined.events[0]?.type, "joined");
  assert.equal(joined.state.players.length, 1);
  assert.equal(joined.state.hostId, player.id);
  const again = reduce(joined.state, {
    type: "join",
    player: { ...player, name: "Ada", joinedAt: 99, spec: { ...DEFAULT_SPEC, base: "panda" } },
  });
  assert.equal(again.events[0]?.type, "updated");
  assert.equal(again.state.players[0]?.name, "Ada");
  assert.equal(again.state.players[0]?.joinedAt, 10);
  assert.equal(again.state.players[0]?.spec.base, "panda");
  assert.equal(again.state.hostId, player.id);
});

test("the second player does not take the host remote", () => {
  const first = reduce(emptyRoom(), { type: "join", player });
  const second = reduce(first.state, {
    type: "join",
    player: { ...player, id: "player-xyz-987", name: "Nia" },
  });
  assert.equal(second.state.hostId, player.id);
  assert.equal(second.events[0]?.type, "joined");
});

test("proceed walks lobby, greeting, projector, then instruction slides", () => {
  let state = emptyRoom();
  const steps = ["greeting", "greeting", "projector", "instructions"] as const;
  const slides = [0, 1, 0, 1];
  for (let i = 0; i < steps.length; i++) {
    const next = reduce(state, { type: "proceed" }, 10_000 + i * 10_000);
    assert.equal(next.state.show.scene, steps[i]);
    assert.equal(next.state.show.slide, slides[i]);
    state = next.state;
  }
  const title = reduce(state, { type: "proceed" }, 100_000);
  assert.equal(title.state.show.scene, "round-title");
});

test("proceed waits out the scene animation", () => {
  const entered = reduce(emptyRoom(), { type: "proceed" }, 1000);
  const early = reduce(entered.state, { type: "proceed" }, 1500);
  assert.equal(early.state.show.scene, "greeting");
  assert.equal(early.events.length, 0);
});

test("rejects an empty name", () => {
  const result = reduce(emptyRoom(), { type: "join", player: { ...player, name: "   " } });
  assert.equal(result.events[0]?.type, "error");
  assert.equal(result.state.players.length, 0);
});

test("face pieces combine and eyewear replaces eyewear", () => {
  let spec = { ...DEFAULT_SPEC };
  spec = applyFace(spec, "vipers");
  spec = applyFace(spec, "curly");
  spec = applyFace(spec, "diamond");
  assert.deepEqual(
    { eyewear: spec.eyewear, mustache: spec.mustache, grills: spec.grills },
    { eyewear: "vipers", mustache: "curly", grills: "diamond" },
  );
  spec = applyFace(spec, "round");
  assert.equal(spec.eyewear, "round");
  assert.equal(spec.mustache, "curly");
  assert.equal(spec.grills, "diamond");
  spec = applyFace(spec, "gold");
  assert.equal(spec.grills, "gold");
  spec = applyFace(spec, "none");
  assert.equal(spec.eyewear, "none");
  assert.equal(spec.mustache, "none");
  assert.equal(spec.grills, "none");
});

test("randomizer stays inside the catalogs", () => {
  const spec = randomSpec(() => 0.99);
  assert.equal(typeof spec.base, "string");
  assert.ok(spec.base.length > 0);
});

test("each wrong guess in one question drops a player one rung (movie, song, finale)", () => {
  const spec = { base: "snowman", headwear: "none", eyewear: "none", mustache: "none", grills: "none", outfit: "santa-suit" } as const;
  const player = { id: "player-aaaa-1", name: "Ann", spec: { ...spec }, joinedAt: 1 } as Player;
  const movie = MOVIE_ROUND.questions[0]!;
  const wrongMovie = answerChoices(movie).filter((c) => c !== movie.correct);

  // Movie Snapshot: two wrong guesses drop two rungs right away, and ending the question adds nothing.
  let play: PlayState = { ...emptyPlay(), questionStartedAt: 0, roster: [player.id], standings: { [player.id]: { score: 0, ladder: 3 } } };
  play = applyGuessToQuestion(play, movie, player.id, wrongMovie[0]!, 100)!.play;
  assert.equal(play.standings[player.id]?.ladder, 2);
  play = applyGuessToQuestion(play, movie, player.id, wrongMovie[1]!, 4000)!.play;
  assert.equal(play.standings[player.id]?.ladder, 1, "two wrong guesses = down two rungs");
  assert.equal(play.byPlayer[player.id]?.ladderDelta, -2);
  let state: RoomState = { ...emptyRoom(), players: [player], play, show: { scene: "question", slide: 0, round: 0 }, advancedAt: 0 };
  state = reduce(state, { type: "proceed" }, 60_000).state;
  assert.equal(state.show.scene, "reveal");
  assert.equal(state.play.standings[player.id]?.ladder, 1, "no extra drop when the question ends");

  // Movie Snapshot: two wrong guesses, then correct -> net down one.
  let play2: PlayState = { ...emptyPlay(), questionStartedAt: 0, roster: [player.id], standings: { [player.id]: { score: 0, ladder: 3 } } };
  play2 = applyGuessToQuestion(play2, movie, player.id, wrongMovie[0]!, 100)!.play;
  play2 = applyGuessToQuestion(play2, movie, player.id, wrongMovie[1]!, 4000)!.play;
  play2 = applyGuessToQuestion(play2, movie, player.id, movie.correct, 8000)!.play;
  assert.equal(play2.standings[player.id]?.ladder, 2, "two wrong then right = net -1");
  assert.equal(play2.byPlayer[player.id]?.ladderDelta, -1);

  // Floor at the bottom rung.
  let low: PlayState = { ...emptyPlay(), questionStartedAt: 0, roster: [player.id], standings: { [player.id]: { score: 0, ladder: 1 } } };
  low = applyGuessToQuestion(low, movie, player.id, wrongMovie[0]!, 100)!.play;
  low = applyGuessToQuestion(low, movie, player.id, wrongMovie[1]!, 4000)!.play;
  assert.equal(low.standings[player.id]?.ladder, 0);
  low = applyGuessToQuestion(low, movie, player.id, movie.correct, 8000)!.play;
  assert.equal(low.standings[player.id]?.ladder, 1);

  // Song Snippet and Finale: two wrong guesses, never correct, question ends by tick.
  for (const round of [1, 2]) {
    const start: PlayState = { ...emptyPlay(), questionStartedAt: 0, roster: [player.id], standings: { [player.id]: { score: 0, ladder: 3 } }, category: 0 };
    const show = { scene: "question" as const, slide: 0, round };
    const prompt = currentPrompt(show, start)!;
    const wrongs = prompt.choices.filter((c) => c !== prompt.correct);
    let p = applyPromptGuess(start, show, player.id, wrongs[0]!, 100)!.play;
    p = applyPromptGuess(p, show, player.id, wrongs[1]!, 5000)!.play;
    assert.equal(p.standings[player.id]?.ladder, 1, "round " + round + ": two wrong guesses = down two");
    let st: RoomState = { ...emptyRoom(), players: [player], play: p, show, advancedAt: 0 };
    st = reduce(st, { type: "tick" }, 600_000).state;
    assert.equal(st.show.scene, "reveal");
    assert.equal(st.play.standings[player.id]?.ladder, 1, "round " + round + ": no extra drop at the end");
    // Two wrong then right = net -1.
    let q = applyPromptGuess(start, show, player.id, wrongs[0]!, 100)!.play;
    q = applyPromptGuess(q, show, player.id, wrongs[1]!, 5000)!.play;
    q = applyPromptGuess(q, show, player.id, prompt.correct, 9000)!.play;
    assert.equal(q.standings[player.id]?.ladder, 2, "round " + round + ": two wrong then right = net -1");
  }
});

test("Skip on the Grinch question goes to its reveal, and Next moves on to the next question", () => {
  assert.equal(MOVIE_ROUND.questions[1]?.id, "grinch");
  let state: RoomState = { ...emptyRoom(), show: { scene: "question", slide: 1, round: 0 }, advancedAt: 0 };
  state = reduce(state, { type: "proceed" }, 10_000).state;
  assert.equal(state.show.scene, "reveal");
  assert.equal(state.show.slide, 1);
  // Too soon after arriving: held, but a later press works.
  const early = reduce(state, { type: "proceed" }, 10_100).state;
  assert.equal(early.show.scene, "reveal");
  state = reduce(state, { type: "proceed" }, 20_000).state;
  assert.equal(state.show.scene, "question");
  assert.equal(state.show.slide, 2);
});
