import type { Block, SheetSection } from "./dashboard";

/**
 * The zones of the sheet when the ruleset does not define its own (`sections` in the
 * config of the sheet). `w` is the number of columns taken out of 24, `rows` the number
 * of grid rows. They only apply to a sheet that uses these blocks: a ruleset with other
 * blocks keeps its own layout.
 */
export const DEFAULT_SECTIONS: SheetSection[] = [
  {
    id: "identity",
    name: "Identity",
    blocks: [
      { id: "level", w: 4 },
      { id: "class", w: 6 },
      { id: "background", w: 7 },
      { id: "player", w: 7 },
      { id: "race", w: 8 },
      { id: "alignment", w: 8 },
      { id: "xp", w: 8 },
    ],
  },
  {
    id: "abilities",
    name: "Abilities & skills",
    blocks: [
      { id: "abilities", w: 6, rows: 3 },
      { id: "inspiration", w: 6 },
      { id: "proficiency", w: 6 },
      { id: "passive", w: 6 },
      { id: "saves", w: 9 },
      { id: "skills", w: 9, rows: 2 },
      { id: "proficiencies", w: 9 },
    ],
  },
  {
    id: "combat",
    name: "Combat",
    blocks: [
      { id: "armor", w: 4 },
      { id: "initiative", w: 4 },
      { id: "speed", w: 4 },
      { id: "hp", w: 6 },
      { id: "temp_hp", w: 6 },
      { id: "hit_dice", w: 8 },
      { id: "death_saves", w: 8 },
      { id: "attacks", w: 8 },
    ],
  },
  {
    id: "personality",
    name: "Personality",
    blocks: [
      { id: "traits", w: 6 },
      { id: "ideals", w: 6 },
      { id: "bonds", w: 6 },
      { id: "flaws", w: 6 },
    ],
  },
  {
    id: "gear",
    name: "Features & equipment",
    blocks: [
      { id: "features", w: 12 },
      { id: "equipment", w: 12 },
    ],
  },
];

/** The sections of the ruleset, else the default ones when they fit its blocks. */
export function sheetSections(sections: SheetSection[] | undefined, blocks: Block[]): SheetSection[] | undefined {
  if (sections && sections.length > 0) return sections;
  if (blocks.length === 0) return undefined;
  const known = new Set(DEFAULT_SECTIONS.flatMap((s) => s.blocks.map((b) => b.id)));
  const matching = blocks.filter((b) => known.has(b.id)).length;
  return matching >= blocks.length * 0.8 ? DEFAULT_SECTIONS : undefined;
}
