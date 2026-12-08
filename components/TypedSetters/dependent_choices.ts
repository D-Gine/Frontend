// Choices that depend on what the player already picked in another step.
//
// The rules live in the restrictions of the type (so in the database), e.g.
// for the skills of the class:
//
//   {
//     "type": "<skill choice>",
//     "depends_on": {
//       "template": "<class step>",        // component to read
//       "path": "classes.0.class",         // where to read the key in it
//                                          // ("classes.class=<id>.level" picks the
//                                          //  array element whose class is <id>)
//       "table": { "<class id>": { "count": 2, "from": ["<skill id>", ...] } }
//     },
//     "unique": true,                      // the same option cannot be taken twice
//     "exclude_from": [{ "template": "<other step>", "path": "skills" }]
//     // or, with a "table": the value read is a key (race -> its fixed languages)
//   }
//
// - count: exact number of values to give (the list gets that many fields)
// - max  : most values a free-size list accepts (no more "+ Ajouter" after it)
// - from : the only options that can be picked
// - unique / exclude_from: options already taken (in the other fields of the
//   list, or in other steps) are not offered.

type Components = Record<string, unknown> | undefined;

interface Source {
  template: string;
  path?: string;
  // optional: the value read is a key, the taken values are table[key]
  // (e.g. race -> languages every member of the race already speaks)
  table?: Record<string, string[]>;
}

interface Entry {
  count?: number;
  max?: number;
  from?: string[];
}

export interface DependsOn {
  template: string;
  path?: string;
  table: Record<string, Entry>;
}

export interface Resolved {
  // a rule exists but the step it depends on is not filled yet
  waiting: boolean;
  count?: number;
  max?: number;
  from?: string[];
}

export function getPath(value: unknown, path?: string): unknown {
  if (!path) return value;
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc === null || acc === undefined) return undefined;
    const eq = key.indexOf("=");
    if (eq > 0 && Array.isArray(acc)) {
      const [k, v] = [key.slice(0, eq), key.slice(eq + 1)];
      return acc.find((el) => el && String((el as Record<string, unknown>)[k]) === v);
    }
    return (acc as Record<string, unknown>)[key];
  }, value);
}

const asValues = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.flatMap(asValues);
  if (typeof v === "string" && v !== "") return [v];
  return [];
};

export function resolveDependency(
  restrictions: Record<string, any>,
  components: Components,
): Resolved | undefined {
  const rule = restrictions.depends_on as DependsOn | undefined;
  if (!rule || !rule.table) return undefined;
  const key = getPath(components?.[rule.template], rule.path);
  if (typeof key !== "string" && typeof key !== "number") return { waiting: true };
  const entry = rule.table[String(key)];
  if (!entry) return { waiting: false };
  return { waiting: false, count: entry.count, max: entry.max, from: entry.from };
}

// Values taken in other steps (`exclude_from`).
export function takenElsewhere(
  restrictions: Record<string, any>,
  components: Components,
): string[] {
  const sources = restrictions.exclude_from as Source[] | undefined;
  if (!Array.isArray(sources)) return [];
  return sources.flatMap((s) => {
    const read = getPath(components?.[s.template], s.path);
    if (!s.table) return asValues(read);
    return typeof read === "string" ? (s.table[read] ?? []) : [];
  });
}

export { asValues };
