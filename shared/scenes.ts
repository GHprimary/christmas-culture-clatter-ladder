import { FINALE } from "./finaleRound";
import { FINALE_ROUND_INDEX, hasNextRound, roundCount, roundMeta } from "./roundCatalog";

/** Show scenes the TV walks through. Later rounds can append ids here. */

export type SceneId =
  | "lobby"
  | "greeting"
  | "projector"
  | "instructions"
  | "round-title"
  | "question"
  | "reveal"
  | "vote"
  | "open"
  | "ladder"
  | "winner";

export interface ShowState {
  scene: SceneId;
  /** Instruction page, or the question index inside the current round. */
  slide: number;
  /** 0 Movie Snapshot, 1 Song Snippet, 2 The Finale. */
  round: number;
}

export type SlideBlock = { kind: "line"; text: string } | { kind: "steps"; text: string; steps: string[] };

export const INSTRUCTION_SLIDES: SlideBlock[][] = [
  [
    { kind: "line", text: "First, you're going to answer each question on your phone." },
    { kind: "line", text: "The question or task will display on the big screen." },
    { kind: "line", text: "Correct answers move you 1 rung up the Christmas ladder—each step gives you a higher multiplier as you climb." },
  ],
  [
    { kind: "line", text: "Got a question wrong? You're going to move down one rung on the Christmas ladder." },
    { kind: "line", text: "Most points at the end of the game wins!" },
    { kind: "line", text: "Keep answering until you get it right. A wrong guess delays your next attempt. This is important." },
  ],
];

export const CURTAIN_CLOSE_MS = 1500;
export const CURTAIN_OPEN_MS = 1500;
export const GLIDE_MS = 1400;
export const REMOTE_MS = 700;
export const CLICK_MS = 400;

/** How long a scene must sit before Proceed will move on. Matches the TV animation. */
export const SCENE_HOLD_MS: Record<SceneId, number> = {
  lobby: 0,
  greeting: CURTAIN_CLOSE_MS + 200 + CURTAIN_OPEN_MS,
  projector: GLIDE_MS + REMOTE_MS + CLICK_MS + 500,
  instructions: 700,
  "round-title": CURTAIN_CLOSE_MS + 200 + CURTAIN_OPEN_MS,
  question: 1200,
  reveal: 2000,
  vote: 800,
  open: 2800,
  ladder: 800,
  winner: 0,
};

/** Second lectern line has no curtain, so Proceed only waits long enough to read it. */
export function sceneHoldMs(show: ShowState): number {
  if (show.scene === "greeting" && show.slide > 0) return 900;
  if (show.scene === "open") return FINALE.openMs;
  return SCENE_HOLD_MS[show.scene];
}

export function initialShow(): ShowState {
  return { scene: "lobby", slide: 0, round: 0 };
}

function moved(show: ShowState, scene: SceneId, slide = show.slide, round = show.round): ShowState {
  return { scene, slide, round };
}

export function advanceShow(show: ShowState): ShowState {
  if (show.scene === "lobby") return moved(show, "greeting", 0);
  if (show.scene === "greeting") {
    if (show.slide < 1) return moved(show, "greeting", 1);
    return moved(show, "projector", 0);
  }
  if (show.scene === "projector") return moved(show, "instructions", 1);
  if (
    show.scene === "round-title" ||
    show.scene === "vote" ||
    show.scene === "open" ||
    show.scene === "question" ||
    show.scene === "reveal" ||
    show.scene === "ladder" ||
    show.scene === "winner"
  ) {
    return afterRound(show);
  }
  const next = show.slide + 1;
  if (next < INSTRUCTION_SLIDES.length) return moved(show, "instructions", next);
  return moved(show, "round-title", 0, 0);
}

function afterRound(show: ShowState): ShowState {
  if (show.scene === "round-title") {
    return moved(show, show.round === FINALE_ROUND_INDEX ? "vote" : "question", 0);
  }
  if (show.scene === "vote") return moved(show, "open", 0);
  if (show.scene === "open") return moved(show, "question", 0);
  if (show.scene === "question") return moved(show, "reveal", show.slide);
  if (show.scene === "reveal" && show.slide + 1 < roundCount(show.round)) {
    return moved(show, "question", show.slide + 1);
  }
  if (show.scene === "reveal" && show.round === FINALE_ROUND_INDEX) return moved(show, "winner", 0);
  if (show.scene === "reveal" && hasNextRound(show.round)) return moved(show, "ladder", 0);
  if (show.scene === "ladder" && hasNextRound(show.round)) return moved(show, "round-title", 0, show.round + 1);
  return show;
}

export function sceneLabel(show: ShowState): string {
  if (show.scene === "lobby") return "Lobby. Press Proceed when everyone is in.";
  if (show.scene === "greeting" && show.slide < 1) return "Robert introduces himself.";
  if (show.scene === "greeting") return "Robert explains the game.";
  if (show.scene === "projector") return "The rules are on the screen.";
  const meta = roundMeta(show.round);
  if (show.scene === "round-title") return `${meta.kicker} is about to start.`;
  if (show.scene === "vote") return "Pick a suitcase. Proceed closes the vote.";
  if (show.scene === "open") return "Opening the winning suitcase.";
  if (show.scene === "question") return `${meta.title}. Skip if someone is stuck.`;
  if (show.scene === "reveal") return "Press Proceed for the next one.";
  if (show.scene === "ladder") return "Ladder review. Press Proceed to continue.";
  if (show.scene === "winner") return "The scores are in.";
  const page = show.slide + 1;
  if (page >= INSTRUCTION_SLIDES.length) return "That's the end of the rules.";
  return `Rules, page ${page} of ${INSTRUCTION_SLIDES.length}.`;
}
