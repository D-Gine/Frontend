import {
  Axe,
  BookOpen,
  Brain,
  Cat,
  Clover,
  Compass,
  Crown,
  Droplets,
  Dumbbell,
  Ear,
  Eye,
  Flame,
  Footprints,
  Ghost,
  Hammer,
  Hand,
  Heart,
  HeartPulse,
  Languages,
  Leaf,
  Moon,
  Mountain,
  Music,
  Puzzle,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Star,
  Sun,
  Sword,
  Swords,
  Target,
  VenetianMask,
  Scale,
  Wand,
  Wind,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Option } from "./types";

const IMAGE = /^(https?:|\/|data:)/;

export const ICON_LIBRARY: Record<string, LucideIcon> = {
  axe: Axe,
  eye: Eye,
  hand: Hand,
  leaf: Leaf,
  mask: VenetianMask,
  music: Music,
  shield: Shield,
  sparkles: Sparkles,
  sun: Sun,
  sword: Sword,
  target: Target,
  wand: Wand,
};

export const DEFAULT_ICONS: Record<string, string> = {
  barbarian: "axe",
  bard: "music",
  cleric: "sun",
  druid: "leaf",
  fighter: "sword",
  monk: "hand",
  paladin: "shield",
  ranger: "target",
  rogue: "mask",
  sorcerer: "sparkles",
  warlock: "eye",
  wizard: "wand",
};

// Emblems of the classes and the races (game-icons.net, CC BY 3.0: see
// public/images/icons/CREDITS.md), with the name of their author.
const GLYPHS: Record<string, { author: string; folder: "classes" | "races" }> = {
  barbarian: { author: "Delapouite", folder: "classes" },
  bard: { author: "Delapouite", folder: "classes" },
  cleric: { author: "Lorc", folder: "classes" },
  druid: { author: "Cathelineau", folder: "classes" },
  fighter: { author: "Lorc", folder: "classes" },
  monk: { author: "Lorc", folder: "classes" },
  paladin: { author: "Delapouite", folder: "classes" },
  ranger: { author: "Delapouite", folder: "classes" },
  rogue: { author: "Lorc", folder: "classes" },
  sorcerer: { author: "Lorc", folder: "classes" },
  warlock: { author: "Delapouite", folder: "classes" },
  wizard: { author: "Delapouite", folder: "classes" },
  dragonborn: { author: "Lorc", folder: "races" },
  dwarf: { author: "Delapouite", folder: "races" },
  elf: { author: "Delapouite", folder: "races" },
  gnome: { author: "Cathelineau", folder: "races" },
  "half-elf": { author: "Delapouite", folder: "races" },
  "half-orc": { author: "Delapouite", folder: "races" },
  halfling: { author: "Delapouite", folder: "races" },
  human: { author: "Delapouite", folder: "races" },
  tiefling: { author: "Delapouite", folder: "races" },
};

const GLYPH_PATH = /^\/images\/icons\/(classes|races)\/([a-z-]+)\.svg$/;

const slugOf = (label: string) =>
  label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function glyphFor(label: string): string | undefined {
  const glyph = GLYPHS[slugOf(label)];
  return glyph ? `/images/icons/${glyph.folder}/${slugOf(label)}.svg` : undefined;
}

export function glyphCredit(icon?: string): string | undefined {
  const match = icon ? GLYPH_PATH.exec(icon) : null;
  const glyph = match ? GLYPHS[match[2]] : undefined;
  return glyph ? `Emblem by ${glyph.author}, game-icons.net (CC BY 3.0)` : undefined;
}

export function resolveIcon(option: Option, icons: Record<string, string> = {}) {
  return (
    option.icon ??
    icons[option.label] ??
    icons[option.key] ??
    glyphFor(option.label) ??
    DEFAULT_ICONS[option.label.toLowerCase()]
  );
}

// Illustrations (public/images/dnd) of the classes, the races and the
// backgrounds. Only the ones that exist are listed.
const ART: Record<string, "classes" | "races" | "backgrounds"> = {
  ...Object.fromEntries(
    ["barbarian", "bard", "cleric", "druid", "fighter", "monk", "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard"].map(
      (slug) => [slug, "classes"],
    ),
  ),
  ...Object.fromEntries(
    ["dragonborn", "dwarf", "elf", "gnome", "half-orc", "halfling", "human", "tiefling"].map((slug) => [slug, "races"]),
  ),
  acolyte: "backgrounds",
};

// Races without their own illustration borrow another one for now.
const ART_FALLBACK: Record<string, string> = { "half-elf": "elf" };

export function artFor(label: string): string | undefined {
  const slug = slugOf(label);
  const file = ART_FALLBACK[slug] ?? slug;
  const folder = ART[file];
  return folder ? `/images/dnd/${folder}/${file}.webp` : undefined;
}

// An emblem is a mask filled with the accent color of the sheet.
export function Glyph({ icon, className }: { icon?: string; className?: string }) {
  if (!icon || !GLYPH_PATH.test(icon)) return null;
  return (
    <span
      className={className ?? "ts-glyph"}
      style={{ "--glyph": `url(${icon})` } as React.CSSProperties}
      aria-hidden
    />
  );
}

export function OptionIcon({ icon, label }: { icon?: string; label: string }) {
  const Icon = icon ? ICON_LIBRARY[icon] : undefined;
  return (
    <span className="ts-tile-icon" aria-hidden>
      {icon && GLYPH_PATH.test(icon) ? (
        <Glyph icon={icon} />
      ) : Icon ? (
        <Icon size={34} strokeWidth={1.6} />
      ) : icon && IMAGE.test(icon) ? (
        <img src={icon} alt="" />
      ) : (
        <Fallback label={label} icon={icon} />
      )}
    </span>
  );
}

// Without any illustration: the axis of an alignment, else the initials of the name
// ("Path of the Berserker" → PB), which tell the tiles of a list apart.
const AXIS_ICONS: [RegExp, LucideIcon][] = [
  [/^lawful\b/i, Scale],
  [/^chaotic\b/i, Wind],
  [/^(true )?neutral\b/i, Compass],
];
const SMALL_WORDS = new Set(["of", "the", "a", "an", "and", "de", "du", "des"]);

function Fallback({ label, icon }: { label: string; icon?: string }) {
  const Axis = AXIS_ICONS.find(([re]) => re.test(label.trim()))?.[1];
  if (Axis) return <Axis size={28} strokeWidth={1.6} />;
  if (icon && icon.length > 2) return <>{icon}</>;
  const words = label.split(/[^A-Za-z0-9]+/).filter((w) => w && !SMALL_WORDS.has(w.toLowerCase()));
  const initials = (words.length > 1 ? words.slice(0, 2) : words).map((w) => w.charAt(0)).join("");
  return <>{(initials || label.charAt(0)).toUpperCase()}</>;
}

// A small icon for each trait of the SRD races; a keyword catches the others.
const TRAIT_ICONS: Record<string, LucideIcon> = {
  darkvision: Eye,
  "superior darkvision": Eye,
  "fey ancestry": Sparkles,
  trance: Moon,
  "keen senses": Ear,
  "skill versatility": Puzzle,
  "draconic ancestry": Crown,
  "breath weapon": Flame,
  "damage resistance": ShieldCheck,
  "dwarven resilience": Droplets,
  stonecunning: Mountain,
  "dwarven combat training": Axe,
  "dwarven toughness": Dumbbell,
  "tool proficiency": Hammer,
  brave: Heart,
  "halfling nimbleness": Footprints,
  lucky: Clover,
  "naturally stealthy": Cat,
  "gnome cunning": Brain,
  "hellish resistance": ShieldCheck,
  "infernal legacy": Ghost,
  "savage attacks": Swords,
  "relentless endurance": HeartPulse,
  menacing: Skull,
  "artificer's lore": BookOpen,
  tinker: Wrench,
  "elf weapon training": Sword,
  "high elf cantrip": Wand,
  "extra language": Languages,
};

export function traitIcon(name: string): LucideIcon {
  const key = name.trim().toLowerCase();
  if (TRAIT_ICONS[key]) return TRAIT_ICONS[key];
  if (/language/.test(key)) return Languages;
  if (/resist/.test(key)) return ShieldCheck;
  if (/train|weapon/.test(key)) return Sword;
  if (/cantrip|magic|spell/.test(key)) return Wand;
  return Star;
}
