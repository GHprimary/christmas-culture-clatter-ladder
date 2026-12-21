import type { BaseId } from "../../shared/catalog";

export interface Pt {
  x: number;
  y: number;
}

export interface Anchors {
  cx: number;
  head: { cx: number; cy: number; rx: number; ry: number };
  hat: { x: number; y: number; s: number };
  eyeL: Pt;
  eyeR: Pt;
  eyeScale: number;
  nose: Pt;
  mustache: { x: number; y: number; s: number };
  mouth: { x: number; y: number; s: number };
  kind: "human" | "round";
  torso: { cx: number; top: number; w: number; h: number };
  shoulderL: Pt;
  shoulderR: Pt;
  handL: Pt;
  handR: Pt;
  hipL: Pt;
  hipR: Pt;
  footL: Pt;
  footR: Pt;
  armW: number;
  legW: number;
}

export type EyeKind = "cute" | "coal" | "socket" | "grinch" | "soft";
export type MouthKind = "smile" | "open" | "beak" | "icing" | "scowl" | "w" | "skeleton" | "none";
export type NoseKind = "none" | "dot" | "round" | "carrot" | "beak" | "button" | "pointy" | "snout";
export type EarKind = "none" | "elf" | "human" | "round" | "bat" | "deer" | "fox" | "bear" | "droop";
export type LimbKind = "arm" | "stick" | "flipper" | "bone";
export type LegKind = "legs" | "feet" | "none";
export type HeadKind = "ellipse" | "pear" | "skull" | "none";

export interface Meta {
  skin: string;
  body: string;
  belly?: string;
  limb: string;
  hand: string;
  foot: string;
  limbKind: LimbKind;
  legKind: LegKind;
  ear: EarKind;
  earFill?: string;
  innerEar?: string;
  eye: EyeKind;
  mouth: MouthKind;
  nose: NoseKind;
  noseColor: string;
  muzzle?: string;
  head: HeadKind;
  cheeks?: string;
  brows: "none" | "soft" | "bushy" | "white" | "grinch";
  lashes?: boolean;
}

interface LayoutInput {
  headCy: number;
  headRx: number;
  headRy: number;
  eyeDx?: number;
  eyeDy?: number;
  eyeScale?: number;
  nose?: Pt;
  noseDy?: number;
  mouth?: Pt;
  mouthDy?: number;
  kind?: "human" | "round";
  torsoTop: number;
  torsoH: number;
  torsoW: number;
  shoulderY?: number;
  handY?: number;
  handSpread?: number;
  shoulderL?: Pt;
  shoulderR?: Pt;
  handL?: Pt;
  handR?: Pt;
  footY?: number;
  footSpread?: number;
  armW?: number;
  legW?: number;
}

/** Bottom of every character's body (was stretched down to 316). */
export const TORSO_BOTTOM = 262;

function layout(p: LayoutInput): Anchors {
  const cx = 120;
  const nose = p.nose ?? { x: cx, y: p.headCy + (p.noseDy ?? p.headRy * 0.32) };
  const mouth = p.mouth ?? { x: cx, y: p.headCy + (p.mouthDy ?? p.headRy * 0.58) };
  // Head sits on the torso: the chin overlaps the top of the rounded triangle.
  const torsoTop = p.headCy + p.headRy - 14;
  // Shorter, compact bodies: every base ends at the same bottom line so all characters share one height.
  const torsoH = Math.max(84, TORSO_BOTTOM - torsoTop);
  const torsoW = Math.max(p.torsoW, 78);
  const shoulderY = torsoTop + 22;
  const handY = torsoTop + torsoH * 0.48;
  const handSpread = torsoW * 0.7;
  const hipY = torsoTop + torsoH - 2;
  const footY = p.footY ?? 322;
  const footSpread = p.footSpread ?? Math.max(16, torsoW * 0.22);
  const eyeDx = p.eyeDx ?? p.headRx * 0.34;
  const eyeDy = p.eyeDy ?? -p.headRy * 0.06;
  return {
    cx,
    head: { cx, cy: p.headCy, rx: p.headRx, ry: p.headRy },
    hat: { x: cx, y: p.headCy - p.headRy, s: p.headRx / 40 },
    eyeL: { x: cx - eyeDx, y: p.headCy + eyeDy },
    eyeR: { x: cx + eyeDx, y: p.headCy + eyeDy },
    eyeScale: p.eyeScale ?? Math.max(0.9, p.headRx / 40),
    nose,
    mustache: { x: nose.x, y: nose.y + 8, s: p.headRx / 40 },
    mouth: { x: mouth.x, y: mouth.y, s: Math.max(0.82, p.headRx / 46) },
    kind: p.kind ?? "human",
    torso: { cx, top: torsoTop, w: torsoW, h: torsoH },
    shoulderL: { x: cx - torsoW * 0.32, y: shoulderY },
    shoulderR: { x: cx + torsoW * 0.32, y: shoulderY },
    handL: { x: cx - handSpread, y: handY },
    handR: { x: cx + handSpread, y: handY },
    hipL: { x: cx - torsoW * 0.18, y: hipY },
    hipR: { x: cx + torsoW * 0.18, y: hipY },
    footL: { x: cx - footSpread, y: footY },
    footR: { x: cx + footSpread, y: footY },
    armW: p.armW ?? 11,
    legW: p.legW ?? 12,
  };
}

const human = {
  headCy: 118,
  headRx: 40,
  headRy: 42,
  torsoTop: 168,
  torsoH: 108,
  torsoW: 86,
} satisfies LayoutInput;

const deer = layout({
  ...human,
  headRx: 42,
  headRy: 40,
  torsoW: 90,
  nose: { x: 120, y: 146 },
  mouth: { x: 120, y: 160 },
  eyeDy: -8,
});

const frenchie = layout({
  headCy: 122,
  headRx: 46,
  headRy: 40,
  torsoTop: 170,
  torsoH: 100,
  torsoW: 96,
  nose: { x: 120, y: 150 },
  mouth: { x: 120, y: 164 },
  eyeDy: -6,
  armW: 12,
  legW: 13,
});

export const CAST: Record<BaseId, { anchors: Anchors; meta: Meta }> = {
  snowman: {
    anchors: layout({
      headCy: 108,
      headRx: 34,
      headRy: 34,
      torsoTop: 146,
      torsoH: 78,
      torsoW: 78,
      kind: "round",
      eyeDy: -2,
      nose: { x: 120, y: 118 },
      mouth: { x: 120, y: 132 },
      shoulderL: { x: 84, y: 176 },
      shoulderR: { x: 156, y: 176 },
      handL: { x: 42, y: 142 },
      handR: { x: 198, y: 142 },
      armW: 5,
      legW: 8,
    }),
    meta: {
      skin: "#f7fbff",
      body: "#f7fbff",
      limb: "#6b4423",
      hand: "#6b4423",
      foot: "#f7fbff",
      limbKind: "stick",
      legKind: "none",
      ear: "none",
      eye: "coal",
      mouth: "smile",
      nose: "carrot",
      noseColor: "#ff8a1e",
      head: "none",
      brows: "none",
    },
  },
  elf: {
    anchors: layout({
      headCy: 112,
      headRx: 40,
      headRy: 42,
      torsoTop: 162,
      torsoH: 96,
      torsoW: 72,
      footY: 308,
      eyeScale: 1.2,
      eyeDy: -4,
      armW: 10,
      legW: 11,
    }),
    meta: {
      skin: "#ffe0c4",
      body: "#ffe0c4",
      limb: "#ffe0c4",
      hand: "#ffe0c4",
      foot: "#f0b090",
      limbKind: "arm",
      legKind: "legs",
      ear: "elf",
      eye: "cute",
      mouth: "smile",
      nose: "dot",
      noseColor: "#f0a888",
      head: "ellipse",
      cheeks: "#ff8fa3",
      brows: "soft",
    },
  },
  reindeer: {
    anchors: deer,
    meta: {
      skin: "#c4844a",
      body: "#b8753b",
      belly: "#f3e2c8",
      limb: "#a86b3c",
      hand: "#6b4428",
      foot: "#5c3a22",
      limbKind: "arm",
      legKind: "legs",
      ear: "deer",
      earFill: "#c4844a",
      innerEar: "#e7b7b0",
      eye: "cute",
      mouth: "w",
      nose: "snout",
      noseColor: "#2a211c",
      muzzle: "#f3e2c8",
      head: "ellipse",
      brows: "none",
    },
  },
  polar: {
    anchors: layout({
      headCy: 116,
      headRx: 46,
      headRy: 42,
      torsoTop: 164,
      torsoH: 112,
      torsoW: 112,
      armW: 14,
      legW: 15,
      eyeDy: -4,
    }),
    meta: {
      skin: "#f5f8fc",
      body: "#f7fbff",
      belly: "#e6eef6",
      limb: "#f7fbff",
      hand: "#f7fbff",
      foot: "#d5dee8",
      limbKind: "arm",
      legKind: "legs",
      ear: "bear",
      earFill: "#f7fbff",
      innerEar: "#f3c1c8",
      eye: "cute",
      mouth: "smile",
      nose: "button",
      noseColor: "#1c1c1c",
      head: "ellipse",
      brows: "none",
    },
  },
  panda: {
    anchors: layout({
      headCy: 114,
      headRx: 46,
      headRy: 42,
      torsoTop: 164,
      torsoH: 108,
      torsoW: 104,
      armW: 13,
      legW: 14,
      eyeDy: -2,
    }),
    meta: {
      skin: "#fffdf8",
      body: "#fffdf8",
      belly: "#fffdf8",
      limb: "#1c1c1c",
      hand: "#1c1c1c",
      foot: "#1c1c1c",
      limbKind: "arm",
      legKind: "legs",
      ear: "bear",
      earFill: "#1c1c1c",
      innerEar: "#fffdf8",
      eye: "cute",
      mouth: "smile",
      nose: "button",
      noseColor: "#1c1c1c",
      head: "ellipse",
      brows: "none",
    },
  },
  narwhal: {
    anchors: layout({
      headCy: 138,
      headRx: 50,
      headRy: 36,
      torsoTop: 168,
      torsoH: 86,
      torsoW: 84,
      kind: "round",
      eyeDy: -4,
      nose: { x: 120, y: 156 },
      mouth: { x: 120, y: 168 },
      shoulderL: { x: 58, y: 196 },
      shoulderR: { x: 182, y: 196 },
      handL: { x: 36, y: 242 },
      handR: { x: 204, y: 242 },
      armW: 12,
    }),
    meta: {
      skin: "#d7f0fb",
      body: "#6eb0d4",
      belly: "#f4fbff",
      limb: "#6eb0d4",
      hand: "#6eb0d4",
      foot: "#6eb0d4",
      limbKind: "flipper",
      legKind: "none",
      ear: "none",
      eye: "cute",
      mouth: "smile",
      nose: "none",
      noseColor: "#6eb0d4",
      head: "none",
      cheeks: "#f3b7c4",
      brows: "none",
    },
  },
  santa: {
    anchors: layout({
      headCy: 108,
      headRx: 44,
      headRy: 40,
      torsoTop: 160,
      torsoH: 116,
      torsoW: 114,
      nose: { x: 120, y: 124 },
      mouth: { x: 120, y: 148 },
      armW: 13,
      legW: 14,
    }),
    meta: {
      skin: "#ffc7a8",
      body: "#ffd0b4",
      limb: "#ffc7a8",
      hand: "#ffc7a8",
      foot: "#f0b090",
      limbKind: "arm",
      legKind: "legs",
      ear: "human",
      eye: "soft",
      mouth: "none",
      nose: "round",
      noseColor: "#ffb090",
      head: "ellipse",
      cheeks: "#ff8b8b",
      brows: "white",
    },
  },
  mrs: {
    anchors: layout({
      headCy: 112,
      headRx: 42,
      headRy: 40,
      torsoTop: 162,
      torsoH: 108,
      torsoW: 100,
      eyeDy: -2,
      armW: 12,
      legW: 13,
    }),
    meta: {
      skin: "#ffcbb0",
      body: "#ffd3bb",
      limb: "#ffcbb0",
      hand: "#ffcbb0",
      foot: "#f0b090",
      limbKind: "arm",
      legKind: "legs",
      ear: "human",
      eye: "soft",
      mouth: "smile",
      nose: "dot",
      noseColor: "#f0a888",
      head: "ellipse",
      cheeks: "#ff9aa8",
      brows: "white",
      lashes: true,
    },
  },
  gingerbread: {
    anchors: layout({
      headCy: 104,
      headRx: 36,
      headRy: 34,
      torsoTop: 146,
      torsoH: 100,
      torsoW: 84,
      armW: 12,
      legW: 13,
      handSpread: 78,
      eyeDy: -2,
    }),
    meta: {
      skin: "#d3924e",
      body: "#d3924e",
      limb: "#d3924e",
      hand: "#d3924e",
      foot: "#c07d3c",
      limbKind: "arm",
      legKind: "legs",
      ear: "none",
      eye: "cute",
      mouth: "icing",
      nose: "none",
      noseColor: "#d3924e",
      head: "ellipse",
      brows: "none",
    },
  },
  gnome: {
    anchors: layout({
      headCy: 126,
      headRx: 40,
      headRy: 36,
      torsoTop: 176,
      torsoH: 86,
      torsoW: 92,
      footY: 316,
      nose: { x: 120, y: 142 },
      mouth: { x: 120, y: 168 },
      eyeDy: -2,
      armW: 11,
      legW: 12,
    }),
    meta: {
      skin: "#ffc7a8",
      body: "#ffd0b4",
      limb: "#ffc7a8",
      hand: "#ffc7a8",
      foot: "#c47a3a",
      limbKind: "arm",
      legKind: "legs",
      ear: "human",
      eye: "cute",
      mouth: "none",
      nose: "round",
      noseColor: "#ffb090",
      head: "ellipse",
      cheeks: "#ff9aa2",
      brows: "bushy",
    },
  },
  "frenchie-grey": {
    anchors: frenchie,
    meta: {
      skin: "#3a363a",
      body: "#3a363a",
      belly: "#554f56",
      limb: "#3a363a",
      hand: "#2a272b",
      foot: "#3e444c",
      limbKind: "arm",
      legKind: "legs",
      ear: "bat",
      earFill: "#5e656e",
      innerEar: "#c98b93",
      eye: "cute",
      mouth: "w",
      nose: "snout",
      noseColor: "#1c1c1c",
      muzzle: "#4a5058",
      head: "ellipse",
      brows: "none",
    },
  },
  "frenchie-cream": {
    anchors: frenchie,
    meta: {
      skin: "#e8c39e",
      body: "#e8c39e",
      belly: "#fff3df",
      limb: "#f0d0a4",
      hand: "#e7c49a",
      foot: "#c9a27a",
      limbKind: "arm",
      legKind: "legs",
      ear: "bat",
      earFill: "#f0d0a4",
      innerEar: "#e7b4b4",
      eye: "cute",
      mouth: "w",
      nose: "snout",
      noseColor: "#3a2a24",
      muzzle: "#e7c49a",
      head: "ellipse",
      brows: "none",
    },
  },
  pug: {
    anchors: layout({
      headCy: 120,
      headRx: 48,
      headRy: 42,
      torsoTop: 170,
      torsoH: 98,
      torsoW: 100,
      nose: { x: 120, y: 154 },
      mouth: { x: 120, y: 168 },
      eyeDy: -4,
      armW: 13,
      legW: 13,
    }),
    meta: {
      skin: "#e8bf95",
      body: "#c99660",
      belly: "#f0d2a4",
      limb: "#c99660",
      hand: "#b88858",
      foot: "#8a6240",
      limbKind: "arm",
      legKind: "legs",
      ear: "droop",
      earFill: "#c48a58",
      innerEar: "#e7b4b4",
      eye: "cute",
      mouth: "w",
      nose: "snout",
      noseColor: "#1a1412",
      muzzle: "#2b2422",
      head: "ellipse",
      brows: "none",
    },
  },
  grinch: {
    anchors: layout({
      headCy: 112,
      headRx: 38,
      headRy: 48,
      torsoTop: 168,
      torsoH: 108,
      torsoW: 92,
      armW: 8,
      legW: 10,
      handSpread: 86,
      eyeDy: -6,
      eyeDx: 14,
    }),
    meta: {
      skin: "#3cba55",
      body: "#34a84c",
      belly: "#5ed472",
      limb: "#2f9e44",
      hand: "#3cba55",
      foot: "#217a36",
      limbKind: "arm",
      legKind: "legs",
      ear: "elf",
      earFill: "#3cba55",
      eye: "grinch",
      mouth: "scowl",
      nose: "dot",
      noseColor: "#217a36",
      head: "pear",
      brows: "grinch",
    },
  },
  rudolph: {
    anchors: deer,
    meta: {
      skin: "#c4844a",
      body: "#b8753b",
      belly: "#f3e2c8",
      limb: "#a86b3c",
      hand: "#6b4428",
      foot: "#5c3a22",
      limbKind: "arm",
      legKind: "legs",
      ear: "deer",
      earFill: "#c4844a",
      innerEar: "#e7b7b0",
      eye: "cute",
      mouth: "w",
      nose: "snout",
      noseColor: "#e10600",
      muzzle: "#f3e2c8",
      head: "ellipse",
      brows: "none",
    },
  },
  fox: {
    anchors: layout({
      headCy: 112,
      headRx: 40,
      headRy: 38,
      torsoTop: 160,
      torsoH: 108,
      torsoW: 78,
      nose: { x: 120, y: 136 },
      mouth: { x: 120, y: 150 },
      eyeDy: -6,
      armW: 10,
      legW: 11,
    }),
    meta: {
      skin: "#ef7d2a",
      body: "#ef7d2a",
      belly: "#fff7ee",
      limb: "#ef7d2a",
      hand: "#3a2418",
      foot: "#3a2418",
      limbKind: "arm",
      legKind: "legs",
      ear: "fox",
      earFill: "#ef7d2a",
      innerEar: "#fff3e4",
      eye: "cute",
      mouth: "w",
      nose: "snout",
      noseColor: "#1c1c1c",
      muzzle: "#fff7ee",
      head: "ellipse",
      brows: "none",
    },
  },
  penguin: {
    anchors: layout({
      headCy: 132,
      headRx: 46,
      headRy: 38,
      torsoTop: 176,
      torsoH: 84,
      torsoW: 74,
      kind: "round",
      eyeDy: -6,
      nose: { x: 120, y: 150 },
      mouth: { x: 120, y: 162 },
      shoulderL: { x: 62, y: 188 },
      shoulderR: { x: 178, y: 188 },
      handL: { x: 34, y: 246 },
      handR: { x: 206, y: 246 },
      footY: 318,
      footSpread: 22,
      armW: 14,
    }),
    meta: {
      skin: "#fffdf8",
      body: "#1c2430",
      belly: "#fffdf8",
      limb: "#1c2430",
      hand: "#1c2430",
      foot: "#f2a03a",
      limbKind: "flipper",
      legKind: "feet",
      ear: "none",
      eye: "cute",
      mouth: "beak",
      nose: "beak",
      noseColor: "#f2b235",
      head: "none",
      cheeks: "#f3b7c4",
      brows: "none",
    },
  },
  oldman: {
    anchors: layout({
      headCy: 100,
      headRx: 36,
      headRy: 42,
      torsoTop: 156,
      torsoH: 112,
      torsoW: 64,
      armW: 8,
      legW: 9,
      nose: { x: 126, y: 112 },
      mouth: { x: 118, y: 146 },
      eyeDy: -8,
      eyeDx: 13,
    }),
    meta: {
      skin: "#f3c2a4",
      body: "#f6cbb0",
      limb: "#f3c2a4",
      hand: "#f3c2a4",
      foot: "#e0b090",
      limbKind: "arm",
      legKind: "legs",
      ear: "human",
      eye: "soft",
      mouth: "smile",
      nose: "pointy",
      noseColor: "#f3c2a4",
      head: "ellipse",
      cheeks: "#f0a0a0",
      brows: "white",
    },
  },
  cindy: {
    anchors: layout({
      headCy: 128,
      headRx: 50,
      headRy: 46,
      torsoTop: 186,
      torsoH: 78,
      torsoW: 58,
      footY: 314,
      eyeScale: 1.28,
      eyeDy: -4,
      armW: 8,
      legW: 8,
      handSpread: 52,
    }),
    meta: {
      skin: "#ffd0b8",
      body: "#ffd0b8",
      limb: "#ffd0b8",
      hand: "#ffd0b8",
      foot: "#f0b090",
      limbKind: "arm",
      legKind: "legs",
      ear: "human",
      eye: "cute",
      mouth: "smile",
      nose: "dot",
      noseColor: "#f0a888",
      head: "ellipse",
      cheeks: "#ff9eb5",
      brows: "soft",
      lashes: true,
    },
  },
  skeleton: {
    anchors: layout({
      headCy: 96,
      headRx: 40,
      headRy: 44,
      torsoTop: 156,
      torsoH: 100,
      torsoW: 72,
      armW: 5,
      legW: 6,
      handSpread: 70,
      eyeDy: -4,
      nose: { x: 120, y: 108 },
      mouth: { x: 120, y: 122 },
    }),
    meta: {
      skin: "#f4efe4",
      body: "#f7f3ea",
      limb: "#f4efe4",
      hand: "#f4efe4",
      foot: "#e7e1d4",
      limbKind: "bone",
      legKind: "legs",
      ear: "none",
      eye: "socket",
      mouth: "skeleton",
      nose: "none",
      noseColor: "#1c1424",
      head: "skull",
      brows: "none",
    },
  },
};
