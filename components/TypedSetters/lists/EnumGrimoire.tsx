"use client";

import { useEffect } from "react";
import Grimoire from "../choosers/Grimoire";
import { resolveIcon } from "../choosers/icons";
import { sameValue, toOption } from "../choosers/types";
import { useEnumOptions } from "../enum_options";
import { useRulesetId } from "../ruleset_id";

const isSet = (v: unknown) => v !== undefined && v !== null && v !== "";

type ItemInterface = {
  base?: string;
  restrictions?: Record<string, unknown>;
  options?: unknown[];
};

// A list of `count` enum values chosen in a grimoire instead of `count`
// drop-downs. The value of the list stays what the drop-downs wrote: an array of
// `count` values, the missing ones undefined.
export default function EnumGrimoire({
  itemInterface,
  items,
  count,
  title,
  only,
  exclude,
  onChange,
}: {
  itemInterface: ItemInterface;
  items: unknown[];
  count: number;
  title: string;
  only?: string[];
  exclude: string[];
  onChange: (next: unknown[]) => void;
}) {
  const rulesetId = useRulesetId();
  const restrictions = itemInterface.restrictions ?? {};
  const tags: string[] = Array.isArray(restrictions.tags) ? (restrictions.tags as string[]) : [];
  const byTags = tags.length > 0;
  const { options, loading, error } = useEnumOptions(byTags ? rulesetId : undefined, tags);

  const list: unknown[] = byTags ? options : Array.isArray(itemInterface.options) ? itemInterface.options : [];
  const all = list.map((raw) => {
    const option = toOption(raw);
    return { ...option, icon: resolveIcon(option, restrictions.icons as never) };
  });

  const picks = items.filter(isSet);
  const pad = (values: unknown[]) =>
    Array.from({ length: count }, (_, i) => values[i]);

  // values that are no option any more (another class, another list)
  const ready = !loading && !error && all.length > 0;
  const stale = ready && picks.some((v) => !all.some((o) => sameValue(o, v)));
  useEffect(() => {
    if (stale) onChange(pad(picks.filter((v) => all.some((o) => sameValue(o, v)))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stale]);

  const choices = all.filter((o) => {
    if (picks.some((v) => sameValue(o, v))) return true;
    if (only && !only.includes(o.key)) return false;
    return !exclude.includes(o.key);
  });

  if (loading && all.length === 0) return <p className="ts-note">loading…</p>;
  if (error) {
    return (
      <p className="ts-note ts-note--error" role="alert">
        {error}
      </p>
    );
  }
  if (!rulesetId && byTags) {
    return (
      <p className="ts-note ts-note--error" role="alert">
        Ruleset not found in the URL: the options cannot be loaded.
      </p>
    );
  }
  if (choices.length === 0) return <p className="ts-note">No option available</p>;

  return (
    <Grimoire
      options={choices}
      selected={picks}
      count={count}
      title={title}
      onChange={(values) => onChange(pad(values))}
    />
  );
}
