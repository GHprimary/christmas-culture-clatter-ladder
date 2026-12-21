import type { CharacterSpec, HeadwearId, OutfitId } from "../../shared/catalog";
import type { Anchors } from "./cast";
import { INK, ink, shirtPath, torsoWidthAt } from "./parts";

const SANTA: Partial<Record<HeadwearId, string>> = {
  "santa-red": "#e23b3b",
  "santa-green": "#1fa85a",
  "santa-blue": "#2f6fe0",
  "santa-purple": "#7a3ec8",
  "santa-pink": "#ff6fa5",
  "santa-gold": "#e6b325",
  "santa-black": "#2a2a2a",
  "santa-white": "#f7f7fb",
};

export function Headwear({ id, a }: { id: HeadwearId; a: Anchors }) {
  if (id === "none") return null;
  const { x, y, s } = a.hat;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {SANTA[id] && <SantaHat color={SANTA[id]!} />}
      {id === "antlers" && <Antlers />}
      {id === "party" && <PartyHat />}
      {id === "tophat" && <TopHat tall={false} band="#d62828" />}
      {id === "tophat-tall" && <TopHat tall band="#1fa85a" />}
      {id === "afro" && <Afro />}
      {id === "cone-green" && <ConeHat />}
      {id === "beanie-pink" && <Beanie color="#ff7eb3" />}
      {id === "beanie-red" && <Beanie color="#d7263d" />}
    </g>
  );
}

function SantaHat({ color }: { color: string }) {
  return (
    <g>
      <path d="M-46 2 C-34 -10 -6 -52 16 -66 C2 -34 16 -8 48 2 C30 16 -30 16 -46 2 Z" fill={color} {...ink} />
      <ellipse cx="0" cy="8" rx="52" ry="13" fill="#fffdf8" {...ink} />
      <circle cx="18" cy="-64" r="11" fill="#fffdf8" {...ink} />
    </g>
  );
}

function Antlers() {
  return (
    <g>
      <Antler side={-1} />
      <Antler side={1} />
    </g>
  );
}

function Antler({ side }: { side: number }) {
  return (
    <g transform={`scale(${side} 1)`}>
      <path d="M24 14 C30 -8 26 -36 16 -64" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d="M24 14 C30 -8 26 -36 16 -64" fill="none" stroke="#7a4a28" strokeWidth={6.5} strokeLinecap="round" />
      <path d="M26 -6 C42 -14 50 -28 46 -42" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d="M26 -6 C42 -14 50 -28 46 -42" fill="none" stroke="#7a4a28" strokeWidth={5} strokeLinecap="round" />
      <path d="M22 -28 C36 -36 44 -50 36 -62" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <path d="M22 -28 C36 -36 44 -50 36 -62" fill="none" stroke="#7a4a28" strokeWidth={4.5} strokeLinecap="round" />
    </g>
  );
}

function PartyHat() {
  return (
    <g>
      <polygon points="0,-78 34,12 -34,12" fill="#3b82f6" />
      <polygon points="-16,-16 6,-28 16,12 -8,12" fill="#f5c542" />
      <polygon points="-6,-50 8,-58 6,-28 -16,-16" fill="#ef476f" />
      <polygon points="0,-78 34,12 -34,12" fill="none" {...ink} />
      <circle cx="0" cy="-78" r="9" fill="#fffdf8" {...ink} />
    </g>
  );
}

function TopHat({ tall, band }: { tall: boolean; band: string }) {
  const crown = tall ? 86 : 52;
  return (
    <g>
      <ellipse cx="0" cy="10" rx="56" ry="13" fill="#1a1a1a" {...ink} />
      <rect x="-30" y={8 - crown} width="60" height={crown} rx="5" fill="#222" {...ink} />
      <rect x="-30" y={-8} width="60" height="12" fill={band} />
      <ellipse cx="0" cy={8 - crown} rx="30" ry="8" fill="#333" {...ink} />
    </g>
  );
}

function Afro() {
  const puffs: [number, number, number][] = [
    [0, -6, 26],
    [-24, -2, 20],
    [24, -2, 20],
    [-14, -24, 18],
    [14, -24, 18],
    [0, -32, 16],
    [-30, 12, 14],
    [30, 12, 14],
  ];
  return (
    <g>
      {puffs.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#3b2418" {...ink} />
      ))}
    </g>
  );
}

function ConeHat() {
  return (
    <g>
      <path d="M-34 12 Q-18 -24 6 -84 Q22 -28 34 12 Z" fill="#1fa85a" {...ink} />
      <ellipse cx="0" cy="12" rx="38" ry="10" fill="#f2d23a" {...ink} />
      <circle cx="8" cy="-78" r="8" fill="#f2d23a" {...ink} />
    </g>
  );
}

function Beanie({ color }: { color: string }) {
  return (
    <g>
      <path d="M-44 8 Q-40 -26 0 -40 Q40 -26 44 8 Q0 20 -44 8 Z" fill={color} {...ink} />
      <rect x="-46" y="2" width="92" height="16" rx="6" fill={color} {...ink} />
      <path d="M-30 4 V16 M-15 3 V17 M0 3 V17 M15 3 V17 M30 4 V16" stroke={INK} strokeWidth={1.4} opacity={0.35} />
      <circle cx="0" cy="-40" r="8" fill={color} {...ink} />
    </g>
  );
}

export function FaceGear({ spec, a, uid }: { spec: CharacterSpec; a: Anchors; uid: string }) {
  const midX = (a.eyeL.x + a.eyeR.x) / 2;
  const midY = (a.eyeL.y + a.eyeR.y) / 2;
  const dx = Math.max(12, (a.eyeR.x - a.eyeL.x) / 2);
  const gs = dx / 20;
  return (
    <g>
      {spec.eyewear === "monocle" && <Monocle a={a} />}
      {spec.eyewear === "vipers" && (
        <g transform={`translate(${midX} ${midY}) scale(${gs})`}>
          <Vipers uid={uid} />
        </g>
      )}
      {spec.eyewear === "round" && (
        <g transform={`translate(${midX} ${midY}) scale(${gs})`}>
          <RoundGlasses />
        </g>
      )}
      {spec.eyewear === "regular" && (
        <g transform={`translate(${midX} ${midY}) scale(${gs})`}>
          <RegularGlasses />
        </g>
      )}
      {spec.eyewear === "grandma" && (
        <g transform={`translate(${midX} ${midY + 10 * a.eyeScale}) scale(${gs * 0.86})`}>
          <GrandmaGlasses />
        </g>
      )}
      {spec.mustache !== "none" && (
        <g transform={`translate(${a.mustache.x} ${a.mustache.y}) scale(${a.mustache.s})`}>
          {spec.mustache === "basic" ? <BasicStache /> : <CurlyStache />}
        </g>
      )}
      {spec.grills !== "none" && (
        <Grills x={a.mouth.x} y={a.mouth.y} s={a.mouth.s * 1.15} kind={spec.grills} />
      )}
    </g>
  );
}

function Monocle({ a }: { a: Anchors }) {
  const s = a.eyeScale;
  return (
    <g transform={`translate(${a.eyeL.x} ${a.eyeL.y}) scale(${s})`}>
      <circle r="12" fill="rgba(186,220,255,0.28)" stroke="#e6c56a" strokeWidth={3.2} />
      <circle r="12" fill="none" stroke={INK} strokeWidth={1.6} />
      <path d="M8 8 Q18 22 12 40" fill="none" stroke="#e6c56a" strokeWidth={2} />
      <circle cx="12" cy="42" r="2.2" fill="#e6c56a" stroke={INK} strokeWidth={1} />
    </g>
  );
}

function Vipers({ uid }: { uid: string }) {
  const id = `${uid}-viper`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff7a3c" />
          <stop offset="0.5" stopColor="#7a4dff" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path d="M-38 -10 Q-18 -20 0 -16 Q18 -20 38 -10 Q36 12 16 14 Q0 6 -16 14 Q-36 12 -38 -10 Z" fill="#141414" {...ink} />
      <path d="M-30 -5 Q-14 -13 0 -10 Q14 -13 30 -5 Q26 7 14 8 Q0 2 -14 8 Q-26 7 -30 -5 Z" fill={`url(#${id})`} />
      <path d="M-22 -6 Q-8 -1 2 -4" fill="none" stroke="#fff" strokeWidth={2.2} opacity={0.75} strokeLinecap="round" />
    </g>
  );
}

function RoundGlasses() {
  return (
    <g>
      <circle cx="-20" cy="0" r="13" fill="rgba(186,220,255,0.2)" stroke={INK} strokeWidth={3} />
      <circle cx="20" cy="0" r="13" fill="rgba(186,220,255,0.2)" stroke={INK} strokeWidth={3} />
      <path d="M-7 0 H7" stroke={INK} strokeWidth={3} />
      <path d="M-33 -1 H-40 M33 -1 H40" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
    </g>
  );
}

function RegularGlasses() {
  return (
    <g>
      <rect x="-36" y="-12" width="26" height="22" rx="5" fill="rgba(186,220,255,0.18)" stroke={INK} strokeWidth={3} />
      <rect x="10" y="-12" width="26" height="22" rx="5" fill="rgba(186,220,255,0.18)" stroke={INK} strokeWidth={3} />
      <path d="M-10 -2 H10" stroke={INK} strokeWidth={3} />
      <path d="M-36 -2 H-44 M36 -2 H44" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
    </g>
  );
}

function GrandmaGlasses() {
  return (
    <g>
      <circle cx="-20" cy="0" r="11" fill="rgba(255,244,210,0.15)" stroke="#c9a24a" strokeWidth={2.4} />
      <circle cx="20" cy="0" r="11" fill="rgba(255,244,210,0.15)" stroke="#c9a24a" strokeWidth={2.4} />
      <circle cx="-20" cy="0" r="11" fill="none" stroke={INK} strokeWidth={1.2} />
      <circle cx="20" cy="0" r="11" fill="none" stroke={INK} strokeWidth={1.2} />
      <path d="M-9 2 H9" stroke="#c9a24a" strokeWidth={2} />
      <path d="M-31 2 H-40 M31 2 H40" stroke="#c9a24a" strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );
}

function BasicStache() {
  return <path d="M-20 0 Q-12 10 0 3 Q12 10 20 0 Q12 16 0 11 Q-12 16 -20 0 Z" fill="#2a2118" {...ink} />;
}

function CurlyStache() {
  return (
    <g fill="none" stroke="#1a1410" strokeLinecap="round">
      <path d="M-6 2 Q-24 10 -40 0" strokeWidth={6} />
      <path d="M6 2 Q24 10 40 0" strokeWidth={6} />
      <path d="M-40 0 C-52 -2 -54 12 -42 12 C-32 12 -34 2 -40 0" strokeWidth={5} />
      <path d="M40 0 C52 -2 54 12 42 12 C32 12 34 2 40 0" strokeWidth={5} />
      <path d="M-8 4 H8" strokeWidth={6} />
    </g>
  );
}

function Grills({ x, y, s, kind }: { x: number; y: number; s: number; kind: "diamond" | "gold" }) {
  const w = 16 * s;
  const teeth = 6;
  const tw = (w * 1.7) / teeth;
  return (
    <g>
      <path
        d={`M ${x - w} ${y - 2} Q ${x} ${y + 18 * s} ${x + w} ${y - 2} Q ${x} ${y + 5 * s} ${x - w} ${y - 2}`}
        fill="#3a1820"
        {...ink}
      />
      {Array.from({ length: teeth }, (_, i) => {
        const tx = x - w * 0.85 + i * tw;
        const fill = kind === "gold" ? "#f0c14a" : "#f3fbff";
        return (
          <g key={i}>
            <rect x={tx + 0.8} y={y - 1} width={Math.max(2, tw - 1.6)} height={9 * s} rx={1.4} fill={fill} stroke={INK} strokeWidth={1.3} />
            {kind === "diamond" && (
              <polygon
                points={`${tx + tw / 2},${y + 0.6} ${tx + tw * 0.72},${y + 3.2 * s} ${tx + tw / 2},${y + 6 * s} ${tx + tw * 0.28},${y + 3.2 * s}`}
                fill="#7ee0ff"
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

export interface Sleeve {
  color: string;
  reach: number;
  extra: number;
  cuff?: string;
}

export function sleeveInfo(id: OutfitId): Sleeve | null {
  switch (id) {
    case "tuxedo":
      return { color: "#161616", reach: 0.62, extra: 5 };
    case "santa-suit":
      return { color: "#d62828", reach: 0.62, extra: 6, cuff: "#fffdf8" };
    case "baseball":
      return { color: "#d62828", reach: 0.36, extra: 5 };
    case "coat":
      return { color: "#1f7a45", reach: 0.72, extra: 6, cuff: "#f2d48a" };
    case "hoodie":
      return { color: "#a33b55", reach: 0.68, extra: 6, cuff: "#f3d2db" };
    case "tee":
      return { color: "#3aa3d8", reach: 0.34, extra: 5 };
    case "polar-suit":
      return { color: "#f7fbff", reach: 0.74, extra: 8 };
    case "elf-outfit":
      return { color: "#1f8a4c", reach: 0.4, extra: 8, cuff: "#f2d23a" };
    default:
      return null;
  }
}

export function legCover(id: OutfitId): string | null {
  switch (id) {
    case "tuxedo":
      return "#161616";
    case "santa-suit":
      return "#d62828";
    case "baseball":
      return "#f4efe4";
    case "polar-suit":
      return "#f4f7fb";
    case "elf-outfit":
      return "#1f8a4c";
    default:
      return null;
  }
}

export function bootColor(id: OutfitId): string | null {
  switch (id) {
    case "tuxedo":
    case "santa-suit":
    case "baseball":
    case "hoodie":
      return "#1a1a1a";
    case "coat":
      return "#5c3a22";
    case "elf-outfit":
      return "#157a3e";
    case "basketball":
      return "#f7f7f7";
    case "polar-suit":
      return "#fff";
    default:
      return null;
  }
}

export function OutfitBody({ spec, a }: { spec: CharacterSpec; a: Anchors }) {
  const id = spec.outfit;
  // The scarf is worn over a shirt, so the body is always covered.
  if (id === "scarf") return <HumanOutfit id="coat" a={a} />;
  return <HumanOutfit id={id} a={a} />;
}

function HumanOutfit({ id, a }: { id: OutfitId; a: Anchors }) {
  const fill =
    id === "tuxedo"
      ? "#1b1b1b"
      : id === "santa-suit"
        ? "#d62828"
        : id === "basketball"
          ? "#f06a1a"
          : id === "baseball"
            ? "#f6f1e6"
            : id === "coat"
              ? "#1f7a45"
              : id === "hoodie"
                ? "#a33b55"
                : id === "tee"
                  ? "#3aa3d8"
                  : id === "polar-suit"
                    ? "#f7fbff"
                    : "#1f8a4c";
  return (
    <g>
      {id === "hoodie" && <Hood a={a} color={fill} />}
      {id === "polar-suit" && <CostumeEars a={a} />}
      <path d={shirtPath(a)} fill={fill} {...ink} />
      {id === "tuxedo" && <TuxDetails a={a} />}
      {id === "santa-suit" && <SantaDetails a={a} />}
      {id === "basketball" && <JerseyNumber a={a} />}
      {id === "baseball" && <BallButtons a={a} />}
      {id === "coat" && <CoatDetails a={a} />}
      {id === "hoodie" && <HoodiePocket a={a} />}
      {id === "polar-suit" && <Belly a={a} fill="#fff" />}
      {id === "elf-outfit" && <ElfDetails a={a} />}
      {(id === "santa-suit" || id === "elf-outfit" || id === "coat") && <Belt a={a} color="#1a1a1a" buckle="#f0c14a" />}
    </g>
  );
}

function TuxDetails({ a }: { a: Anchors }) {
  const { cx, top } = a.torso;
  const y = top + 18;
  return (
    <g>
      <path d={`M ${cx - 16} ${y} L ${cx} ${y + 36} L ${cx + 16} ${y} L ${cx} ${y + 8} Z`} fill="#fffdf8" {...ink} strokeWidth={2.4} />
      <path d={`M ${cx - 12} ${y + 2} Q ${cx} ${y + 14} ${cx + 12} ${y + 2} Q ${cx} ${y - 2} ${cx - 12} ${y + 2}`} fill="#111" {...ink} strokeWidth={2} />
      <circle cx={cx} cy={y + 22} r={2} fill={INK} />
      <circle cx={cx} cy={y + 30} r={2} fill={INK} />
    </g>
  );
}

function SantaDetails({ a }: { a: Anchors }) {
  const { cx, top, w, h } = a.torso;
  const bottom = top + h;
  return (
    <g>
      <path
        d={`M ${cx - w * 0.32} ${bottom - 18} Q ${cx} ${bottom - 6} ${cx + w * 0.32} ${bottom - 18} L ${cx + w * 0.3} ${bottom - 28} Q ${cx} ${bottom - 16} ${cx - w * 0.3} ${bottom - 28} Z`}
        fill="#fffdf8"
        {...ink}
      />
      <path d={`M ${cx - 8} ${top + 16} H ${cx + 8} V ${bottom - 16} H ${cx - 8} Z`} fill="#fffdf8" {...ink} />
    </g>
  );
}

function JerseyNumber({ a }: { a: Anchors }) {
  return (
    <text
      x={a.torso.cx}
      y={a.torso.top + a.torso.h * 0.55}
      textAnchor="middle"
      fontFamily="Nunito, sans-serif"
      fontWeight={900}
      fontSize={a.torso.w * 0.42}
      fill="#fffdf8"
      stroke={INK}
      strokeWidth={1.5}
    >
      12
    </text>
  );
}

function BallButtons({ a }: { a: Anchors }) {
  const x = a.torso.cx;
  const top = a.torso.top + 28;
  return (
    <g>
      <path d={`M ${x - a.torso.w * 0.36} ${a.torso.top + 10} H ${x + a.torso.w * 0.36}`} stroke="#d62828" strokeWidth={4} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x} cy={top + i * 16} r={3} fill="#f7f7f7" {...ink} strokeWidth={1.6} />
      ))}
    </g>
  );
}

function CoatDetails({ a }: { a: Anchors }) {
  const x = a.torso.cx;
  const top = a.torso.top + 8;
  return (
    <g>
      <path d={`M ${x - 22} ${top + 8} L ${x - 8} ${top + 28} L ${x - 18} ${top + 18} Z`} fill="#17663a" {...ink} strokeWidth={2} />
      <path d={`M ${x + 22} ${top + 8} L ${x + 8} ${top + 28} L ${x + 18} ${top + 18} Z`} fill="#17663a" {...ink} strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x} cy={top + 36 + i * 18} r={3.2} fill="#f0c14a" {...ink} strokeWidth={1.5} />
      ))}
    </g>
  );
}

function HoodiePocket({ a }: { a: Anchors }) {
  const w = a.torso.w * 0.46;
  const y = a.torso.top + a.torso.h * 0.55;
  return (
    <path
      d={`M ${a.torso.cx - w / 2} ${y} H ${a.torso.cx + w / 2} V ${y + 22} Q ${a.torso.cx} ${y + 30} ${a.torso.cx - w / 2} ${y + 22} Z`}
      fill="#8d3148"
      {...ink}
    />
  );
}

function ElfDetails({ a }: { a: Anchors }) {
  const y = a.torso.top + a.torso.h - 16;
  const half = torsoWidthAt(a, y) * 0.42;
  const left = a.torso.cx - half;
  const right = a.torso.cx + half;
  const n = 5;
  const step = (right - left) / n;
  let d = `M ${left} ${y - 10}`;
  for (let i = 0; i < n; i++) {
    d += ` L ${left + step * i + step / 2} ${y + 14} L ${left + step * (i + 1)} ${y - 10}`;
  }
  d += ` L ${left} ${y - 10} Z`;
  return (
    <g>
      <path d={`M ${a.torso.cx - 18} ${a.torso.top + 10} H ${a.torso.cx + 18} L ${a.torso.cx} ${a.torso.top + 26} Z`} fill="#f2d23a" {...ink} strokeWidth={2} />
      <path d={d} fill="#1f8a4c" {...ink} />
    </g>
  );
}

function Belt({ a, color, buckle }: { a: Anchors; color: string; buckle: string }) {
  const y = a.torso.top + a.torso.h * 0.62;
  const w = torsoWidthAt(a, y + 6) * 0.78;
  return (
    <g>
      <rect x={a.torso.cx - w / 2} y={y} width={w} height={12} rx={3} fill={color} stroke={INK} strokeWidth={2.2} />
      <rect x={a.torso.cx - 8} y={y - 1} width={16} height={14} rx={2} fill={buckle} stroke={INK} strokeWidth={2} />
    </g>
  );
}

function Belly({ a, fill }: { a: Anchors; fill: string }) {
  return (
    <ellipse
      cx={a.torso.cx}
      cy={a.torso.top + a.torso.h * 0.58}
      rx={a.torso.w * 0.22}
      ry={a.torso.h * 0.22}
      fill={fill}
      opacity={0.9}
    />
  );
}

function Hood({ a, color }: { a: Anchors; color: string }) {
  return (
    <path
      d={`M ${a.shoulderL.x + 4} ${a.shoulderL.y}
        Q ${a.head.cx} ${a.head.cy - a.head.ry - 26} ${a.shoulderR.x - 4} ${a.shoulderR.y}
        Q ${a.head.cx} ${a.head.cy - a.head.ry + 8} ${a.shoulderL.x + 4} ${a.shoulderL.y} Z`}
      fill={color}
      {...ink}
    />
  );
}

function CostumeEars({ a }: { a: Anchors }) {
  return (
    <g>
      <circle cx={a.head.cx - a.head.rx * 0.95} cy={a.head.cy + a.head.ry * 0.2} r={16} fill="#f7fbff" {...ink} />
      <circle cx={a.head.cx + a.head.rx * 0.95} cy={a.head.cy + a.head.ry * 0.2} r={16} fill="#f7fbff" {...ink} />
      <circle cx={a.head.cx - a.head.rx * 0.95} cy={a.head.cy + a.head.ry * 0.2} r={8} fill="#f3c1c8" />
      <circle cx={a.head.cx + a.head.rx * 0.95} cy={a.head.cy + a.head.ry * 0.2} r={8} fill="#f3c1c8" />
    </g>
  );
}

export function Scarf({ a }: { a: Anchors }) {
  const y = a.head.cy + a.head.ry - 2;
  const x = a.head.cx;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={a.head.rx * 0.92} ry={11} fill="#d62828" {...ink} />
      <path d={`M ${x - 14} ${y} L ${x - 22} ${y + 58} L ${x - 4} ${y + 52} Z`} fill="#1f8a4c" {...ink} />
      <path d={`M ${x + 6} ${y + 2} L ${x + 20} ${y + 70} L ${x + 2} ${y + 58} Z`} fill="#d62828" {...ink} />
      <path d={`M ${x - 18} ${y + 18} H ${x - 8}`} stroke="#f2d23a" strokeWidth={3} />
      <path d={`M ${x + 8} ${y + 28} H ${x + 16}`} stroke="#f2d23a" strokeWidth={3} />
    </g>
  );
}

export function Horn({ a }: { a: Anchors }) {
  const x = a.head.cx;
  const y = a.head.cy - a.head.ry + 8;
  return (
    <g>
      <path
        d={`M ${x} ${y} C ${x + 10} ${y - 28} ${x - 14} ${y - 48} ${x + 2} ${y - 70} C ${x + 16} ${y - 90} ${x - 8} ${y - 104} ${x + 4} ${y - 124}`}
        fill="none"
        stroke={INK}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d={`M ${x} ${y} C ${x + 10} ${y - 28} ${x - 14} ${y - 48} ${x + 2} ${y - 70} C ${x + 16} ${y - 90} ${x - 8} ${y - 104} ${x + 4} ${y - 124}`}
        fill="none"
        stroke="#f4f7fb"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path
        d={`M ${x + 6} ${y - 18} L ${x - 2} ${y - 24} M ${x - 4} ${y - 40} L ${x + 8} ${y - 46} M ${x + 8} ${y - 62} L ${x - 2} ${y - 68} M ${x} ${y - 86} L ${x + 10} ${y - 90}`}
        stroke="#9ec4d6"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  );
}
