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
  type CreatorTab,
  type EyewearId,
  type GrillsId,
  type HeadwearId,
  type MustacheId,
  type OutfitId,
} from "./catalog";

function includes(list: readonly string[], id: string): boolean {
  return list.includes(id);
}

export function applyFace(spec: CharacterSpec, id: string): CharacterSpec {
  if (id === "none") {
    return { ...spec, eyewear: "none", mustache: "none", grills: "none" };
  }
  if (includes(EYEWEAR_IDS, id) && id !== "none") {
    const eyewear = (spec.eyewear === id ? "none" : id) as EyewearId;
    return { ...spec, eyewear };
  }
  if (includes(MUSTACHE_IDS, id) && id !== "none") {
    const mustache = (spec.mustache === id ? "none" : id) as MustacheId;
    return { ...spec, mustache };
  }
  if (includes(GRILLS_IDS, id) && id !== "none") {
    const grills = (spec.grills === id ? "none" : id) as GrillsId;
    return { ...spec, grills };
  }
  return spec;
}

export function isSelected(spec: CharacterSpec, tab: CreatorTab, id: string): boolean {
  if (tab === "base") return spec.base === id;
  if (tab === "headwear") return spec.headwear === id;
  if (tab === "outfit") return spec.outfit === id;
  if (id === "none") {
    return spec.eyewear === "none" && spec.mustache === "none" && spec.grills === "none";
  }
  return spec.eyewear === id || spec.mustache === id || spec.grills === id;
}

export function applyItem(spec: CharacterSpec, tab: CreatorTab, id: string): CharacterSpec {
  if (tab === "base" && includes(BASE_IDS, id)) return { ...spec, base: id as BaseId };
  if (tab === "headwear" && includes(HEADWEAR_IDS, id)) return { ...spec, headwear: id as HeadwearId };
  if (tab === "outfit" && includes(OUTFIT_IDS, id)) return { ...spec, outfit: id as OutfitId };
  if (tab === "face") return applyFace(spec, id);
  return spec;
}

/** Thumbnail always shows the item equipped, even if tapping it would toggle it off. */
export function tileSpec(current: CharacterSpec, tab: CreatorTab, id: string): CharacterSpec {
  if (tab === "base" && includes(BASE_IDS, id)) {
    return { ...DEFAULT_SPEC, base: id as BaseId };
  }
  if (tab === "headwear" && includes(HEADWEAR_IDS, id)) return { ...current, headwear: id as HeadwearId };
  if (tab === "outfit" && includes(OUTFIT_IDS, id)) return { ...current, outfit: id as OutfitId };
  if (tab === "face") {
    if (id === "none") return { ...current, eyewear: "none", mustache: "none", grills: "none" };
    if (includes(EYEWEAR_IDS, id)) return { ...current, eyewear: id as EyewearId };
    if (includes(MUSTACHE_IDS, id)) return { ...current, mustache: id as MustacheId };
    if (includes(GRILLS_IDS, id)) return { ...current, grills: id as GrillsId };
  }
  return current;
}

function pick<T>(list: readonly T[], rng: () => number): T {
  return list[Math.floor(rng() * list.length)]!;
}

export function randomSpec(rng: () => number = Math.random): CharacterSpec {
  return {
    base: pick(BASE_IDS, rng),
    headwear: pick(HEADWEAR_IDS, rng),
    eyewear: pick(EYEWEAR_IDS, rng),
    mustache: pick(MUSTACHE_IDS, rng),
    grills: pick(GRILLS_IDS, rng),
    outfit: pick(OUTFIT_IDS, rng),
  };
}
