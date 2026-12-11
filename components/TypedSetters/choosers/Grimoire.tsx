"use client";

import { useContext, useMemo, useState } from "react";
import { Check, Plus, Search, X } from "lucide-react";
import "../setters.css";
import { ReadOnlyContext } from "../read_only";
import OptionDetail from "./OptionDetail";
import { parseDescription } from "./description";
import { cleanLabel, sameValue, type Option } from "./types";

// A pick-several chooser for long lists (spells, languages, skills...): a
// searchable grid of cards with filters, the full text of the focused card on
// the side, and the picks pinned on top.
//
// The filters come from the "Key: value" facts of the descriptions (Level,
// School...): a fact that takes between 2 and 14 values becomes a row of chips.

const FILTER_LABELS = ["Level", "School", "Ability", "Type", "Category"];

type Props = {
  options: Option[];
  selected: unknown[];
  count: number;
  title: string;
  onChange: (next: unknown[]) => void;
};

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function factsOf(option: Option): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of parseDescription(option.description).facts) out[f.label] = f.value;
  return out;
}

// "Cantrip" first, then 1, 2, 3... then the words in alphabetical order
function chipOrder(a: string, b: string) {
  const rank = (v: string) => (v === "Cantrip" ? -1 : /^\d+$/.test(v) ? Number(v) : 100);
  return rank(a) - rank(b) || a.localeCompare(b);
}

export default function Grimoire({ options, selected, count, title, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [focusKey, setFocusKey] = useState<string | undefined>();

  const facts = useMemo(() => new Map(options.map((o) => [o.key, factsOf(o)])), [options]);

  const groups = useMemo(() => {
    const found: { label: string; values: string[] }[] = [];
    for (const label of FILTER_LABELS) {
      const counts = new Map<string, number>();
      let covered = 0;
      for (const o of options) {
        const v = facts.get(o.key)?.[label];
        if (v) {
          covered++;
          counts.set(v, (counts.get(v) ?? 0) + 1);
        }
      }
      if (covered >= options.length * 0.6 && counts.size >= 2 && counts.size <= 14) {
        found.push({ label, values: [...counts.keys()].sort(chipOrder) });
      }
    }
    return found.slice(0, 2);
  }, [options, facts]);

  const readOnly = useContext(ReadOnlyContext);
  const picked = selected
    .map((v) => options.find((o) => sameValue(o, v)))
    .filter((o): o is Option => !!o);
  const isPicked = (o: Option) => picked.some((p) => p.key === o.key);
  const full = picked.length >= count;

  const toggle = (o: Option) => {
    if (isPicked(o)) onChange(picked.filter((p) => p.key !== o.key).map((p) => p.value));
    else if (count === 1) onChange([o.value]);
    else if (!full) onChange([...picked.map((p) => p.value), o.value]);
  };

  // reading a character: only what was chosen is listed
  const listed = readOnly ? [...new Map(picked.map((o) => [o.key, o])).values()] : options;
  const shown = listed.filter((o) => {
    if (query) {
      const text = norm(`${cleanLabel(o.label)} ${parseDescription(o.description).summary}`);
      if (!text.includes(norm(query))) return false;
    }
    return groups.every((g) => !filters[g.label] || facts.get(o.key)?.[g.label] === filters[g.label]);
  });

  const focused = options.find((o) => o.key === focusKey) ?? (count === 1 ? picked[0] : undefined);
  const searchable = listed.length > (count === 1 ? 12 : 8);
  // nothing to read about the cards (e.g. a list of items): a card just toggles
  const hasText = options.some((o) => o.description);

  const footer = focused && !readOnly && (
    <button
      type="button"
      className="ts-slide-choose gr-choose"
      aria-pressed={isPicked(focused)}
      disabled={!isPicked(focused) && full && count > 1}
      onClick={() => toggle(focused)}
    >
      {isPicked(focused) ? (
        <>
          <Check size={16} strokeWidth={3} aria-hidden /> Chosen · remove
        </>
      ) : full && count > 1 ? (
        "All picks used"
      ) : (
        "Choose"
      )}
    </button>
  );

  return (
    <div className="gr">
      {!readOnly && (
      <div className="gr-tray" aria-label={`${title}: ${picked.length} of ${count} chosen`}>
        {count > 1 && (
          <span className="gr-count">
            {title} · {picked.length}/{count}
          </span>
        )}
        {Array.from({ length: count }, (_, i) => {
          const o = picked[i];
          return o ? (
            <span key={o.key} className="gr-chip gr-chip--picked">
              <button type="button" className="gr-chip-name" onClick={() => setFocusKey(o.key)}>
                {cleanLabel(o.label)}
              </button>
              <button
                type="button"
                className="gr-chip-x"
                aria-label={`Remove ${cleanLabel(o.label)}`}
                onClick={() => toggle(o)}
              >
                <X size={13} strokeWidth={3} aria-hidden />
              </button>
            </span>
          ) : (
            <span key={`empty-${i}`} className="gr-chip gr-chip--empty">
              <Plus size={12} aria-hidden /> pick
            </span>
          );
        })}
      </div>
      )}

      {(searchable || groups.length > 0) && (
        <div className="gr-toolbar">
          {searchable && (
            <label className="gr-search">
              <Search size={15} aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                aria-label={`Search ${title}`}
              />
            </label>
          )}
          {groups.map((g) => (
            <div key={g.label} className="gr-filter" role="group" aria-label={g.label}>
              <span className="gr-filter-label">{g.label}</span>
              {g.values.map((v) => (
                <button
                  key={v}
                  type="button"
                  className="gr-filter-chip"
                  aria-pressed={filters[g.label] === v}
                  onClick={() =>
                    setFilters((f) => {
                      const next = { ...f };
                      if (next[g.label] === v) delete next[g.label];
                      else next[g.label] = v;
                      return next;
                    })
                  }
                >
                  {v}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className={`gr-body${hasText ? "" : " gr-body--plain"}`}>
        <ul className="gr-grid">
          {shown.map((o) => {
            const on = isPicked(o);
            const level = facts.get(o.key)?.Level;
            return (
              <li key={o.key} className={`gr-tile${on ? " gr-tile--picked" : ""}${focusKey === o.key ? " gr-tile--focus" : ""}`}>
                <button type="button" className="gr-tile-main" onClick={() => (hasText || readOnly ? setFocusKey(o.key) : toggle(o))}>
                  <span className="gr-tile-name">{cleanLabel(o.label)}</span>
                  {(parseDescription(o.description).summary || level) && (
                    <span className="gr-tile-sub">{parseDescription(o.description).summary || level}</span>
                  )}
                </button>
                {!readOnly && (
                <button
                  type="button"
                  className="gr-tile-pick"
                  aria-pressed={on}
                  aria-label={`${on ? "Remove" : "Choose"} ${cleanLabel(o.label)}`}
                  disabled={!on && full && count > 1}
                  onClick={() => toggle(o)}
                >
                  {on ? <Check size={14} strokeWidth={3} aria-hidden /> : <Plus size={14} strokeWidth={3} aria-hidden />}
                </button>
                )}
              </li>
            );
          })}
          {shown.length === 0 && <li className="gr-empty">{readOnly ? "Nothing chosen." : "Nothing matches."}</li>}
        </ul>

        {hasText && (
          <aside className="gr-detail" aria-live="polite">
            {focused ? (
              <OptionDetail option={focused} footer={footer} />
            ) : (
              <p className="ts-note gr-hint">{readOnly ? "Select a card to read it." : "Select a card to read it, then choose it."}</p>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
