import assert from "node:assert/strict";
import test from "node:test";
import { captionAt, mouthAt, type MouthCue } from "./hostMouth.ts";

const cues: MouthCue[] = [
  { start: 0, end: 0.2, value: "X" },
  { start: 0.2, end: 0.5, value: "F" },
  { start: 0.5, end: 0.8, value: "C" },
];

test("the mouth follows the cue that contains the audio clock", () => {
  assert.equal(mouthAt(cues, 0.1), "X");
  assert.equal(mouthAt(cues, 0.2), "F");
  assert.equal(mouthAt(cues, 0.49), "F");
  assert.equal(mouthAt(cues, 0.5), "C");
  assert.equal(mouthAt(cues, 0.8), "X");
  assert.equal(mouthAt(undefined, 1), "X");
});

test("captions step forward with the same clock", () => {
  const phrases = [
    { at: 0, text: "Welcome!" },
    { at: 3.7, text: "I am Robert Cane the Third!" },
  ];
  assert.equal(captionAt(phrases, "", 1), "Welcome!");
  assert.equal(captionAt(phrases, "", 3.7), "I am Robert Cane the Third!");
  assert.equal(captionAt(undefined, "Allow me to explain the game.", 0), "Allow me to explain the game.");
});
