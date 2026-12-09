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

// What each ability is for: shown under its name when the abilities are set.
const ABILITY_HINTS: Record<string, string> = {
  str: "Physical power. Melee attacks and damage, Athletics, how much you can carry.",
  dex: "Agility and reflexes. Armor Class, initiative, ranged attacks, Acrobatics and Stealth.",
  con: "Health and stamina. Hit points and the concentration needed to hold a spell.",
  int: "Reasoning and memory. Wizard spellcasting, Arcana, History and Investigation.",
  wis: "Awareness and insight. Cleric and druid spellcasting, Perception, Insight and Survival.",
  cha: "Force of personality. Bard, sorcerer and warlock spellcasting, Persuasion and Deception.",
};

export function abilityHint(field: string): string {
  return ABILITY_HINTS[field.toLowerCase()] ?? "";
}

export function abilityShort(field: string): string {
  return field.toUpperCase();
}

// true when the dictionary is made of the six abilities
export function isAbilityDict(fields: string[]): boolean {
  return fields.length === ABILITY_ORDER.length && fields.every((f) => ABILITY_ORDER.includes(f.toLowerCase()));
}

// the modifier an ability score gives
export function abilityModifier(score: unknown): string {
  if (typeof score !== "number" || Number.isNaN(score)) return "—";
  const mod = Math.floor((score - 10) / 2);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}
