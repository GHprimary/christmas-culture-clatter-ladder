import {
  BASE_IDS,
  DEFAULT_SPEC,
  EYEWEAR_IDS,
  GRILLS_IDS,
  HEADWEAR_IDS,
  MUSTACHE_IDS,
  OUTFIT_IDS,
  type BaseId,
  type CharacterSpec,
  type EyewearId,
  type GrillsId,
  type HeadwearId,
  type MustacheId,
  type OutfitId,
} from "./catalog";
import { FINALE, pickCategory, voteCounts } from "./finaleRound";
import { slideUnsolved } from "./songRound";
import { emptyPlay, preparePlay, type PlayState } from "./movieRound";
import { applyPromptGuess, promptShouldEnd } from "./prompt";
import { roundMeta } from "./roundCatalog";
import { CURTAIN_CLOSE_MS, CURTAIN_OPEN_MS, advanceShow, initialShow, sceneHoldMs, type ShowState } from "./scenes";

export interface Player {
  id: string;
  name: string;
  spec: CharacterSpec;
  joinedAt: number;
}

export interface RoomState {
  players: Player[];
  show: ShowState;
  /** First player to join. Their phone is a host remote. */
  hostId: string | null;
  advancedAt: number;
  play: PlayState;
}

export function emptyRoom(): RoomState {
  return { players: [], show: initialShow(), hostId: null, advancedAt: 0, play: emptyPlay() };
}

export type ClientMsg =
  | { type: "host" }
  | { type: "join"; player: Player }
  | { type: "leave"; id: string }
  | { type: "proceed" }
  | { type: "answer"; playerId: string; choice: string }
  | { type: "vote"; playerId: string; category: number }
  | { type: "tick" };

export type ServerMsg =
  | { type: "snapshot"; players: Player[]; show: ShowState; hostId: string | null; advancedAt: number; play: PlayState }
  | { type: "joined"; player: Player; hostId: string | null }
  | { type: "updated"; player: Player }
  | { type: "left"; id: string }
  | { type: "scene"; show: ShowState; advancedAt: number; play: PlayState }
  | { type: "play"; show: ShowState; play: PlayState }
  | { type: "error"; message: string };

export function snapshotOf(state: RoomState): ServerMsg {
  return {
    type: "snapshot",
    players: state.players,
    show: state.show,
    hostId: state.hostId,
    advancedAt: state.advancedAt,
    play: state.play,
  };
}

function enterShow(state: RoomState, show: ShowState, now: number): RoomState {
  let play = state.play;
  // Leaving a question (time up, everyone done, or host Skip/Next): settle the ladder once.
  // Wrong guesses never move the ladder by themselves, so nobody drops more than one rung per question.
  if (state.show.scene === "question" && show.scene !== "question") play = slideUnsolved(play);
  play = preparePlay(play, state.players.map((player) => player.id), state.show, show, now);
  if (state.show.scene === "vote" && show.scene === "open" && play.category == null) {
    play = { ...play, category: pickCategory(voteCounts(play.votes)) };
  }
  return { ...state, show, advancedAt: now, play };
}

function sceneMessage(state: RoomState): ServerMsg {
  return { type: "scene", show: state.show, advancedAt: state.advancedAt, play: state.play };
}

const MAX_PLAYERS = 24;

function oneOf<T extends string>(list: readonly T[], value: unknown, fallback: T): T {
  return typeof value === "string" && (list as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function sanitizeSpec(input: unknown): CharacterSpec | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const base = oneOf(BASE_IDS, raw.base, "snowman");
  if (raw.base !== base) return null;
  return {
    base: base as BaseId,
    headwear: oneOf(HEADWEAR_IDS, raw.headwear, "none") as HeadwearId,
    eyewear: oneOf(EYEWEAR_IDS, raw.eyewear, "none") as EyewearId,
    mustache: oneOf(MUSTACHE_IDS, raw.mustache, "none") as MustacheId,
    grills: oneOf(GRILLS_IDS, raw.grills, "none") as GrillsId,
    outfit: oneOf(OUTFIT_IDS, raw.outfit, "santa-suit") as OutfitId,
  };
}

export function sanitizePlayer(input: unknown): Player | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  if (typeof raw.id !== "string" || !/^[a-zA-Z0-9-]{8,80}$/.test(raw.id)) return null;
  if (typeof raw.name !== "string") return null;
  const name = raw.name.replace(/\s+/g, " ").trim().slice(0, 16);
  if (!name) return null;
  const spec = sanitizeSpec(raw.spec);
  if (!spec) return null;
  const joinedAt = typeof raw.joinedAt === "number" && Number.isFinite(raw.joinedAt) ? raw.joinedAt : Date.now();
  return { id: raw.id, name, spec, joinedAt };
}

export function reduce(
  state: RoomState,
  msg: ClientMsg,
  now = Date.now(),
): { state: RoomState; events: ServerMsg[] } {
  if (msg.type === "host") {
    return { state, events: [snapshotOf(state)] };
  }
  if (msg.type === "leave") {
    return {
      state: { ...state, players: state.players.filter((p) => p.id !== msg.id) },
      events: [{ type: "left", id: msg.id }],
    };
  }
  if (msg.type === "proceed") {
    const elapsed = now - state.advancedAt;
    if (elapsed < sceneHoldMs(state.show)) return { state, events: [] };
    const show = advanceShow(state.show);
    if (sameShow(show, state.show)) return { state, events: [] };
    const next = enterShow(state, show, now);
    return { state: next, events: [sceneMessage(next)] };
  }
  if (msg.type === "tick") {
    return onTick(state, now);
  }
  if (msg.type === "answer") {
    return onAnswer(state, msg.playerId, msg.choice, now);
  }
  if (msg.type === "vote") {
    return onVote(state, msg.playerId, msg.category, now);
  }
  if (msg.type === "join") {
    const player = sanitizePlayer(msg.player);
    if (!player) {
      return { state, events: [{ type: "error", message: "Add a name and a character first." }] };
    }
    const existing = state.players.find((p) => p.id === player.id);
    if (!existing && state.players.length >= MAX_PLAYERS) {
      return { state, events: [{ type: "error", message: "This room is full." }] };
    }
    if (existing) {
      const next = { ...player, joinedAt: existing.joinedAt };
      return {
        state: { ...state, players: state.players.map((p) => (p.id === player.id ? next : p)) },
        events: [{ type: "updated", player: next }],
      };
    }
    const hostId = state.hostId ?? player.id;
    const standings = { ...state.play.standings };
    if (!standings[player.id]) standings[player.id] = { score: 0, ladder: 0 };
    return {
      state: { ...state, hostId, players: [...state.players, player], play: { ...state.play, standings } },
      events: [{ type: "joined", player, hostId }],
    };
  }
  return { state, events: [] };
}

function onAnswer(state: RoomState, playerId: string, choice: string, now: number): { state: RoomState; events: ServerMsg[] } {
  if (state.show.scene !== "question") return { state, events: [] };
  if (!state.players.some((player) => player.id === playerId)) return { state, events: [] };
  const result = applyPromptGuess(state.play, state.show, playerId, choice, now);
  if (!result) return { state, events: [] };
  let next: RoomState = { ...state, play: result.play };
  if (result.finished) {
    next = enterShow(next, advanceShow(next.show), now);
    return { state: next, events: [sceneMessage(next)] };
  }
  return { state: next, events: [{ type: "play", show: next.show, play: next.play }] };
}

function onVote(state: RoomState, playerId: string, category: number, now: number): { state: RoomState; events: ServerMsg[] } {
  if (state.show.scene !== "vote") return { state, events: [] };
  if (!state.players.some((player) => player.id === playerId)) return { state, events: [] };
  if (!Number.isInteger(category) || category < 0 || category >= FINALE.categories.length) return { state, events: [] };
  if (state.play.votes[playerId] != null) return { state, events: [] };
  const votes = { ...state.play.votes, [playerId]: category };
  const play = { ...state.play, votes };
  const nextState = { ...state, play };
  const roster = play.roster;
  const allIn = roster.length > 0 && roster.every((id) => votes[id] != null);
  if (!allIn) return { state: nextState, events: [{ type: "play", show: state.show, play }] };
  const next = enterShow(nextState, advanceShow(nextState.show), now);
  return { state: next, events: [sceneMessage(next)] };
}

function sameShow(a: ShowState, b: ShowState): boolean {
  return a.scene === b.scene && a.slide === b.slide && a.round === b.round;
}

function onTick(state: RoomState, now: number): { state: RoomState; events: ServerMsg[] } {
  if (state.show.scene === "round-title") {
    const titleReady = state.advancedAt + CURTAIN_CLOSE_MS + 200 + CURTAIN_OPEN_MS + roundMeta(state.show.round).titleReadMs;
    if (now < titleReady) return { state, events: [] };
  } else if (state.show.scene === "question") {
    if (!promptShouldEnd(state.show, state.play, now)) return { state, events: [] };
  } else if (state.show.scene === "vote") {
    const roster = state.play.roster;
    if (roster.length === 0 || !roster.every((id) => state.play.votes[id] != null)) return { state, events: [] };
  } else if (state.show.scene === "open") {
    if (now < state.advancedAt + FINALE.openMs) return { state, events: [] };
  } else {
    return { state, events: [] };
  }
  const show = advanceShow(state.show);
  if (sameShow(show, state.show)) return { state, events: [] };
  const next = enterShow(state, show, now);
  return { state: next, events: [sceneMessage(next)] };
}

export function emptySpec(): CharacterSpec {
  return { ...DEFAULT_SPEC };
}
