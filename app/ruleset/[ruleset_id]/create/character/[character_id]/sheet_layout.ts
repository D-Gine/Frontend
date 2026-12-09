import type { Block, Grafloria } from "./dashboard";

/**
 * A tighter arrangement of the default sheet: the blocks that go together share one
 * panel (a group), the others move up to fill the room. Used only when every block of
 * the ruleset is one of the known ones; any other sheet keeps the layout of its config.
 */
export const GROUPS: { id: string; name: string; members: string[] }[] = [
  // one tall block on the left: the picture of the class, who the hero is, and what it is like
  {
    id: "hero",
    name: "Hero",
    members: [
      "class",
      "race",
      "level",
      "player",
      "background",
      "alignment",
      "xp",
      "abilities",
      "traits",
      "ideals",
      "bonds",
      "flaws",
    ],
  },
  { id: "vitals", name: "Hit points", members: ["hp", "temp_hp", "hit_dice", "death_saves"] },
];

type Cell = { x: number; y: number; w: number; h: number };

// The sheet cut to the height of the window (no scrolling): rows are thin, the grid of
// 24 columns is shared 6 / 7 / 11, and the rows add up to 40.
const FIT_LAYOUT: Record<string, Cell> = {
  hero: { x: 0, y: 0, w: 6, h: 40 },
  inspiration: { x: 6, y: 0, w: 3, h: 4 },
  proficiency: { x: 9, y: 0, w: 4, h: 4 },
  saves: { x: 6, y: 4, w: 7, h: 7 },
  skills: { x: 6, y: 11, w: 7, h: 16 },
  passive: { x: 6, y: 27, w: 7, h: 3 },
  proficiencies: { x: 6, y: 30, w: 7, h: 10 },
  armor: { x: 13, y: 0, w: 4, h: 4 },
  initiative: { x: 17, y: 0, w: 4, h: 4 },
  speed: { x: 21, y: 0, w: 3, h: 4 },
  vitals: { x: 13, y: 4, w: 11, h: 8 },
  attacks: { x: 13, y: 12, w: 11, h: 13 },
  equipment: { x: 13, y: 25, w: 5, h: 15 },
  features: { x: 18, y: 25, w: 6, h: 15 },
};

// The same sheet with taller rows and wider gaps, for the windows too small for the one
// above: the page scrolls.
const LOOSE_LAYOUT: Record<string, Cell> = {
  hero: { x: 0, y: 0, w: 6, h: 31 },
  inspiration: { x: 6, y: 0, w: 6, h: 2 },
  proficiency: { x: 6, y: 2, w: 6, h: 2 },
  saves: { x: 6, y: 4, w: 6, h: 7 },
  skills: { x: 6, y: 11, w: 6, h: 9 },
  passive: { x: 6, y: 20, w: 6, h: 2 },
  proficiencies: { x: 6, y: 22, w: 6, h: 9 },
  armor: { x: 12, y: 0, w: 4, h: 3 },
  initiative: { x: 16, y: 0, w: 4, h: 3 },
  speed: { x: 20, y: 0, w: 4, h: 3 },
  vitals: { x: 12, y: 3, w: 12, h: 6 },
  attacks: { x: 12, y: 9, w: 12, h: 8 },
  equipment: { x: 12, y: 17, w: 6, h: 14 },
  features: { x: 18, y: 17, w: 6, h: 14 },
};

export type SheetBlock = Block & { members?: Block[] };

export function compactSheet(
  grafloria: Grafloria,
  blocks: Block[],
  fit = true,
): { grafloria: Grafloria; blocks: SheetBlock[] } | null {
  const grouped = new Set(GROUPS.flatMap((g) => g.members));
  const ids = new Set(blocks.map((b) => b.id));
  // every group needs all its members, and every block must have a place
  if (!GROUPS.every((g) => g.members.every((m) => ids.has(m)))) return null;
  const layout = fit ? FIT_LAYOUT : LOOSE_LAYOUT;
  if (!blocks.every((b) => grouped.has(b.id) || layout[b.id])) return null;

  const byId = new Map(blocks.map((b) => [b.id, b]));
  const out: SheetBlock[] = [];
  const placed = new Set<string>();
  for (const b of blocks) {
    if (!grouped.has(b.id)) {
      out.push(b);
      continue;
    }
    const group = GROUPS.find((g) => g.members.includes(b.id))!;
    if (placed.has(group.id)) continue;
    placed.add(group.id);
    out.push({
      id: group.id,
      logo: "",
      name: group.name,
      description: "",
      components: [],
      members: group.members.map((m) => byId.get(m)!),
    });
  }

  return {
    grafloria: {
      ...grafloria,
      // fit: tight rows, cut to the height of the window
      options: fit ? { ...grafloria.options, gap: 8, fit: true } : grafloria.options,
      items: Object.fromEntries(
        Object.entries(layout).map(([id, c]) => [id, { x: c.x, y: c.y, w: c.w, h: c.h }]),
      ),
    },
    blocks: out,
  };
}
