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

const COMPACT_LAYOUT: Record<string, Cell> = {
  hero: { x: 0, y: 0, w: 6, h: 30 },
  inspiration: { x: 6, y: 0, w: 6, h: 2 },
  proficiency: { x: 6, y: 2, w: 6, h: 2 },
  saves: { x: 6, y: 4, w: 6, h: 7 },
  skills: { x: 6, y: 11, w: 6, h: 12 },
  passive: { x: 6, y: 23, w: 6, h: 2 },
  proficiencies: { x: 6, y: 25, w: 6, h: 5 },
  armor: { x: 12, y: 0, w: 4, h: 3 },
  initiative: { x: 16, y: 0, w: 4, h: 3 },
  speed: { x: 20, y: 0, w: 4, h: 3 },
  vitals: { x: 12, y: 3, w: 12, h: 6 },
  attacks: { x: 12, y: 9, w: 12, h: 8 },
  equipment: { x: 12, y: 17, w: 6, h: 13 },
  features: { x: 18, y: 17, w: 6, h: 13 },
};

export type SheetBlock = Block & { members?: Block[] };

export function compactSheet(
  grafloria: Grafloria,
  blocks: Block[],
): { grafloria: Grafloria; blocks: SheetBlock[] } | null {
  const grouped = new Set(GROUPS.flatMap((g) => g.members));
  const ids = new Set(blocks.map((b) => b.id));
  // every group needs all its members, and every block must have a place
  if (!GROUPS.every((g) => g.members.every((m) => ids.has(m)))) return null;
  if (!blocks.every((b) => grouped.has(b.id) || COMPACT_LAYOUT[b.id])) return null;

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
      items: Object.fromEntries(
        Object.entries(COMPACT_LAYOUT).map(([id, c]) => [id, { x: c.x, y: c.y, w: c.w, h: c.h }]),
      ),
    },
    blocks: out,
  };
}
