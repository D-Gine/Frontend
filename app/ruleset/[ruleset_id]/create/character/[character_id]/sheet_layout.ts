import type { Block, Grafloria } from "./dashboard";

/**
 * A tighter arrangement of the default sheet: the blocks that go together share one
 * panel (a group), the others move up to fill the room. Used only when every block of
 * the ruleset is one of the known ones; any other sheet keeps the layout of its config.
 */
export const GROUPS: { id: string; name: string; members: string[] }[] = [
  {
    id: "identity",
    name: "Identity",
    members: ["level", "class", "background", "player", "race", "alignment", "xp"],
  },
  { id: "vitals", name: "Hit points", members: ["hp", "temp_hp", "hit_dice", "death_saves"] },
  { id: "personality", name: "Personality", members: ["traits", "ideals", "bonds", "flaws"] },
];

type Cell = { x: number; y: number; w: number; h: number };

const COMPACT_LAYOUT: Record<string, Cell> = {
  identity: { x: 0, y: 0, w: 24, h: 4 },
  abilities: { x: 0, y: 4, w: 4, h: 17 },
  inspiration: { x: 4, y: 4, w: 6, h: 2 },
  proficiency: { x: 4, y: 6, w: 6, h: 2 },
  saves: { x: 4, y: 8, w: 6, h: 6 },
  skills: { x: 4, y: 14, w: 6, h: 10 },
  armor: { x: 10, y: 4, w: 3, h: 3 },
  initiative: { x: 13, y: 4, w: 3, h: 3 },
  speed: { x: 16, y: 4, w: 3, h: 3 },
  vitals: { x: 10, y: 7, w: 9, h: 6 },
  attacks: { x: 10, y: 13, w: 9, h: 8 },
  equipment: { x: 10, y: 21, w: 9, h: 7 },
  personality: { x: 19, y: 4, w: 5, h: 8 },
  features: { x: 19, y: 12, w: 5, h: 14 },
  passive: { x: 0, y: 24, w: 10, h: 2 },
  proficiencies: { x: 0, y: 26, w: 10, h: 4 },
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
