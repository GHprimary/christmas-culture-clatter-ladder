import assert from "node:assert/strict";
import test from "node:test";
import { emptyRoom, reduce } from "./room.ts";
import { emptyPlay } from "./movieRound.ts";
import { songDeadline, songPhase, slideUnsolved, SONG_ROUND } from "./songRound.ts";

test("each song clip starts over and scores less as it gets longer", () => {
  assert.equal(SONG_ROUND.songs.length, 4);
  assert.equal(SONG_ROUND.clips.map((clip) => clip.seconds).join(","), "0.5,1.5,3,5.7");
  const first = songPhase(400);
  assert.equal(first.playing, true);
  assert.equal(first.clip, 0);
  assert.equal(first.points, 1000);
  // Clip 1 is 0.5s, then a 3s pause.
  const pause = songPhase(700);
  assert.equal(pause.playing, false);
  assert.equal(pause.points, 1000);
  assert.equal(songPhase(3400).playing, false);
  // Clip 2 (1.5s) starts at 3.5s.
  const second = songPhase(3600);
  assert.equal(second.playing, true);
  assert.equal(second.clip, 1);
  assert.equal(second.points, 700);
  // Clip 3 (3s) starts at 3.5 + 1.5 + 3 = 8s.
  const third = songPhase(9000);
  assert.equal(third.playing, true);
  assert.equal(third.clip, 2);
  assert.equal(third.points, 450);
  // Clip 4 (5s) starts at 11 + 3 = 14s and ends at 19.7s.
  const fourth = songPhase(15000);
  assert.equal(fourth.playing, true);
  assert.equal(fourth.clip, 3);
  assert.equal(fourth.points, 250);
  const grace = songPhase(19900);
  assert.equal(grace.playing, false);
  assert.equal(grace.points, 120);
  assert.equal(SONG_ROUND.pauseMs, 3000);
  assert.equal(songDeadline(0), 500 + 3000 + 1500 + 3000 + 3000 + 3000 + 5700 + 4000);
});

test("a player who misses a song slides one rung when the last pass ends", () => {
  const play = slideUnsolved({
    ...emptyPlay(),
    roster: ["fast", "stuck"],
    standings: {
      fast: { score: 1000, ladder: 2 },
      stuck: { score: 200, ladder: 2 },
    },
    byPlayer: {
      fast: { guesses: [], correct: true, points: 1000, ladderDelta: 1, lockedUntil: null },
    },
  });
  assert.equal(play.standings.fast?.ladder, 2);
  assert.equal(play.standings.stuck?.ladder, 1);
  assert.equal(play.byPlayer.stuck?.ladderDelta, -1);
  assert.equal(SONG_ROUND.missSlide, true);
  const answers = SONG_ROUND.songs.map((song) => song.correct);
  assert.deepEqual(answers, [
    "Deck the Halls",
    "Jingle Bell Rock",
    "All I Want for Christmas Is You",
    "Feliz Navidad",
  ]);
  assert.ok(SONG_ROUND.songs.every((song) => song.start === 0));
  const decoys = SONG_ROUND.songs.flatMap((song) => song.decoys);
  assert.equal(new Set(decoys).size, decoys.length);
  assert.ok(decoys.every((title) => !answers.includes(title)));
});

test("the reveal waits for Proceed, and the host can skip a stuck question", () => {
  const waiting = emptyRoom();
  waiting.show = { scene: "reveal", slide: 0, round: 0 };
  waiting.advancedAt = 0;
  const stayed = reduce(waiting, { type: "tick" }, 60_000);
  assert.equal(stayed.state.show.scene, "reveal");
  assert.equal(stayed.events.length, 0);
  const next = reduce(waiting, { type: "proceed" }, 60_000);
  assert.equal(next.state.show.scene, "question");
  assert.equal(next.state.show.slide, 1);

  const last = emptyRoom();
  last.show = { scene: "reveal", slide: 5, round: 0 };
  last.advancedAt = 0;
  const review = reduce(last, { type: "proceed" }, 60_000);
  assert.equal(review.state.show.scene, "ladder");
  const round2 = reduce(review.state, { type: "proceed" }, 70_000);
  assert.equal(round2.state.show.scene, "round-title");
  assert.equal(round2.state.show.round, 1);

  const stuck = emptyRoom();
  stuck.show = { scene: "question", slide: 0, round: 1 };
  stuck.advancedAt = 0;
  stuck.play = { ...stuck.play, questionStartedAt: 0, roster: ["p1"] };
  const skipped = reduce(stuck, { type: "proceed" }, 5_000);
  assert.equal(skipped.state.show.scene, "reveal");
  assert.equal(skipped.state.show.round, 1);
});
