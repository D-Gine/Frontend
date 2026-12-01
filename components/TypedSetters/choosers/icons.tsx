import {
  Axe,
  Eye,
  Hand,
  Leaf,
  Music,
  Shield,
  Sparkles,
  Sun,
  Sword,
  Target,
  VenetianMask,
  Wand,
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

export function resolveIcon(option: Option, icons: Record<string, string> = {}) {
  return (
    option.icon ??
    icons[option.label] ??
    icons[option.key] ??
    DEFAULT_ICONS[option.label.toLowerCase()]
  );
}

export function OptionIcon({ icon, label }: { icon?: string; label: string }) {
  const Icon = icon ? ICON_LIBRARY[icon] : undefined;
  return (
    <span className="ts-tile-icon" aria-hidden>
      {Icon ? (
        <Icon size={34} strokeWidth={1.6} />
      ) : icon && IMAGE.test(icon) ? (
        <img src={icon} alt="" />
      ) : (
        icon || label.charAt(0).toUpperCase()
      )}
    </span>
  );
}