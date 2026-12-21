import type { CharacterSpec } from "../../shared/catalog";
import type { Anchors, Meta, Pt } from "./cast";

export const INK = "#1c1424";
export const SW = 3;

export const ink = {
  stroke: INK,
  strokeWidth: SW,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

export function along(a: Pt, b: Pt, t: number): Pt {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Width of the rounded-triangle torso at a vertical position. */
export function torsoWidthAt(a: Anchors, y: number): number {
  const t = Math.max(0, Math.min(1, (y - a.torso.top) / a.torso.h));
  const topW = a.torso.w * 0.56;
  return (topW + (a.torso.w * 1.04 - topW) * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.5)) ;
}

/** Plump, rounded bean body: soft curved shoulders, bulging sides, fully rounded bottom. */
export function shirtPath(a: Anchors): string {
  const cx = a.torso.cx;
  const top = a.torso.top;
  const h = a.torso.h;
  const bottom = top + h;
  const topHalf = a.torso.w * 0.27;
  const side = a.torso.w * 0.52;
  const mid = top + h * 0.56;
  return [
    "M " + (cx - topHalf) + " " + (top + 12),
    "C " + (cx - topHalf * 0.7) + " " + (top - 3) + " " + (cx + topHalf * 0.7) + " " + (top - 3) + " " + (cx + topHalf) + " " + (top + 12),
    "C " + (cx + side * 0.92) + " " + (top + h * 0.2) + " " + (cx + side) + " " + (top + h * 0.36) + " " + (cx + side) + " " + mid,
    "C " + (cx + side) + " " + (bottom - h * 0.1) + " " + (cx + side * 0.62) + " " + bottom + " " + cx + " " + bottom,
    "C " + (cx - side * 0.62) + " " + bottom + " " + (cx - side) + " " + (bottom - h * 0.1) + " " + (cx - side) + " " + mid,
    "C " + (cx - side) + " " + (top + h * 0.36) + " " + (cx - side * 0.92) + " " + (top + h * 0.2) + " " + (cx - topHalf) + " " + (top + 12),
    "Z",
  ].join(" ");
}

export function Eyes({ a, meta }: { a: Anchors; meta: Meta }) {
  const s = a.eyeScale;
  const r = 7.2 * s;
  const pairs = [a.eyeL, a.eyeR];
  if (meta.eye === "coal") {
    return (
      <g>
        {pairs.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={r * 0.55} fill={INK} />
        ))}
      </g>
    );
  }
  if (meta.eye === "socket") {
    return (
      <g>
        {pairs.map((p, i) => (
          <g key={i}>
            <ellipse cx={p.x} cy={p.y} rx={r * 1.45} ry={r * 1.85} fill="#16141c" />
            <circle cx={p.x + (i === 0 ? 2 : -2)} cy={p.y + 3} r={r * 0.32} fill="#f7f4ea" />
          </g>
        ))}
      </g>
    );
  }
  if (meta.eye === "grinch") {
    return (
      <g>
        {pairs.map((p, i) => (
          <g key={i}>
            <ellipse cx={p.x} cy={p.y} rx={r * 1.15} ry={r * 1.35} fill="#f2e15a" {...ink} />
            <circle cx={p.x} cy={p.y + 1} r={r * 0.42} fill="#d32020" />
            <circle cx={p.x} cy={p.y + 1} r={r * 0.2} fill={INK} />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g>
      {pairs.map((p, i) => (
        <g key={i}>
          <ellipse cx={p.x} cy={p.y} rx={r} ry={r * 1.12} fill="#fff" {...ink} />
          <circle cx={p.x + 1.2} cy={p.y + 1} r={r * 0.48} fill={INK} />
          <circle cx={p.x - 1.4} cy={p.y - 2.2} r={r * 0.2} fill="#fff" />
        </g>
      ))}
    </g>
  );
}

export function Brows({ a, meta }: { a: Anchors; meta: Meta }) {
  if (meta.brows === "none") return null;
  const y = a.eyeL.y - 11 * a.eyeScale;
  const color = meta.brows === "white" ? "#f7f4ee" : meta.brows === "grinch" ? "#145c28" : INK;
  const thick = meta.brows === "bushy" || meta.brows === "white" || meta.brows === "grinch" ? 4 : 2.4;
  const lift = meta.brows === "grinch" ? 4 : 0;
  return (
    <g fill="none" stroke={color} strokeWidth={thick} strokeLinecap="round">
      <path d={`M ${a.eyeL.x - 10} ${y + lift} Q ${a.eyeL.x} ${y - 6} ${a.eyeL.x + 9} ${y + 1}`} />
      <path d={`M ${a.eyeR.x - 9} ${y + 1} Q ${a.eyeR.x} ${y - 6} ${a.eyeR.x + 10} ${y + lift}`} />
    </g>
  );
}

export function Lashes({ a }: { a: Anchors }) {
  const y = a.eyeL.y - 6 * a.eyeScale;
  return (
    <g fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round">
      <path d={`M ${a.eyeL.x - 8} ${y + 2} L ${a.eyeL.x - 12} ${y - 4}`} />
      <path d={`M ${a.eyeL.x - 2} ${y - 1} L ${a.eyeL.x - 3} ${y - 7}`} />
      <path d={`M ${a.eyeR.x + 8} ${y + 2} L ${a.eyeR.x + 12} ${y - 4}`} />
      <path d={`M ${a.eyeR.x + 2} ${y - 1} L ${a.eyeR.x + 3} ${y - 7}`} />
    </g>
  );
}

export function Mouth({ a, meta, spec }: { a: Anchors; meta: Meta; spec: CharacterSpec }) {
  if (spec.grills !== "none") return null;
  const { x, y, s } = a.mouth;
  if (meta.mouth === "none") return null;
  if (meta.mouth === "beak") return null;
  if (meta.mouth === "scowl") {
    return (
      <path
        d={`M ${x - 10 * s} ${y + 2} Q ${x} ${y - 6 * s} ${x + 12 * s} ${y + 3}`}
        fill="none"
        stroke={INK}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    );
  }
  if (meta.mouth === "w") {
    return (
      <path
        d={`M ${x - 10 * s} ${y} Q ${x - 5 * s} ${y + 7 * s} ${x} ${y + 1} Q ${x + 5 * s} ${y + 7 * s} ${x + 10 * s} ${y}`}
        fill="none"
        stroke={INK}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    );
  }
  if (meta.mouth === "icing") {
    return (
      <path
        d={`M ${x - 12 * s} ${y} Q ${x} ${y + 12 * s} ${x + 12 * s} ${y}`}
        fill="none"
        stroke="#fffdf8"
        strokeWidth={4}
        strokeLinecap="round"
      />
    );
  }
  if (meta.mouth === "skeleton") {
    return (
      <g>
        <path
          d={`M ${x - 14 * s} ${y - 2} Q ${x} ${y + 16 * s} ${x + 14 * s} ${y - 2} Q ${x} ${y + 6 * s} ${x - 14 * s} ${y - 2}`}
          fill="#16141c"
          {...ink}
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <line
            key={i}
            x1={x - 10 * s + i * 5 * s}
            y1={y}
            x2={x - 10 * s + i * 5 * s}
            y2={y + 8 * s}
            stroke="#f4efe4"
            strokeWidth={1.6}
          />
        ))}
      </g>
    );
  }
  if (meta.mouth === "open") {
    return (
      <g>
        <path
          d={`M ${x - 12 * s} ${y} Q ${x} ${y + 16 * s} ${x + 12 * s} ${y} Q ${x} ${y + 6 * s} ${x - 12 * s} ${y}`}
          fill="#6b2430"
          {...ink}
        />
        <path d={`M ${x - 6 * s} ${y + 6 * s} Q ${x} ${y + 12 * s} ${x + 6 * s} ${y + 6 * s}`} fill="#e45b6a" />
      </g>
    );
  }
  return (
    <path
      d={`M ${x - 11 * s} ${y} Q ${x} ${y + 12 * s} ${x + 11 * s} ${y}`}
      fill="none"
      stroke={INK}
      strokeWidth={2.6}
      strokeLinecap="round"
    />
  );
}

export function Nose({ a, meta, spec }: { a: Anchors; meta: Meta; spec: CharacterSpec }) {
  const { x, y } = a.nose;
  if (meta.nose === "none") return null;
  if (meta.nose === "carrot") {
    return <path d={`M ${x - 4} ${y - 5} L ${x + 28} ${y + 2} L ${x - 1} ${y + 7} Z`} fill="#ff8a1e" {...ink} />;
  }
  if (meta.nose === "beak" && spec.grills === "none") {
    return <path d={`M ${x - 8} ${y - 4} L ${x + 10} ${y + 6} L ${x - 8} ${y + 10} Z`} fill={meta.noseColor} {...ink} />;
  }
  if (meta.nose === "beak") return null;
  if (meta.nose === "pointy") {
    return (
      <path
        d={`M ${x - 8} ${y - 14} Q ${x + 12} ${y - 8} ${x + 4} ${y + 24} Q ${x - 4} ${y + 8} ${x - 8} ${y - 14} Z`}
        fill={meta.noseColor}
        {...ink}
      />
    );
  }
  if (meta.nose === "snout") {
    const glow = spec.base === "rudolph";
    return (
      <g>
        <ellipse
          cx={x}
          cy={y - 4}
          rx={a.head.rx * 0.46}
          ry={a.head.ry * 0.34}
          fill={meta.muzzle ?? meta.skin}
          {...ink}
        />
        {glow && <circle cx={x} cy={y + 2} r={22} fill="#ff2a1a" opacity={0.4} />}
        <ellipse cx={x} cy={y + 2} rx={glow ? 13 : 8} ry={glow ? 11 : 6.5} fill={meta.noseColor} {...ink} />
        <ellipse cx={x - 3} cy={y - 1} rx={glow ? 4 : 2.2} ry={glow ? 2.4 : 1.4} fill="#fff" opacity={0.7} />
      </g>
    );
  }
  if (meta.nose === "button") {
    return (
      <g>
        <ellipse cx={x} cy={y} rx={8} ry={6.5} fill={meta.noseColor} {...ink} />
        <ellipse cx={x - 2} cy={y - 1.5} rx={2} ry={1.3} fill="#fff" opacity={0.4} />
      </g>
    );
  }
  if (meta.nose === "round") {
    const big = spec.base === "gnome";
    const r = big ? 22 : 8;
    return (
      <g>
        <circle cx={x} cy={y} r={r} fill={meta.noseColor} {...ink} />
        <ellipse cx={x - r * 0.28} cy={y - r * 0.28} rx={r * 0.28} ry={r * 0.18} fill="#fff" opacity={0.55} />
      </g>
    );
  }
  return <circle cx={x} cy={y} r={3.4} fill={meta.noseColor} />;
}
