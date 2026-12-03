// Fixed starting equipment: what the class (first class) and the background give
// without any choice. The equipment step starts with these items already in the
// list, the player only adds the choices (weapon, pack, holy symbol...).
//
// Generated from the SRD data of Database/scripts/fetch_SRD5 (classes.json,
// backgrounds.json): class / background / equipment ids are the enum ids of the
// loaders. Regenerate it if the starting equipment of the ruleset changes.
import { getNodeValue, node, nodeList } from "./node_type";

// template ids of the steps in Database/scripts/1_fill_test
const CLASS_TEMPLATE = "c1d8156c-ad1a-4df0-94e8-11dba7aae8f8";
const BACKGROUND_TEMPLATE = "028229bb-6d3d-5f10-9f35-24f08951376f";
export const EQUIPMENT_TEMPLATE = "f2641311-dd7d-550d-b46f-c2cc70d76a8c";

type Fixed = Record<string, [string, number][]>;

// class enum id -> [equipment enum id, count]
const CLASS_FIXED: Fixed = {
  "d10cb1b0-cce8-50d1-b87b-4fe07cb0a9d0": [["4b07dc7a-5f82-5089-8d61-5e010746841e", 1], ["59a0d4bb-e1d2-5489-878d-8f7ce7ff284a", 4]],
  "1c2cef43-d65a-5928-abe2-e55a42f9c338": [["bc7be4ad-1a0d-5c9c-be79-7f48de530226", 1], ["cbef7ac9-e3a1-5009-86b2-a4e83f366c62", 1]],
  "f403c852-de2f-5c7a-a64a-395f2a2fd205": [["3998cb3d-efe5-576b-8fdd-7698059e2e15", 1]],
  "784109dc-7d59-539e-ad3e-f17df258e20b": [["bc7be4ad-1a0d-5c9c-be79-7f48de530226", 1], ["4b07dc7a-5f82-5089-8d61-5e010746841e", 1]],
  "9b016cc7-a2f1-5c75-8d4f-8442b64c57e8": [],
  "b30ca59b-6fb3-544a-8c61-7eb4d8d4c8e0": [["747efb46-ce2c-5102-b3cd-1928871a9989", 10]],
  "0a36d7f7-f6ce-58e1-adfc-3defbcc140ca": [["8b62519a-e924-5fbf-899c-5f5ba8a2d1ad", 1]],
  "45f6b04b-bdc2-59d6-ad09-befc91734d86": [["63ffb131-1094-5564-95d8-acaa120f27fc", 1], ["757fcb8e-d830-591a-b5de-02ad069b3bf5", 20]],
  "61f4514b-b2f9-573c-9e42-a39f5cf41dc2": [["bc7be4ad-1a0d-5c9c-be79-7f48de530226", 1], ["cbef7ac9-e3a1-5009-86b2-a4e83f366c62", 2], ["5ee8536a-a4fd-5dcc-a214-42e5aa7928d9", 1]],
  "ca5ada7e-8799-5edf-8389-31238fc95724": [["cbef7ac9-e3a1-5009-86b2-a4e83f366c62", 2]],
  "5cf1b3b8-e559-569c-8b0a-37123cea5c43": [["cbef7ac9-e3a1-5009-86b2-a4e83f366c62", 2], ["bc7be4ad-1a0d-5c9c-be79-7f48de530226", 1]],
  "6d25954b-3fb8-5b2c-9d82-fcea41264407": [["9fa41a1d-3411-5ed0-bd41-da9951f01e81", 1]],
};

// background enum id -> [equipment enum id, count]
const BACKGROUND_FIXED: Fixed = {
  "049cce02-6b53-52fd-98a1-321a425fe15f": [["27309739-c3e2-5350-92f7-a1b5e9b5c924", 1], ["a8a691cc-2754-5c9f-a70e-78f319fd86eb", 1]],
};

// Items to put in the equipment step, from the class and the background already
// chosen on the path. Null when neither is known.
export function fixedEquipment(
  nodes: nodeList,
  path: string[],
): { item: string; count: number }[] | null {
  const counts = new Map<string, number>();
  const add = (list?: [string, number][]) => {
    for (const [item, count] of list ?? []) {
      counts.set(item, (counts.get(item) ?? 0) + count);
    }
  };

  for (const nid of path) {
    const n: node | undefined = nodes[nid];
    if (!n) continue;
    const value = getNodeValue(n);
    if (n.comp_id === CLASS_TEMPLATE) {
      const first = (value as { classes?: { class?: string }[] } | undefined)?.classes?.[0];
      add(first?.class ? CLASS_FIXED[first.class] : undefined);
    } else if (n.comp_id === BACKGROUND_TEMPLATE && typeof value === "string") {
      add(BACKGROUND_FIXED[value]);
    }
  }
  if (counts.size === 0) return null;
  return [...counts].map(([item, count]) => ({ item, count }));
}
