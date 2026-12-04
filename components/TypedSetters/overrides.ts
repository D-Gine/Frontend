import { type } from "./typed_setter.type";

type Settings = Record<string, unknown>;

function findByName(deep: Record<string, Settings> | undefined, name?: string) {
  if (!deep || !name) return undefined;
  const target = name.toLowerCase();
  const match = Object.keys(deep).find((k) => k.toLowerCase() === target);
  return match ? deep[match] : undefined;
}

// The restrictions of a parent type can carry display settings for its
// children (`deep`, `fields`, `item`): they are merged into the child.
export function withOverrides(child: type, parent: Settings, key?: string): type {
  const deep = parent.deep as Record<string, Settings> | undefined;
  const fields = parent.fields as Record<string, Settings> | undefined;
  const specific = key ? fields?.[key] : (parent.item as Settings | undefined);
  const byName = findByName(deep, key) ?? findByName(deep, child.name);

  if (!deep && !specific) return child;
  return {
    ...child,
    restrictions: { ...child.restrictions, ...(deep && { deep }), ...byName, ...specific },
  };
}
