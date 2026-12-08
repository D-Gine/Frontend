"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";

export function useTypeValidation(
  typeId: string | undefined,
  value: unknown,
  components: Record<string, unknown> = {},
  skip: boolean = false,
): string | null {
  const params = useParams<{ id?: string; ruleset_id?: string }>();
  const rulesetId = params?.ruleset_id ?? params?.id;
  const [error, setError] = useState<string | null>(null);
  const hasInteracted = useRef(false);

  useEffect(() => {
    if (skip) return;
    if (value !== undefined) {
      hasInteracted.current = true;
    }
    if (!hasInteracted.current || !rulesetId || !typeId) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/${rulesetId}/type/${typeId}/validate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ value: value ?? null, components }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (
          data &&
          typeof data === "object" &&
          typeof data[typeId] === "string"
        ) {
          setError(data[typeId]);
        } else if (!res.ok && data && typeof data.error === "string") {
          setError(data.error);
        } else {
          setError(null);
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          console.error("Validation error:", e);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [rulesetId, typeId, value, components, skip]);

  return skip ? null : error;
}
