"use client";

import { useEffect, useState } from "react";

export interface EnumOption {
  id: string;
  name: string;
  description?: string;
}

type EnumMap = Record<string, { name: string; description?: string }>;

// Cache of the enums already requested. Key = ruleset + sorted tags (e.g.
// ["object", "drinkable"] and ["object"] give two different lists). The
// promise is stored so that two setters asking for the same list at the same
// time only trigger a single request.
const cache = new Map<string, Promise<EnumOption[]>>();

export function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags)].sort();
}

export function getEnumOptions(
  rulesetId: string,
  tags: string[],
): Promise<EnumOption[]> {
  const uniq = normalizeTags(tags);
  if (uniq.length === 0) return Promise.resolve([]);

  const key = `${rulesetId}:${uniq.join(",")}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const p = fetch(`/api/${rulesetId}/enums/get_by_restrictions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tags: uniq }),
  })
    .then(async (r) => {
      if (!r.ok) throw new Error(`enums: HTTP ${r.status}`);
      const map: EnumMap = (await r.json()) ?? {};
      return Object.entries(map)
        .map(([id, v]) => ({ id, name: v.name, description: v.description }))
        .sort((a, b) => a.name.localeCompare(b.name));
    })
    .catch((e) => {
      cache.delete(key);
      throw e;
    });

  cache.set(key, p);
  return p;
}

export function clearEnumCache() {
  cache.clear();
}

export function useEnumOptions(rulesetId: string | undefined, tags: string[]) {
  const key = normalizeTags(tags).join(",");
  const [options, setOptions] = useState<EnumOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!rulesetId || !key) {
      setOptions([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getEnumOptions(rulesetId, key.split(","))
      .then((o) => !cancelled && setOptions(o))
      .catch((e) => !cancelled && setError(String(e?.message ?? e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [rulesetId, key]);

  return { options, loading, error };
}
