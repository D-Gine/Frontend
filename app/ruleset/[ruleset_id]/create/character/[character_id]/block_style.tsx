import {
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
  ScrollText,
  Scale,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Star,
  Swords,
  TrendingUp,
  User,
  Users,
  Wand,
  Wind,
  Zap,
  CloudLightning,
  Dumbbell,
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
  armor: "shield",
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
