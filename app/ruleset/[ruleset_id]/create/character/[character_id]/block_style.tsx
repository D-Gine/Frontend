import {
  Activity,
  Angry,
  Brain,
  Church,
  Crown,
  Drama,
  Dumbbell,
  Ear,
  EyeOff,
  Hand,
  Handshake,
  Leaf,
  MessageCircle,
  Music,
  PawPrint,
  ScrollText,
  Search,
  Sparkles,
  Stethoscope,
  Tent,
  Wind,
  Award,
  Backpack,
  Compass,
  Dices,
  Eye,
  Flame,
  Footprints,
  Gauge,
  Heart,
  HeartPulse,
  Languages,
  Lightbulb,
  Link,
  ListChecks,
  Scale,
  Shield,
  ShieldCheck,
  Skull,
  Star,
  Swords,
  TrendingUp,
  User,
  Users,
  Wand,
  Zap,
  CloudLightning,
  type LucideIcon,
} from "lucide-react";
import { artFor } from "@/components/TypedSetters/choosers/icons";

/**
 * The look of a block follows what it holds, like the boxes of the paper sheet:
 * a field, a shield, a medallion, a ruled page, a list... The shapes are in
 * sheet.css, keyed by `data-family`.
 */
export const BLOCK_FAMILY: Record<string, string> = {
  level: "field",
  class: "field",
  background: "field",
  player: "field",
  race: "field",
  alignment: "field",
  xp: "field",
  abilities: "stats",
  armor: "medal",
  initiative: "medal",
  speed: "medal",
  inspiration: "ribbon",
  proficiency: "ribbon",
  passive: "ribbon",
  saves: "checks",
  skills: "checks",
  hp: "vital",
  temp_hp: "vital",
  hit_dice: "vital",
  death_saves: "vital",
  traits: "ruled",
  ideals: "ruled",
  bonds: "ruled",
  flaws: "ruled",
  attacks: "ledger",
  features: "ledger",
  equipment: "ledger",
  proficiencies: "ledger",
};

const BLOCK_ICONS: Record<string, LucideIcon> = {
  level: TrendingUp,
  class: Swords,
  background: ScrollText,
  player: User,
  race: Users,
  alignment: Scale,
  xp: Star,
  abilities: Dumbbell,
  armor: Shield,
  initiative: Zap,
  speed: Footprints,
  inspiration: Sparkles,
  proficiency: Award,
  passive: Eye,
  saves: ShieldCheck,
  skills: ListChecks,
  hp: Heart,
  temp_hp: HeartPulse,
  hit_dice: Dices,
  death_saves: Skull,
  traits: User,
  ideals: Lightbulb,
  bonds: Link,
  flaws: CloudLightning,
  attacks: Wand,
  features: Sparkles,
  equipment: Backpack,
  proficiencies: Languages,
};

// Blocks whose title is plain text, without an icon.
const NO_TITLE_ICON = new Set([
  "equipment",
  "features",
  "proficiencies",
  "saves",
  "proficiency",
  "inspiration",
]);

const ALIGNMENT_ICONS: [RegExp, LucideIcon][] = [
  [/lawful/i, Scale],
  [/chaotic/i, Wind],
  [/neutral/i, Compass],
];

// The words shown in a block, in order.
// (the texts of two rows come joined: "RaceDragonborn")
const wordsOf = (text: string) =>
  text.replace(/([a-z])([A-Z])/g, "$1 $2").split(/[^A-Za-z-]+/).filter(Boolean);

/**
 * The icon in the title of a block. Once a class or a race is chosen, it is the
 * emblem of the choice (`text` is what the block shows); an alignment shows its axis.
 */
export function BlockIcon({ blockId, text = "" }: { blockId: string; text?: string }) {
  const words = wordsOf(text);
  if (NO_TITLE_ICON.has(blockId)) return null;
  let Icon = BLOCK_ICONS[blockId];
  if (blockId === "alignment") {
    Icon = ALIGNMENT_ICONS.find(([re]) => words.some((w) => re.test(w)))?.[1] ?? Icon;
  }
  if (!Icon) return null;
  return (
    <span className="sheet-block-icon" aria-hidden>
      <Icon size={16} strokeWidth={1.6} />
    </span>
  );
}

/** The illustrations of the classes or the races a block shows (the ones of the carousels). */
export function emblemsOf(blockId: string, text: string): string[] {
  if (blockId !== "class" && blockId !== "race") return [];
  const found = wordsOf(text).flatMap((w) => artFor(w) ?? []);
  return [...new Set(found)];
}

export function Emblems({ icons }: { icons: string[] }) {
  return (
    <div className="sheet-emblems" aria-hidden>
      {icons.map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" className="sheet-art" />
      ))}
    </div>
  );
}

/** The picture of the class chosen on the sheet (its first class), if it has one. */
export function classArtOf(text: string): string | undefined {
  return wordsOf(text)
    .map((w) => artFor(w))
    .find((src) => src?.includes("/classes/"));
}

// The six abilities and the eighteen skills each have a small drawing.
const KEY_ICONS: Record<string, LucideIcon> = {
  str: Dumbbell,
  strength: Dumbbell,
  dex: Wind,
  dexterity: Wind,
  con: HeartPulse,
  constitution: HeartPulse,
  int: Brain,
  intelligence: Brain,
  wis: Eye,
  wisdom: Eye,
  cha: Crown,
  charisma: Crown,
  acrobatics: Activity,
  animal_handling: PawPrint,
  arcana: Sparkles,
  athletics: Dumbbell,
  deception: Drama,
  history: ScrollText,
  insight: Eye,
  intimidation: Angry,
  investigation: Search,
  medicine: Stethoscope,
  nature: Leaf,
  perception: Ear,
  performance: Music,
  persuasion: Handshake,
  religion: Church,
  sleight_of_hand: Hand,
  stealth: EyeOff,
  survival: Tent,
};

export function KeyIcon({ name, size = 14 }: { name: string; size?: number }) {
  const Icon = KEY_ICONS[name.toLowerCase().replace(/[\s-]+/g, "_")];
  if (!Icon) return null;
  return (
    <span className="sheet-key-icon" aria-hidden>
      <Icon size={size} strokeWidth={1.7} />
    </span>
  );
}

// ---- Which ability a skill depends on, and how well the hero masters it ----

const ABILITY_ALIASES: Record<string, string> = {
  str: "str", strength: "str",
  dex: "dex", dexterity: "dex",
  con: "con", constitution: "con",
  int: "int", intelligence: "int",
  wis: "wis", wisdom: "wis",
  cha: "cha", charisma: "cha",
};

/** "Strength" / "strength" / "str" -> "str" */
export function abilityOf(key: string): string | undefined {
  return ABILITY_ALIASES[key.toLowerCase()];
}

export const SKILL_ABILITY: Record<string, string> = {
  acrobatics: "dex",
  animal_handling: "wis",
  arcana: "int",
  athletics: "str",
  deception: "cha",
  history: "int",
  insight: "wis",
  intimidation: "cha",
  investigation: "int",
  medicine: "wis",
  nature: "int",
  perception: "wis",
  performance: "cha",
  persuasion: "cha",
  religion: "int",
  sleight_of_hand: "dex",
  stealth: "dex",
  survival: "wis",
};

export type Mastery = "none" | "proficient" | "expert";

export type MasteryContext = { mods: Record<string, number>; bonus: number | undefined };

/** The ability modifiers and the proficiency bonus, found among the computed values of the sheet. */
export function masteryContext(
  derived: Record<string, { name: string; value: unknown }>,
): MasteryContext {
  const mods: Record<string, number> = {};
  let bonus: number | undefined;
  for (const d of Object.values(derived)) {
    if (typeof d.value === "number" && /proficien/i.test(d.name) && /bonus/i.test(d.name)) {
      bonus = d.value;
    } else if (/modif/i.test(d.name) && d.value && typeof d.value === "object" && !Array.isArray(d.value)) {
      for (const [k, v] of Object.entries(d.value as Record<string, unknown>)) {
        const a = abilityOf(k);
        if (a && typeof v === "number") mods[a] = v;
      }
    }
  }
  return { mods, bonus };
}

/** modifier = ability modifier + bonus (proficient) or 2 x bonus (expertise). */
export function masteryOf(
  ability: string | undefined,
  value: number,
  ctx: MasteryContext,
): Mastery {
  if (!ability || ctx.bonus === undefined || ctx.bonus <= 0) return "none";
  const mod = ctx.mods[ability];
  if (mod === undefined) return "none";
  const diff = value - mod;
  if (diff === ctx.bonus) return "proficient";
  if (diff === 2 * ctx.bonus) return "expert";
  return "none";
}
