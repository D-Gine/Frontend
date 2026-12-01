"use client";

import { useEffect, useState } from "react";

// Shape returned by GET /api/:ruleset_id/type/:id.
// Note: `id` is the id of the root base type (same as the `type` of a node),
// so the cache is keyed by the id that was requested, not by this field.
export interface ApiType {
  id: string;
  name: string;
  base: string;
  // eslint-disable-next-line
  restrictions: { [key: string]: any };
}

// Types are immutable for a given ruleset, so they are cached for the whole
// session. The promise is stored so concurrent requests share a single call.
const cache = new Map<string, Promise<ApiType>>();

export function getType(rulesetId: string, typeId: string): Promise<ApiType> {
  const key = `${rulesetId}:${typeId}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const p = fetch(`/api/${rulesetId}/type/${typeId}`)
    .then(async (r) => {
      if (!r.ok) throw new Error(`type ${typeId}: HTTP ${r.status}`);
      return (await r.json()) as ApiType;
    })
    .catch((e) => {
      cache.delete(key); // do not keep a failure in the cache
      throw e;
    });

  cache.set(key, p);
  return p;
}

export function clearTypeCache() {
  cache.clear();
}

// Fetches several types at once, e.g. the fields of a dictionary interface:
// { class: "<type id>", level: "<type id>" } -> { class: ApiType, level: ApiType }
export function useTypes(
  rulesetId: string | undefined,
  typeIds: Record<string, string>,
) {
  const key = JSON.stringify(typeIds);
  const [types, setTypes] = useState<Record<string, ApiType>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ids: Record<string, string> = JSON.parse(key);
    const entries = Object.entries(ids);
    if (!rulesetId || entries.length === 0) {
      setTypes({});
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all(
      entries.map(async ([field, typeId]) => [field, await getType(rulesetId, typeId)] as const),
    )
      .then((res) => !cancelled && setTypes(Object.fromEntries(res)))
      .catch((e) => !cancelled && setError(String(e?.message ?? e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [rulesetId, key]);

  return { types, loading, error };
}
