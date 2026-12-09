// The six abilities are stored under their short keys (str, dex...). They are
// shown with their full name and in the order of the sheet; the other fields
// of a dictionary are only made readable (snake_case, capital).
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
  const ability = ABILITY_LABELS[field.toLowerCase()];
  if (ability) return ability;
  // "animal_handling" -> "Animal handling"
  const text = field.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Only a dictionary made of the six abilities is reordered.
export function sortFields<T extends { field: string }>(fields: T[]): T[] {
  const rank = (f: string) => ABILITY_ORDER.indexOf(f.toLowerCase());
  if (fields.length === 0 || fields.some((x) => rank(x.field) < 0)) return fields;
  return [...fields].sort((a, b) => rank(a.field) - rank(b.field));
}
