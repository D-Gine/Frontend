"use client";

import { useParams } from "next/navigation";

export function useRulesetId(): string | undefined {
  const params = useParams<{ ruleset_id?: string; id?: string }>();
  return params?.ruleset_id ?? params?.id;
}