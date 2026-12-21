export const BASE_IDS = [
  "snowman",
  "elf",
  "reindeer",
  "polar",
  "panda",
  "narwhal",
  "santa",
  "mrs",
  "gingerbread",
  "gnome",
  "frenchie-grey",
  "frenchie-cream",
  "pug",
  "grinch",
  "rudolph",
  "fox",
  "penguin",
  "oldman",
  "cindy",
  "skeleton",
] as const;

export const HEADWEAR_IDS = [
  "none",
  "santa-red",
  "santa-green",
  "santa-blue",
  "santa-purple",
  "santa-pink",
  "santa-gold",
  "santa-black",
  "santa-white",
  "antlers",
  "party",
  "tophat",
  "tophat-tall",
  "afro",
  "cone-green",
  "beanie-pink",
  "beanie-red",
] as const;

export const EYEWEAR_IDS = ["none", "monocle", "vipers", "round", "regular", "grandma"] as const;
export const MUSTACHE_IDS = ["none", "basic", "curly"] as const;
export const GRILLS_IDS = ["none", "diamond", "gold"] as const;
export const OUTFIT_IDS = [
  "tuxedo",
  "santa-suit",
  "basketball",
  "baseball",
  "coat",
  "hoodie",
  "tee",
  "scarf",
  "polar-suit",
  "elf-outfit",
] as const;

export type BaseId = (typeof BASE_IDS)[number];
export type HeadwearId = (typeof HEADWEAR_IDS)[number];
export type EyewearId = (typeof EYEWEAR_IDS)[number];
export type MustacheId = (typeof MUSTACHE_IDS)[number];
export type GrillsId = (typeof GRILLS_IDS)[number];
export type OutfitId = (typeof OUTFIT_IDS)[number];

export interface CharacterSpec {
  base: BaseId;
  headwear: HeadwearId;
  eyewear: EyewearId;
  mustache: MustacheId;
  grills: GrillsId;
  outfit: OutfitId;
}

export const DEFAULT_SPEC: CharacterSpec = {
  base: "snowman",
  headwear: "none",
  eyewear: "none",
  mustache: "none",
  grills: "none",
  outfit: "santa-suit",
};

export const BASE_LABELS: Record<BaseId, string> = {
  snowman: "Snowman",
  elf: "Elf",
  reindeer: "Reindeer",
  polar: "Polar bear",
  panda: "Panda",
  narwhal: "Narwhal",
  santa: "Santa",
  mrs: "Mrs. Claus",
  gingerbread: "Gingerbread",
  gnome: "Garden gnome",
  "frenchie-grey": "Grey frenchie",
  "frenchie-cream": "Cream frenchie",
  pug: "Pug",
  grinch: "Grinch",
  rudolph: "Rudolph",
  fox: "Fox",
  penguin: "Penguin",
  oldman: "Old man",
  cindy: "Cindy Lou",
  skeleton: "Skeleton",
};

export const HEADWEAR_LABELS: Record<HeadwearId, string> = {
  none: "None",
  "santa-red": "Red Santa hat",
  "santa-green": "Green Santa hat",
  "santa-blue": "Blue Santa hat",
  "santa-purple": "Purple Santa hat",
  "santa-pink": "Pink Santa hat",
  "santa-gold": "Gold Santa hat",
  "santa-black": "Black Santa hat",
  "santa-white": "White Santa hat",
  antlers: "Antlers",
  party: "Party hat",
  tophat: "Top hat",
  "tophat-tall": "Tall top hat",
  afro: "Afro",
  "cone-green": "Green cone",
  "beanie-pink": "Pink beanie",
  "beanie-red": "Red beanie",
};

export const EYEWEAR_LABELS: Record<EyewearId, string> = {
  none: "None",
  monocle: "Monocle",
  vipers: "Sport shades",
  round: "Round glasses",
  regular: "Glasses",
  grandma: "Grandma glasses",
};

export const MUSTACHE_LABELS: Record<MustacheId, string> = {
  none: "None",
  basic: "Mustache",
  curly: "Curly mustache",
};

export const GRILLS_LABELS: Record<GrillsId, string> = {
  none: "None",
  diamond: "Diamond grills",
  gold: "Gold grills",
};

export const OUTFIT_LABELS: Record<OutfitId, string> = {
  tuxedo: "Tuxedo",
  "santa-suit": "Santa suit",
  basketball: "Basketball",
  baseball: "Baseball",
  coat: "Coat",
  hoodie: "Hoodie",
  tee: "T-shirt",
  scarf: "Scarf",
  "polar-suit": "Polar bear suit",
  "elf-outfit": "Elf outfit",
};

export const FACE_ITEMS: { id: string; label: string }[] = [
  { id: "none", label: "None" },
  { id: "monocle", label: EYEWEAR_LABELS.monocle },
  { id: "vipers", label: EYEWEAR_LABELS.vipers },
  { id: "round", label: EYEWEAR_LABELS.round },
  { id: "regular", label: EYEWEAR_LABELS.regular },
  { id: "grandma", label: EYEWEAR_LABELS.grandma },
  { id: "basic", label: MUSTACHE_LABELS.basic },
  { id: "curly", label: MUSTACHE_LABELS.curly },
  { id: "diamond", label: GRILLS_LABELS.diamond },
  { id: "gold", label: GRILLS_LABELS.gold },
];

export type CreatorTab = "base" | "headwear" | "face" | "outfit";

export const TABS: { id: CreatorTab; label: string }[] = [
  { id: "base", label: "Character" },
  { id: "headwear", label: "Headwear" },
  { id: "face", label: "Face" },
  { id: "outfit", label: "Outfit" },
];

export function describe(spec: CharacterSpec): string {
  const bits = [BASE_LABELS[spec.base]];
  bits.push(OUTFIT_LABELS[spec.outfit]);
  if (spec.headwear !== "none") bits.push(HEADWEAR_LABELS[spec.headwear]);
  if (spec.eyewear !== "none") bits.push(EYEWEAR_LABELS[spec.eyewear]);
  if (spec.mustache !== "none") bits.push(MUSTACHE_LABELS[spec.mustache]);
  if (spec.grills !== "none") bits.push(GRILLS_LABELS[spec.grills]);
  return bits.join(", ");
}
