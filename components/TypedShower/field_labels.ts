// The six abilities are stored under their short keys (str, dex...). They are
// shown with their full name and in the order of the sheet; the other fields
// of a dictionary are left as they are.
const ABILITY_ORDER = ["str", "dex", "con", "int", "wis", "cha"];

const ABILITY_LABELS: Record<string, string> = {
  str: "Strength",
  dex: "Dexterity",
  con: "Constitution",
  int: "Intelligence",
  wis: "Wisdom",
  cha: "Charisma",
};

export function fieldLabel(field: string): string {
  return ABILITY_LABELS[field.toLowerCase()] ?? field;
}

// Only a dictionary made of the six abilities is reordered.
export function sortFields<T extends { field: string }>(fields: T[]): T[] {
  const rank = (f: string) => ABILITY_ORDER.indexOf(f.toLowerCase());
  if (fields.length === 0 || fields.some((x) => rank(x.field) < 0)) return fields;
  return [...fields].sort((a, b) => rank(a.field) - rank(b.field));
}
