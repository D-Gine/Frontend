export type Option = {
  key: string;
  value: unknown;
  label: string;
  icon?: string;
  description?: string;
  raw: unknown;
};

export type ChooserProps = {
  options: Option[];
  value: unknown;
  onChange: (value: unknown) => void;
  label: string;
};

export function toOption(raw: unknown): Option {
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    const value = r.id ?? r.value ?? r.name ?? raw;
    const icon = r.icon ?? r.logo;
    return {
      key: String(value),
      value,
      label: String(r.name ?? r.label ?? value),
      icon: typeof icon === "string" ? icon : undefined,
      description: typeof r.description === "string" ? r.description : undefined,
      raw,
    };
  }
  return { key: String(raw), value: raw, label: String(raw), raw };
}

export function sameValue(option: Option, value: unknown) {
  if (value === undefined || value === null || value === "") return false;
  return toOption(value).key === option.key;
}
// Spells are stored as "3 · Fireball" so that they sort by level: the level is
// shown on its own, the title keeps only the name.
export function cleanLabel(label: string) {
  return label.replace(/^\d+ · /, "");
}
