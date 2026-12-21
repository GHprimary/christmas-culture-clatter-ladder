import { useId } from "react";
import type { CharacterSpec } from "../../shared/catalog";
import { CAST, type Anchors, type Meta, type Pt } from "./cast";
import { OutfitBody, Scarf, sleeveInfo, type Sleeve } from "./gear";
import { Brows, Eyes, INK, Lashes, Mouth, Nose, along, ink, shirtPath } from "./parts";

export function CharacterBody({ spec, pose }: { spec: CharacterSpec; pose: "idle" | "wave" }) {
  const { anchors: a, meta } = CAST[spec.base];
  const sleeve = sleeveInfo(spec.outfit);
  const uid = useId().replace(/:/g, "");
  const chin = chinLine(spec.base, a);
  return (
    <g>
      <defs>
        {/* Everything below the chin line (keeps clothing off the face). */}
        <clipPath id={`${uid}-below-chin`}>
          <rect x={-80} y={chin} width={400} height={480 - chin} />
        </clipPath>
      </defs>
      <ellipse cx={a.cx} cy={a.torso.top + a.torso.h + 6} rx={Math.max(28, a.torso.w * 0.42)} ry={8} fill="#04101f" opacity={0.2} />
      {spec.base === "fox" && <FoxTail a={a} />}
      {spec.base === "pug" && <PugTail a={a} />}
      <Arm side="left" a={a} meta={meta} spec={spec} pose="idle" sleeve={sleeve} />
      <Core a={a} meta={meta} spec={spec} />
      <OutfitBody spec={spec} a={a} />
      <Arm side="right" a={a} meta={meta} spec={spec} pose={pose} sleeve={sleeve} />
      {/* The scarf wraps the neck only: it is clipped below the chin so it never crosses the face. */}
      {spec.outfit === "scarf" && (
        <g clipPath={`url(#${uid}-below-chin)`}>
          <Scarf a={a} />
        </g>
      )}
      {/* Head + face always painted above torso and clothing. */}
      <Ears a={a} meta={meta} base={spec.base} />
      <HairBack a={a} spec={spec} />
      <HeadLayer spec={spec} a={a} meta={meta} />
    </g>
  );
}

/** Lowest point of the face that clothing must never cover (just under the chin / muzzle). */
function chinLine(base: CharacterSpec["base"], a: Anchors): number {
  const chin = a.head.cy + a.head.ry;
  if (base === "santa" || base === "gnome") return chin + 2;
  return chin + 1;
}

function HeadLayer({ spec, a, meta }: { spec: CharacterSpec; a: Anchors; meta: Meta }) {
  return (
    <g>
      {spec.base === "snowman" && <SnowHead a={a} />}
      {spec.base === "penguin" && <PenguinHead a={a} />}
      {spec.base === "narwhal" && <NarwhalHead a={a} />}
      <Head a={a} meta={meta} />
      {spec.base === "panda" && <EyePatches a={a} />}
      {meta.cheeks && <Cheeks a={a} color={meta.cheeks} />}
      {isFrenchie(spec.base) ? (
        <FrenchieFace a={a} base={spec.base} />
      ) : spec.base === "grinch" ? (
        <GrinchFace a={a} />
      ) : spec.base === "gnome" ? null : (
        <>
          <Eyes a={a} meta={meta} />
          <Brows a={a} meta={meta} />
          {meta.lashes && <Lashes a={a} />}
          {spec.base === "oldman" && <Wrinkles a={a} />}
          <Mouth a={a} meta={meta} spec={spec} />
          {spec.base !== "santa" && <Nose a={a} meta={meta} spec={spec} />}
        </>
      )}
      {spec.base === "santa" && <SantaBeard a={a} />}
      {spec.base === "gnome" && <GnomeBeard a={a} />}
      {spec.base === "santa" && <Nose a={a} meta={meta} spec={spec} />}
      {spec.base === "gnome" && <GnomeNose a={a} />}
      {spec.base === "mrs" && <Bun a={a} />}
      {spec.base === "cindy" && <ForeheadCurl a={a} />}
      {/* The gnome's knitted hat covers his eyes; chosen headwear replaces it and sits on top of the head. */}
      {spec.base === "gnome" && spec.headwear !== "none" && <GnomeEyes a={a} />}
      {spec.base === "gnome" && spec.headwear === "none" && <GnomeHat a={a} />}
    </g>
  );
}

function Core({ a, meta, spec }: { a: Anchors; meta: Meta; spec: CharacterSpec }) {
  if (spec.base === "snowman") return <SnowBalls a={a} />;
  if (spec.base === "penguin") return <PenguinBody a={a} />;
  if (spec.base === "narwhal") return <NarwhalBody a={a} />;
  return (
    <g>
      <path d={shirtPath(a)} fill={meta.body} {...ink} />
      {meta.belly && (
        <ellipse
          cx={a.torso.cx}
          cy={a.torso.top + a.torso.h * 0.58}
          rx={a.torso.w * 0.28}
          ry={a.torso.h * 0.26}
          fill={meta.belly}
        />
      )}
      {spec.base === "skeleton" && <Ribs a={a} />}
    </g>
  );
}

function SnowBalls({ a }: { a: Anchors }) {
  const buttonY = a.torso.top + a.torso.h * 0.42;
  return (
    <g>
      <path d={shirtPath(a)} fill="#f7fbff" {...ink} />
      <circle cx={a.cx} cy={buttonY} r={4} fill={INK} />
      <circle cx={a.cx} cy={buttonY + 18} r={4} fill={INK} />
      <circle cx={a.cx} cy={buttonY + 36} r={4.5} fill={INK} />
    </g>
  );
}

function PenguinBody({ a }: { a: Anchors }) {
  return (
    <g>
      <path d={shirtPath(a)} fill="#1c2430" {...ink} />
      <ellipse cx={a.cx} cy={a.torso.top + a.torso.h * 0.58} rx={a.torso.w * 0.26} ry={a.torso.h * 0.3} fill="#fffdf8" />
    </g>
  );
}

function NarwhalBody({ a }: { a: Anchors }) {
  return (
    <g>
      <path d={shirtPath(a)} fill="#6eb0d4" {...ink} />
      <ellipse cx={a.cx} cy={a.torso.top + a.torso.h * 0.58} rx={a.torso.w * 0.26} ry={a.torso.h * 0.28} fill="#f4fbff" />
    </g>
  );
}


function SnowHead({ a }: { a: Anchors }) {
  return (
    <g>
      <circle cx={a.head.cx} cy={a.head.cy} r={a.head.rx} fill="#f7fbff" {...ink} />
      <ellipse cx={a.head.cx - 10} cy={a.head.cy - 12} rx={8} ry={5} fill="#fff" opacity={0.45} />
    </g>
  );
}

function PenguinHead({ a }: { a: Anchors }) {
  return (
    <g>
      <ellipse cx={a.head.cx} cy={a.head.cy} rx={a.head.rx} ry={a.head.ry} fill="#1c2430" {...ink} />
      <ellipse cx={a.head.cx} cy={a.head.cy + 8} rx={a.head.rx * 0.62} ry={a.head.ry * 0.58} fill="#fffdf8" />
    </g>
  );
}

function NarwhalHead({ a }: { a: Anchors }) {
  return (
    <g>
      <ellipse cx={a.head.cx} cy={a.head.cy} rx={a.head.rx} ry={a.head.ry} fill="#6eb0d4" {...ink} />
      <ellipse cx={a.head.cx} cy={a.head.cy + 6} rx={a.head.rx * 0.55} ry={a.head.ry * 0.5} fill="#f4fbff" />
    </g>
  );
}


type DogBase = "pug" | "frenchie-grey" | "frenchie-cream";
type DogColors = {
  coat: string;
  shade: string;
  highlight: string;
  muzzle: string;
  muzzleShade: string;
  nose: string;
  inner: string;
  innerLight: string;
  wrinkle: string;
  dots: string;
  muzzleLine: string;
  outline: string;
};

/** Light Frenchie / pug: warm fawn coat with a soft taupe muzzle. */
const LIGHT_DOG: DogColors = {
  coat: "#e8c39e",
  shade: "#d4a87c",
  highlight: "#f3d8ba",
  muzzle: "#b0907a",
  muzzleShade: "#9c8270",
  nose: "#3b261d",
  inner: "#e8a699",
  innerLight: "#f6d3c6",
  wrinkle: "#b98a5e",
  dots: "#3a2620",
  muzzleLine: "#5a4034",
  outline: "#2b1810",
};

function isFrenchie(base: CharacterSpec["base"]): base is DogBase {
  return base === "pug" || base === "frenchie-grey" || base === "frenchie-cream";
}

const DOG_COLORS: Record<DogBase, DogColors> = {
  pug: LIGHT_DOG,
  "frenchie-cream": LIGHT_DOG,
  "frenchie-grey": {
    coat: "#3a363a",
    shade: "#2a272b",
    highlight: "#554f56",
    muzzle: "#2c282d",
    muzzleShade: "#221f23",
    nose: "#151215",
    inner: "#9e7270",
    innerLight: "#c49a94",
    wrinkle: "#6a626c",
    dots: "#b9b1ba",
    muzzleLine: "#8d848e",
    outline: "#18100c",
  },
};

/** French bulldog: tall upright bat ears with soft pink insides. */
function FrenchieEars({ a, base }: { a: Anchors; base: DogBase }) {
  const { cx, cy, rx, ry } = a.head;
  const c = DOG_COLORS[base];
  const ear = (side: number) => (
    <g key={side} transform={`translate(${cx} ${cy}) scale(${side} 1)`}>
      <path
        d={`M ${rx * 0.2} ${-ry * 0.55}
          C ${rx * 0.3} ${-ry * 1.05} ${rx * 0.5} ${-ry * 1.75} ${rx * 0.86} ${-ry * 1.92}
          C ${rx * 1.12} ${-ry * 1.98} ${rx * 1.28} ${-ry * 1.6} ${rx * 1.26} ${-ry * 1.1}
          C ${rx * 1.24} ${-ry * 0.55} ${rx * 1.12} ${-ry * 0.1} ${rx * 0.92} ${ry * 0.12}
          C ${rx * 0.7} ${ry * 0.05} ${rx * 0.45} ${-ry * 0.2} ${rx * 0.2} ${-ry * 0.55} Z`}
        fill={c.coat}
        stroke={c.outline}
        strokeWidth={3.4}
        strokeLinejoin="round"
      />
      <path
        d={`M ${rx * 0.46} ${-ry * 0.62}
          C ${rx * 0.54} ${-ry * 1.05} ${rx * 0.68} ${-ry * 1.55} ${rx * 0.88} ${-ry * 1.66}
          C ${rx * 1.04} ${-ry * 1.68} ${rx * 1.1} ${-ry * 1.36} ${rx * 1.08} ${-ry * 1.02}
          C ${rx * 1.06} ${-ry * 0.62} ${rx * 0.98} ${-ry * 0.3} ${rx * 0.86} ${-ry * 0.12}
          C ${rx * 0.7} ${-ry * 0.22} ${rx * 0.56} ${-ry * 0.4} ${rx * 0.46} ${-ry * 0.62} Z`}
        fill={c.inner}
      />
      <path d={`M ${rx * 0.62} ${-ry * 0.7} C ${rx * 0.7} ${-ry * 1.0} ${rx * 0.78} ${-ry * 1.3} ${rx * 0.9} ${-ry * 1.42}`} fill="none" stroke={c.innerLight} strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />
    </g>
  );
  return (
    <g>
      {ear(-1)}
      {ear(1)}
    </g>
  );
}

/** Cute French bulldog face: glossy brown eyes, forehead wrinkles, wide droopy muzzle, whiskers. */
function FrenchieFace({ a, base }: { a: Anchors; base: DogBase }) {
  const { cx, cy, rx, ry } = a.head;
  const c = DOG_COLORS[base];
  const eyeY = cy - ry * 0.1;
  const eyeDx = rx * 0.45;
  const mTop = cy + ry * 0.14;
  const eye = (side: number) => {
    const x = cx + side * eyeDx;
    return (
      <g key={side}>
        <circle cx={x} cy={eyeY} r={11} fill="#3a2418" stroke={c.outline} strokeWidth={2.8} />
        <circle cx={x} cy={eyeY + 1.2} r={6.6} fill="#5a3622" />
        <circle cx={x} cy={eyeY + 1.8} r={3.6} fill="#140c08" />
        <circle cx={x - 3.6} cy={eyeY - 3.8} r={3.6} fill="#fff" />
        <circle cx={x + 3.8} cy={eyeY + 4.2} r={1.7} fill="#fff" opacity={0.9} />
      </g>
    );
  };
  return (
    <g>
      {/* soft highlight on the forehead */}
      <ellipse cx={cx - rx * 0.22} cy={cy - ry * 0.62} rx={rx * 0.2} ry={ry * 0.1} fill={c.highlight} opacity={0.55} />
      {/* two curved forehead wrinkles + subtle eyebrow arcs */}
      <g fill="none" stroke={c.wrinkle} strokeWidth={2.4} strokeLinecap="round">
        <path d={`M ${cx - 15} ${cy - ry * 0.62} Q ${cx} ${cy - ry * 0.5} ${cx + 15} ${cy - ry * 0.62}`} />
        <path d={`M ${cx - 10} ${cy - ry * 0.44} Q ${cx} ${cy - ry * 0.34} ${cx + 10} ${cy - ry * 0.44}`} />
      </g>
      <g fill="none" stroke={c.shade} strokeWidth={2} strokeLinecap="round" opacity={0.9}>
        <path d={`M ${cx - eyeDx - 9} ${eyeY - 15} Q ${cx - eyeDx} ${eyeY - 19} ${cx - eyeDx + 9} ${eyeY - 15}`} />
        <path d={`M ${cx + eyeDx - 9} ${eyeY - 15} Q ${cx + eyeDx} ${eyeY - 19} ${cx + eyeDx + 9} ${eyeY - 15}`} />
      </g>
      {/* wide, soft droopy muzzle / jowls */}
      <path
        d={`M ${cx - rx * 0.64} ${mTop + 4}
          C ${cx - rx * 0.64} ${mTop - 10} ${cx - rx * 0.32} ${mTop - 14} ${cx} ${mTop - 14}
          C ${cx + rx * 0.32} ${mTop - 14} ${cx + rx * 0.64} ${mTop - 10} ${cx + rx * 0.64} ${mTop + 4}
          C ${cx + rx * 0.68} ${mTop + 26} ${cx + rx * 0.48} ${mTop + 41} ${cx + rx * 0.27} ${mTop + 39}
          C ${cx + rx * 0.13} ${mTop + 37} ${cx + rx * 0.1} ${mTop + 29} ${cx} ${mTop + 29}
          C ${cx - rx * 0.1} ${mTop + 29} ${cx - rx * 0.13} ${mTop + 37} ${cx - rx * 0.27} ${mTop + 39}
          C ${cx - rx * 0.48} ${mTop + 41} ${cx - rx * 0.68} ${mTop + 26} ${cx - rx * 0.64} ${mTop + 4} Z`}
        fill={c.muzzle}
        stroke={c.outline}
        strokeWidth={3.4}
        strokeLinejoin="round"
      />
      {/* lighter shading around the jowls so the snout reads clearly */}
      <path
        d={`M ${cx - rx * 0.56} ${mTop + 8} C ${cx - rx * 0.58} ${mTop + 24} ${cx - rx * 0.44} ${mTop + 34} ${cx - rx * 0.28} ${mTop + 33} C ${cx - rx * 0.42} ${mTop + 30} ${cx - rx * 0.5} ${mTop + 20} ${cx - rx * 0.5} ${mTop + 8} Z`}
        fill={c.muzzleShade}
        opacity={0.55}
      />
      <path
        d={`M ${cx + rx * 0.56} ${mTop + 8} C ${cx + rx * 0.58} ${mTop + 24} ${cx + rx * 0.44} ${mTop + 34} ${cx + rx * 0.28} ${mTop + 33} C ${cx + rx * 0.42} ${mTop + 30} ${cx + rx * 0.5} ${mTop + 20} ${cx + rx * 0.5} ${mTop + 8} Z`}
        fill={c.muzzleShade}
        opacity={0.55}
      />
      {/* mouth line under the nose + small chin */}
      <path d={`M ${cx} ${mTop + 9} L ${cx} ${mTop + 22}`} stroke={c.outline} strokeWidth={2.4} strokeLinecap="round" />
      <path d={`M ${cx - 10} ${mTop + 23} Q ${cx - 5} ${mTop + 28} ${cx} ${mTop + 23} Q ${cx + 5} ${mTop + 28} ${cx + 10} ${mTop + 23}`} fill="none" stroke={c.outline} strokeWidth={2.2} strokeLinecap="round" />
      {/* 3 diagonal whisker lines and dots on each cheek */}
      <g fill="none" stroke={c.muzzleLine} strokeWidth={1.8} strokeLinecap="round">
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <path d={`M ${cx + sd * rx * 0.3} ${mTop + 6} L ${cx + sd * rx * 0.56} ${mTop + 1}`} />
            <path d={`M ${cx + sd * rx * 0.31} ${mTop + 13} L ${cx + sd * rx * 0.58} ${mTop + 13}`} />
            <path d={`M ${cx + sd * rx * 0.3} ${mTop + 20} L ${cx + sd * rx * 0.54} ${mTop + 26}`} />
          </g>
        ))}
      </g>
      <g fill={c.dots}>
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <circle cx={cx + sd * rx * 0.34} cy={mTop + 9} r={1.4} />
            <circle cx={cx + sd * rx * 0.42} cy={mTop + 16} r={1.4} />
            <circle cx={cx + sd * rx * 0.34} cy={mTop + 24} r={1.4} />
          </g>
        ))}
      </g>
      {/* dark heart-shaped button nose */}
      <path
        d={`M ${cx - 12} ${mTop - 4} Q ${cx - 12} ${mTop - 10} ${cx - 6} ${mTop - 9} Q ${cx} ${mTop - 8} ${cx + 6} ${mTop - 9} Q ${cx + 12} ${mTop - 10} ${cx + 12} ${mTop - 4} Q ${cx + 11} ${mTop + 4} ${cx} ${mTop + 9} Q ${cx - 11} ${mTop + 4} ${cx - 12} ${mTop - 4} Z`}
        fill={c.nose}
        stroke={c.outline}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <ellipse cx={cx - 4.5} cy={mTop - 5} rx={3} ry={1.6} fill="#fff" opacity={0.5} />
      {eye(-1)}
      {eye(1)}
    </g>
  );
}

/** Iconic cartoon Grinch head: furry lime cheeks, mischievous yellow eyes, sly smirk. Top stays clean for hats. */
function GrinchFace({ a }: { a: Anchors }) {
  const { cx, cy, rx, ry } = a.head;
  const fur = (side: number) => (
    <path
      key={side}
      transform={`translate(${cx} ${cy}) scale(${side} 1)`}
      d={`M ${rx * 0.7} ${-ry * 0.55}
        L ${rx * 1.12} ${-ry * 0.42} L ${rx * 0.98} ${-ry * 0.22}
        L ${rx * 1.3} ${-ry * 0.05} L ${rx * 1.02} ${ry * 0.12}
        L ${rx * 1.26} ${ry * 0.34} L ${rx * 0.96} ${ry * 0.46}
        L ${rx * 1.02} ${ry * 0.72} L ${rx * 0.66} ${ry * 0.7} Z`}
      fill="#8cc63a"
      stroke={INK}
      strokeWidth={3.2}
      strokeLinejoin="round"
    />
  );
  const eyeY = cy - ry * 0.12;
  const eye = (side: number) => {
    const x = cx + side * rx * 0.36;
    return (
      <g key={side}>
        <path
          d={`M ${x - 11} ${eyeY + 3} Q ${x - 2} ${eyeY - 9} ${x + 11} ${eyeY - 1} Q ${x + 3} ${eyeY + 9} ${x - 11} ${eyeY + 3} Z`}
          fill="#f4ef8a"
          stroke={INK}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
        <ellipse cx={x + side * 1.5} cy={eyeY + 0.5} rx={2.6} ry={4} fill="#1c1424" />
        <path d={`M ${x - 11.5} ${eyeY + 3} Q ${x - 2} ${eyeY - 9.5} ${x + 11.5} ${eyeY - 1.2}`} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
      </g>
    );
  };
  return (
    <g>
      {fur(-1)}
      {fur(1)}
      <path
        d={`M ${cx} ${cy - ry}
          C ${cx + rx * 0.8} ${cy - ry} ${cx + rx * 1.02} ${cy - ry * 0.3} ${cx + rx * 0.96} ${cy + ry * 0.2}
          C ${cx + rx * 0.9} ${cy + ry * 0.62} ${cx + rx * 0.5} ${cy + ry * 0.86} ${cx} ${cy + ry * 1.04}
          C ${cx - rx * 0.5} ${cy + ry * 0.86} ${cx - rx * 0.9} ${cy + ry * 0.62} ${cx - rx * 0.96} ${cy + ry * 0.2}
          C ${cx - rx * 1.02} ${cy - ry * 0.3} ${cx - rx * 0.8} ${cy - ry} ${cx} ${cy - ry} Z`}
        fill="#8cc63a"
        stroke={INK}
        strokeWidth={3.4}
        strokeLinejoin="round"
      />
      <g fill="none" stroke="#5f9a26" strokeWidth={2} strokeLinecap="round">
        <path d={`M ${cx - rx * 0.86} ${cy + ry * 0.2} q 5 3 3 8`} />
        <path d={`M ${cx + rx * 0.86} ${cy + ry * 0.2} q -5 3 -3 8`} />
        <path d={`M ${cx - rx * 0.7} ${cy + ry * 0.55} q 4 2 3 6`} />
        <path d={`M ${cx + rx * 0.7} ${cy + ry * 0.55} q -4 2 -3 6`} />
      </g>
      {eye(-1)}
      {eye(1)}
      <path d={`M ${cx - rx * 0.78} ${eyeY - 20} L ${cx - rx * 0.1} ${eyeY - 8} L ${cx - rx * 0.12} ${eyeY - 15} L ${cx - rx * 0.74} ${eyeY - 27} Z`} fill="#1c1424" strokeLinejoin="round" />
      <path d={`M ${cx + rx * 0.78} ${eyeY - 20} L ${cx + rx * 0.1} ${eyeY - 8} L ${cx + rx * 0.12} ${eyeY - 15} L ${cx + rx * 0.74} ${eyeY - 27} Z`} fill="#1c1424" strokeLinejoin="round" />
      <path d={`M ${cx - 6} ${cy + ry * 0.2} Q ${cx} ${cy + ry * 0.12} ${cx + 6} ${cy + ry * 0.2} Q ${cx + 3} ${cy + ry * 0.32} ${cx} ${cy + ry * 0.34} Q ${cx - 3} ${cy + ry * 0.32} ${cx - 6} ${cy + ry * 0.2} Z`} fill="#6fae2e" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
      <path
        d={`M ${cx - rx * 0.78} ${cy + ry * 0.42}
          Q ${cx - rx * 0.3} ${cy + ry * 0.62} ${cx + rx * 0.2} ${cy + ry * 0.56}
          Q ${cx + rx * 0.62} ${cy + ry * 0.5} ${cx + rx * 0.84} ${cy + ry * 0.3}`}
        fill="none"
        stroke={INK}
        strokeWidth={3.4}
        strokeLinecap="round"
      />
      <path d={`M ${cx - rx * 0.62} ${cy + ry * 0.5} Q ${cx} ${cy + ry * 0.8} ${cx + rx * 0.66} ${cy + ry * 0.44} Q ${cx + rx * 0.1} ${cy + ry * 0.66} ${cx - rx * 0.62} ${cy + ry * 0.5} Z`} fill="#5d8f24" opacity={0.55} />
    </g>
  );
}

function Head({ a, meta }: { a: Anchors; meta: Meta }) {
  if (meta.head === "none" || (meta.head as string) === "pear") return null;
  const { cx, cy, rx, ry } = a.head;
  if (meta.head === "pear") {
    return (
      <path
        d={`M ${cx} ${cy - ry}
          C ${cx + rx * 0.75} ${cy - ry} ${cx + rx * 1.05} ${cy - ry * 0.15} ${cx + rx * 0.95} ${cy + ry * 0.45}
          C ${cx + rx * 0.7} ${cy + ry} ${cx - rx * 0.7} ${cy + ry} ${cx - rx * 0.95} ${cy + ry * 0.45}
          C ${cx - rx * 1.05} ${cy - ry * 0.15} ${cx - rx * 0.75} ${cy - ry} ${cx} ${cy - ry} Z`}
        fill={meta.skin}
        {...ink}
      />
    );
  }
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={meta.skin} {...ink} />
      {meta.head !== "skull" && (
        <ellipse cx={cx - rx * 0.28} cy={cy - ry * 0.38} rx={rx * 0.18} ry={ry * 0.12} fill="#fff" opacity={0.35} />
      )}
      {meta.head === "skull" && (
        <path d={`M ${cx - 6} ${cy + 8} L ${cx} ${cy + 16} L ${cx + 6} ${cy + 8}`} fill="none" stroke={INK} strokeWidth={2.4} />
      )}
    </g>
  );
}

function Ears({ a, meta, base }: { a: Anchors; meta: Meta; base?: CharacterSpec["base"] }) {
  if (meta.ear === "none" || base === "grinch" || base === "gnome") return null;
  if (meta.ear === "droop" && meta.earFill === "#c48a58") return <FrenchieEars a={a} base="pug" />;
  if (meta.ear === "bat" && meta.earFill === "#5e656e") return <FrenchieEars a={a} base="frenchie-grey" />;
  if (meta.ear === "bat" && meta.earFill === "#f0d0a4") return <FrenchieEars a={a} base="frenchie-cream" />;
  const { cx, cy, rx, ry } = a.head;
  const fill = meta.earFill ?? meta.skin;
  const inner = meta.innerEar;
  if (meta.ear === "elf") {
    return (
      <g>
        <path d={`M ${cx - rx + 6} ${cy - 2} L ${cx - rx - 34} ${cy - 42} L ${cx - rx} ${cy + 18} Z`} fill={fill} {...ink} />
        <path d={`M ${cx + rx - 6} ${cy - 2} L ${cx + rx + 34} ${cy - 42} L ${cx + rx} ${cy + 18} Z`} fill={fill} {...ink} />
      </g>
    );
  }
  if (meta.ear === "human") {
    return (
      <g>
        <ellipse cx={cx - rx - 1} cy={cy + 6} rx={9} ry={13} fill={fill} {...ink} />
        <ellipse cx={cx + rx + 1} cy={cy + 6} rx={9} ry={13} fill={fill} {...ink} />
      </g>
    );
  }
  if (meta.ear === "bear") {
    return (
      <g>
        <circle cx={cx - rx * 0.72} cy={cy - ry * 0.78} r={16} fill={fill} {...ink} />
        <circle cx={cx + rx * 0.72} cy={cy - ry * 0.78} r={16} fill={fill} {...ink} />
        {inner && <circle cx={cx - rx * 0.72} cy={cy - ry * 0.78} r={8} fill={inner} />}
        {inner && <circle cx={cx + rx * 0.72} cy={cy - ry * 0.78} r={8} fill={inner} />}
      </g>
    );
  }
  if (meta.ear === "deer") {
    return (
      <g>
        <ellipse cx={cx - rx * 0.55} cy={cy - ry - 8} rx={11} ry={26} fill={fill} {...ink} />
        <ellipse cx={cx + rx * 0.55} cy={cy - ry - 8} rx={11} ry={26} fill={fill} {...ink} />
        {inner && <ellipse cx={cx - rx * 0.55} cy={cy - ry - 4} rx={5} ry={14} fill={inner} />}
        {inner && <ellipse cx={cx + rx * 0.55} cy={cy - ry - 4} rx={5} ry={14} fill={inner} />}
      </g>
    );
  }
  if (meta.ear === "fox") {
    return (
      <g>
        <path d={`M ${cx - rx * 0.2} ${cy - ry * 0.4} L ${cx - rx * 0.85} ${cy - ry - 28} L ${cx - rx + 2} ${cy - ry * 0.15} Z`} fill={fill} {...ink} />
        <path d={`M ${cx + rx * 0.2} ${cy - ry * 0.4} L ${cx + rx * 0.85} ${cy - ry - 28} L ${cx + rx - 2} ${cy - ry * 0.15} Z`} fill={fill} {...ink} />
        {inner && (
          <path d={`M ${cx - rx * 0.28} ${cy - ry * 0.35} L ${cx - rx * 0.7} ${cy - ry - 14} L ${cx - rx + 4} ${cy - ry * 0.1} Z`} fill={inner} />
        )}
        {inner && (
          <path d={`M ${cx + rx * 0.28} ${cy - ry * 0.35} L ${cx + rx * 0.7} ${cy - ry - 14} L ${cx + rx - 4} ${cy - ry * 0.1} Z`} fill={inner} />
        )}
      </g>
    );
  }
  if (meta.ear === "bat") {
    return (
      <g>
        <path d={`M ${cx - rx * 0.2} ${cy - ry * 0.05} C ${cx - rx - 16} ${cy - ry - 8} ${cx - rx - 4} ${cy - ry - 64} ${cx - rx * 0.05} ${cy - ry - 6} Z`} fill={fill} {...ink} />
        <path d={`M ${cx + rx * 0.2} ${cy - ry * 0.05} C ${cx + rx + 16} ${cy - ry - 8} ${cx + rx + 4} ${cy - ry - 64} ${cx + rx * 0.05} ${cy - ry - 6} Z`} fill={fill} {...ink} />
        {inner && <path d={`M ${cx - rx * 0.4} ${cy - ry * 0.15} C ${cx - rx} ${cy - ry - 8} ${cx - rx + 10} ${cy - ry - 36} ${cx - rx * 0.2} ${cy - ry - 4} Z`} fill={inner} />}
        {inner && <path d={`M ${cx + rx * 0.4} ${cy - ry * 0.15} C ${cx + rx} ${cy - ry - 8} ${cx + rx - 10} ${cy - ry - 36} ${cx + rx * 0.2} ${cy - ry - 4} Z`} fill={inner} />}
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={cx - rx - 2} cy={cy + 10} rx={12} ry={16} fill={fill} {...ink} />
      <ellipse cx={cx + rx + 2} cy={cy + 10} rx={12} ry={16} fill={fill} {...ink} />
      {inner && <ellipse cx={cx - rx - 2} cy={cy + 12} rx={6} ry={9} fill={inner} />}
      {inner && <ellipse cx={cx + rx + 2} cy={cy + 12} rx={6} ry={9} fill={inner} />}
    </g>
  );
}

function EyePatches({ a }: { a: Anchors }) {
  const s = a.eyeScale;
  return (
    <g>
      <ellipse cx={a.eyeL.x - 1} cy={a.eyeL.y + 2} rx={15 * s} ry={17 * s} fill="#1a1a1a" transform={`rotate(-18 ${a.eyeL.x} ${a.eyeL.y})`} />
      <ellipse cx={a.eyeR.x + 1} cy={a.eyeR.y + 2} rx={15 * s} ry={17 * s} fill="#1a1a1a" transform={`rotate(18 ${a.eyeR.x} ${a.eyeR.y})`} />
    </g>
  );
}

function Cheeks({ a, color }: { a: Anchors; color: string }) {
  return (
    <g>
      <ellipse cx={a.eyeL.x - 12} cy={a.eyeL.y + 14} rx={8} ry={5} fill={color} opacity={0.75} />
      <ellipse cx={a.eyeR.x + 12} cy={a.eyeR.y + 14} rx={8} ry={5} fill={color} opacity={0.75} />
    </g>
  );
}

function Wrinkles({ a }: { a: Anchors }) {
  const { cx, cy } = a.head;
  return (
    <g fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" opacity={0.8}>
      <path d={`M ${cx - 18} ${cy - 10} Q ${cx} ${cy - 2} ${cx + 18} ${cy - 10}`} />
      <path d={`M ${cx - 14} ${cy - 2} Q ${cx} ${cy + 4} ${cx + 14} ${cy - 2}`} />
    </g>
  );
}

function Ribs({ a }: { a: Anchors }) {
  const cx = a.torso.cx;
  const top = a.torso.top + 18;
  return (
    <g fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round">
      <line x1={cx} y1={top - 6} x2={cx} y2={top + 58} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M ${cx - a.torso.w * 0.28} ${top + i * 14} Q ${cx} ${top + i * 14 + 8} ${cx + a.torso.w * 0.28} ${top + i * 14}`} />
      ))}
    </g>
  );
}

function SantaBeard({ a }: { a: Anchors }) {
  const { cx, cy, rx, ry } = a.head;
  const top = cy + ry * 0.05;
  return (
    <g>
      <path
        d={`M ${cx - rx * 0.78} ${top}
          Q ${cx - rx * 1.15} ${cy + ry} ${cx - rx * 0.35} ${cy + ry + 46}
          Q ${cx} ${cy + ry + 62} ${cx + rx * 0.35} ${cy + ry + 46}
          Q ${cx + rx * 1.15} ${cy + ry} ${cx + rx * 0.78} ${top}
          Q ${cx} ${top + 22} ${cx - rx * 0.78} ${top} Z`}
        fill="#f7f7f7"
        {...ink}
      />
      <path
        d={`M ${cx - 18} ${a.nose.y + 6} Q ${cx} ${a.nose.y + 16} ${cx + 18} ${a.nose.y + 6} Q ${cx} ${a.nose.y + 18} ${cx - 18} ${a.nose.y + 6}`}
        fill="#fff"
        {...ink}
      />
    </g>
  );
}

/** Christmas gnome: big fluffy wavy grey-white beard with scalloped edges and thick outlines. */
function GnomeBeard({ a }: { a: Anchors }) {
  const x = a.head.cx;
  const top = a.head.cy - 4;
  return (
    <g>
      <path
        d={`M ${x - 40} ${top}
          C ${x - 50} ${top + 6} ${x - 52} ${top + 22} ${x - 46} ${top + 30}
          C ${x - 52} ${top + 40} ${x - 46} ${top + 54} ${x - 38} ${top + 58}
          C ${x - 40} ${top + 70} ${x - 30} ${top + 80} ${x - 22} ${top + 80}
          C ${x - 18} ${top + 92} ${x - 6} ${top + 98} ${x} ${top + 92}
          C ${x + 6} ${top + 98} ${x + 18} ${top + 92} ${x + 22} ${top + 80}
          C ${x + 30} ${top + 80} ${x + 40} ${top + 70} ${x + 38} ${top + 58}
          C ${x + 46} ${top + 54} ${x + 52} ${top + 40} ${x + 46} ${top + 30}
          C ${x + 52} ${top + 22} ${x + 50} ${top + 6} ${x + 40} ${top}
          Z`}
        fill="#c9cacc"
        stroke={INK}
        strokeWidth={3.4}
        strokeLinejoin="round"
      />
      <path
        d={`M ${x - 36} ${top + 4} C ${x - 44} ${top + 14} ${x - 42} ${top + 30} ${x - 34} ${top + 36}
          C ${x - 38} ${top + 46} ${x - 30} ${top + 56} ${x - 24} ${top + 56}
          C ${x - 22} ${top + 68} ${x - 10} ${top + 76} ${x} ${top + 72}
          C ${x + 10} ${top + 76} ${x + 22} ${top + 68} ${x + 24} ${top + 56}
          C ${x + 30} ${top + 56} ${x + 38} ${top + 46} ${x + 34} ${top + 36}
          C ${x + 42} ${top + 30} ${x + 44} ${top + 14} ${x + 36} ${top + 4} Z`}
        fill="#e3e4e6"
      />
      <g fill="none" stroke="#5d5f66" strokeWidth={2.6} strokeLinecap="round">
        <path d={`M ${x - 30} ${top + 20} q 3 6 -1 10 q -3 3 -1 7`} />
        <path d={`M ${x + 26} ${top + 18} q -3 6 1 10 q 3 3 0 7`} />
        <path d={`M ${x - 20} ${top + 40} q 4 5 0 9 q -3 3 0 6`} />
        <path d={`M ${x + 6} ${top + 36} q -5 5 -1 10 q 4 3 0 7`} />
        <path d={`M ${x + 22} ${top + 42} q -3 5 1 9`} />
        <path d={`M ${x - 8} ${top + 62} q 4 5 0 9 q -3 3 1 6`} />
        <path d={`M ${x - 30} ${top + 52} q 3 5 -1 8`} />
        <path d={`M ${x + 14} ${top + 62} q -3 5 1 8`} />
      </g>
    </g>
  );
}

function GnomeEyes({ a }: { a: Anchors }) {
  return (
    <g fill={INK}>
      <circle cx={a.head.cx - 13} cy={a.head.cy - 17} r={3.8} />
      <circle cx={a.head.cx + 13} cy={a.head.cy - 17} r={3.8} />
    </g>
  );
}

/** Round peach gnome nose peeking out under the hat, sitting on top of the beard. */
function GnomeNose({ a }: { a: Anchors }) {
  const x = a.head.cx;
  const y = a.head.cy - 2;
  return (
    <g>
      <ellipse cx={x} cy={y + 1} rx={17} ry={13.5} fill="#f4c9a6" stroke="#111" strokeWidth={3.2} />
      <ellipse cx={x - 5} cy={y - 4} rx={5.5} ry={3.2} fill="#ffe6d2" opacity={0.95} />
    </g>
  );
}

/** Big slouchy red knitted gnome hat pulled down over the eyes, with a floppy tip and knit shading. */
function GnomeHat({ a }: { a: Anchors }) {
  const x = a.head.cx;
  const brim = a.head.cy - 8;
  return (
    <g>
      <path
        d={`M ${x - 44} ${brim + 4}
          C ${x - 52} ${brim - 34} ${x - 44} ${brim - 78} ${x - 22} ${brim - 104}
          C ${x - 10} ${brim - 118} ${x + 8} ${brim - 128} ${x + 24} ${brim - 122}
          C ${x + 36} ${brim - 116} ${x + 34} ${brim - 102} ${x + 22} ${brim - 98}
          C ${x + 14} ${brim - 94} ${x + 12} ${brim - 86} ${x + 20} ${brim - 76}
          C ${x + 36} ${brim - 58} ${x + 46} ${brim - 26} ${x + 44} ${brim + 6}
          C ${x + 24} ${brim - 6} ${x - 22} ${brim - 6} ${x - 44} ${brim + 4} Z`}
        fill="#c8202a"
        stroke={INK}
        strokeWidth={3.6}
        strokeLinejoin="round"
      />
      <path d={`M ${x - 20} ${brim - 104} C ${x - 6} ${brim - 120} ${x + 22} ${brim - 130} ${x + 26} ${brim - 118} C ${x + 30} ${brim - 106} ${x + 8} ${brim - 100} ${x - 2} ${brim - 92} Z`} fill="#a8161f" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <g fill="#e2404a" opacity={0.75}>
        <path d={`M ${x - 34} ${brim - 44} C ${x - 22} ${brim - 52} ${x - 6} ${brim - 50} ${x + 2} ${brim - 44} C ${x - 8} ${brim - 44} ${x - 24} ${brim - 44} ${x - 34} ${brim - 38} Z`} />
        <path d={`M ${x + 12} ${brim - 56} C ${x + 24} ${brim - 52} ${x + 32} ${brim - 42} ${x + 34} ${brim - 34} C ${x + 26} ${brim - 42} ${x + 18} ${brim - 48} ${x + 10} ${brim - 50} Z`} />
        <path d={`M ${x - 38} ${brim - 20} C ${x - 20} ${brim - 28} ${x + 16} ${brim - 28} ${x + 36} ${brim - 20} C ${x + 18} ${brim - 22} ${x - 18} ${brim - 22} ${x - 38} ${brim - 14} Z`} />
      </g>
      <g fill="#8f1119" opacity={0.55}>
        <path d={`M ${x - 40} ${brim - 30} C ${x - 30} ${brim - 36} ${x - 22} ${brim - 34} ${x - 18} ${brim - 30} C ${x - 26} ${brim - 31} ${x - 34} ${brim - 28} ${x - 40} ${brim - 24} Z`} />
        <path d={`M ${x + 20} ${brim - 30} C ${x + 30} ${brim - 32} ${x + 38} ${brim - 24} ${x + 40} ${brim - 16} C ${x + 34} ${brim - 24} ${x + 26} ${brim - 26} ${x + 20} ${brim - 24} Z`} />
      </g>
      <path
        d={`M ${x - 46} ${brim + 2}
          C ${x - 24} ${brim - 10} ${x + 24} ${brim - 10} ${x + 46} ${brim + 2}
          C ${x + 48} ${brim + 8} ${x + 44} ${brim + 14} ${x + 36} ${brim + 13}
          C ${x + 18} ${brim + 4} ${x - 18} ${brim + 4} ${x - 36} ${brim + 13}
          C ${x - 44} ${brim + 14} ${x - 48} ${brim + 8} ${x - 46} ${brim + 2} Z`}
        fill="#b51a23"
        stroke={INK}
        strokeWidth={3.4}
        strokeLinejoin="round"
      />
    </g>
  );
}

function HairBack({ a, spec }: { a: Anchors; spec: CharacterSpec }) {
  const { cx, cy, rx, ry } = a.head;
  if (spec.base === "mrs") {
    return <ellipse cx={cx} cy={cy + 2} rx={rx + 16} ry={ry + 14} fill="#f7f4ee" {...ink} />;
  }
  if (spec.base === "cindy") {
    const color = "#f2c94c";
    const curls: [number, number, number][] = [
      [cx - rx - 2, cy, 16],
      [cx + rx + 2, cy, 16],
      [cx - rx * 0.65, cy - ry * 0.55, 15],
      [cx + rx * 0.65, cy - ry * 0.55, 15],
      [cx, cy - ry - 4, 14],
      [cx - rx * 0.2, cy + ry * 0.35, 13],
      [cx + rx * 0.2, cy + ry * 0.35, 13],
      [cx - rx * 0.95, cy + ry * 0.35, 13],
      [cx + rx * 0.95, cy + ry * 0.35, 13],
    ];
    return (
      <g>
        {curls.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={color} {...ink} />
        ))}
      </g>
    );
  }
  if (spec.base === "oldman") {
    return (
      <g>
        <ellipse cx={cx - rx + 2} cy={cy + 6} rx={14} ry={18} fill="#f7f4ee" {...ink} />
        <ellipse cx={cx + rx - 2} cy={cy + 6} rx={14} ry={18} fill="#f7f4ee" {...ink} />
      </g>
    );
  }
  return null;
}

function Bun({ a }: { a: Anchors }) {
  const { cx, cy, ry } = a.head;
  return (
    <g>
      <circle cx={cx - 8} cy={cy - ry - 2} r={18} fill="#f7f4ee" {...ink} />
      <circle cx={cx + 12} cy={cy - ry + 6} r={14} fill="#fff" {...ink} />
    </g>
  );
}

function ForeheadCurl({ a }: { a: Anchors }) {
  return <circle cx={a.head.cx + 8} cy={a.head.cy - a.head.ry + 16} r={11} fill="#f2c94c" {...ink} />;
}


function FoxTail({ a }: { a: Anchors }) {
  return (
    <g>
      <path
        d={`M ${a.cx + 16} ${a.torso.top + 40}
          Q ${a.cx + 78} ${a.torso.top + 10} ${a.cx + 70} ${a.torso.top - 36}
          Q ${a.cx + 40} ${a.torso.top - 8} ${a.cx + 8} ${a.torso.top + 24} Z`}
        fill="#ef7d2a"
        {...ink}
      />
      <path
        d={`M ${a.cx + 62} ${a.torso.top - 20} Q ${a.cx + 74} ${a.torso.top - 36} ${a.cx + 58} ${a.torso.top - 8}`}
        fill="#fff7ee"
        {...ink}
      />
    </g>
  );
}

function PugTail({ a }: { a: Anchors }) {
  return (
    <path
      d={`M ${a.cx + a.torso.w * 0.35} ${a.torso.top + 30}
        Q ${a.cx + a.torso.w * 0.7} ${a.torso.top + 10} ${a.cx + a.torso.w * 0.5} ${a.torso.top + 36}`}
      fill="none"
      stroke="#c99660"
      strokeWidth={8}
      strokeLinecap="round"
    />
  );
}

function LimbLine({ from, to, color, width }: { from: Pt; to: Pt; color: string; width: number }) {
  return (
    <g>
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={INK} strokeWidth={width * 2 + SW_OUT} strokeLinecap="round" />
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth={width * 2} strokeLinecap="round" />
    </g>
  );
}

const SW_OUT = 6;

function Arm({
  side,
  a,
  meta,
  spec,
  pose,
  sleeve,
}: {
  side: "left" | "right";
  a: Anchors;
  meta: Meta;
  spec: CharacterSpec;
  pose: "idle" | "wave";
  sleeve: Sleeve | null;
}) {
  const shoulder = side === "left" ? a.shoulderL : a.shoulderR;
  const hand = side === "left" ? a.handL : a.handR;
  const waving = pose === "wave" && side === "right";
  const origin = `${shoulder.x} ${shoulder.y}`;
  return (
    <g>
      {waving && (
        <animateTransform
          attributeName="transform"
          type="rotate"
          values={`0 ${origin}; -58 ${origin}; -24 ${origin}; -64 ${origin}; -30 ${origin}; -52 ${origin}; 0 ${origin}`}
          keyTimes="0;0.14;0.3;0.46;0.62;0.78;1"
          dur="1.6s"
          fill="freeze"
          repeatCount="1"
        />
      )}
      {meta.limbKind === "flipper" ? (
        <Flipper shoulder={shoulder} hand={hand} fill={meta.limb} />
      ) : meta.limbKind === "stick" ? (
        <Stick shoulder={shoulder} hand={hand} />
      ) : meta.limbKind === "bone" ? (
        <Bone shoulder={shoulder} hand={hand} color={meta.limb} />
      ) : (
        <LimbLine from={shoulder} to={hand} color={meta.limb} width={a.armW} />
      )}
      {sleeve && <SleeveBand shoulder={shoulder} hand={hand} sleeve={sleeve} armW={a.armW} />}
      {meta.limbKind === "arm" && (
        <circle cx={hand.x} cy={hand.y} r={a.armW * 0.95} fill={meta.hand} {...ink} />
      )}
      {spec.base === "grinch" && <Fingers hand={hand} />}
    </g>
  );
}

function SleeveBand({
  shoulder,
  hand,
  sleeve,
  armW,
}: {
  shoulder: Pt;
  hand: Pt;
  sleeve: Sleeve;
  armW: number;
}) {
  const end = along(shoulder, hand, sleeve.reach);
  return (
    <g>
      <LimbLine from={shoulder} to={end} color={sleeve.color} width={armW + sleeve.extra * 0.45} />
      {sleeve.cuff && <circle cx={end.x} cy={end.y} r={armW + 2} fill={sleeve.cuff} {...ink} />}
    </g>
  );
}

function Flipper({ shoulder, hand, fill }: { shoulder: Pt; hand: Pt; fill: string }) {
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  return (
    <path
      d={`M ${shoulder.x + px * 8} ${shoulder.y + py * 8}
        L ${hand.x + px * 16} ${hand.y + py * 16}
        Q ${hand.x + dx * 0.12} ${hand.y + dy * 0.12} ${hand.x - px * 16} ${hand.y - py * 16}
        L ${shoulder.x - px * 8} ${shoulder.y - py * 8} Z`}
      fill={fill}
      {...ink}
    />
  );
}

function Stick({ shoulder, hand }: { shoulder: Pt; hand: Pt }) {
  const mid = along(shoulder, hand, 0.62);
  const tip = along(shoulder, hand, 0.92);
  return (
    <g stroke="#6b4423" strokeLinecap="round">
      <line x1={shoulder.x} y1={shoulder.y} x2={hand.x} y2={hand.y} strokeWidth={7} />
      <line x1={mid.x} y1={mid.y} x2={mid.x - 10} y2={mid.y - 12} strokeWidth={4} />
      <line x1={tip.x} y1={tip.y} x2={tip.x + 8} y2={tip.y - 14} strokeWidth={4} />
    </g>
  );
}

function Bone({ shoulder, hand, color }: { shoulder: Pt; hand: Pt; color: string }) {
  const mid = along(shoulder, hand, 0.5);
  return (
    <g>
      <LimbLine from={shoulder} to={hand} color={color} width={4.5} />
      <circle cx={shoulder.x} cy={shoulder.y} r={5} fill={color} {...ink} />
      <circle cx={mid.x} cy={mid.y} r={4} fill={color} {...ink} />
      <circle cx={hand.x} cy={hand.y} r={5} fill={color} {...ink} />
    </g>
  );
}

function Fingers({ hand }: { hand: Pt }) {
  return (
    <g stroke="#217a36" strokeWidth={3} strokeLinecap="round">
      <line x1={hand.x} y1={hand.y} x2={hand.x - 8} y2={hand.y + 12} />
      <line x1={hand.x} y1={hand.y} x2={hand.x + 2} y2={hand.y + 14} />
      <line x1={hand.x} y1={hand.y} x2={hand.x + 10} y2={hand.y + 10} />
    </g>
  );
}
