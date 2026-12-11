"use client";
import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { TypeComponents } from "@/components/TypedSetters/utils";
import { ValueText } from "@/components/TypedShower/ValueText";
import { fieldLabel as abilityLabel, sortFields } from "@/components/TypedShower/field_labels";
import { useTypes } from "@/components/TypedSetters/type_cache";
import { useRulesetId } from "@/components/TypedSetters/ruleset_id";
import { useEnumOptions } from "@/components/TypedSetters/enum_options";
import { useEnumName } from "@/components/TypedShower/resolve";
import { equipmentIcon } from "./equipment_icons";
import { resolveDependency } from "@/components/TypedSetters/dependent_choices";
import { SubmitError, submitCharacter } from "./submit";
import { createThrottledSaver, saveCharacter } from "./save";
import { friendlyError } from "./friendly_errors";
import { type as TypeShape } from "@/components/TypedSetters/typed_setter.type";
import { node, nodeList, adaptNode, getNodeValue, fillNodeValue, nodesToComponentMap } from "./node_type";
import { Derived, StaticValueMap, previewDerived, readCharacter, readSavedCharacter } from "./preview";
import { SheetModeContext } from "./sheet_mode";
import { ReadOnlyContext } from "@/components/TypedSetters/read_only";
import { FIELD_DEFAULTS, fieldSuggestions } from "./field_defaults";
import { validateNode } from "./validate_node";
import { getNextNode } from "./get_next_node";
import {
  Block,
  Dashboard,
  fetchDashboard,
  HeroArtContext,
  HeroActionsContext,
  renderDashboard,
  themeOverrides,
} from "./dashboard";
import { Award, Heart, Sparkles, type LucideIcon } from "lucide-react";
import { DEFAULT_ICONS, ICON_LIBRARY } from "@/components/TypedSetters/choosers/icons";
import {
  BLOCK_FAMILY,
  BlockIcon,
  Emblems,
  KeyIcon,
  SKILL_ABILITY,
  abilityOf,
  classArtOf,
  emblemsOf,
  masteryContext,
  masteryOf,
} from "./block_style";
import "./sheet.css";

const IMAGE_SRC = /^(https?:|\/|data:)/;

const cx = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(" ");

function fmt(v: unknown): string {
  if (!hasValue(v)) return "—";
  if (Array.isArray(v)) return v.filter(hasValue).map(fmt).join(", ");
  if (typeof v === "object") return Object.values(v as object).filter(hasValue).map(fmt).join(", ");
  return String(v);
}

type Metadata = Record<string, unknown>;
type TypeLike = {
  base?: string;
  name?: string;
  restrictions?: Metadata;
  options?: unknown[];
  item?: TypeLike;
};
type Field = { key: string; value: unknown; typed: boolean; sub?: TypeLike };
type ComponentMap = ReturnType<typeof nodesToComponentMap>;

const NUMBER_TYPES = new Set(["number", "int", "integer", "float"]);

const FIELD_LABELS: Record<string, string> = {
  level: "Level",
  class: "Class",
  subclass: "Subclass",
  race: "Race",
  subrace: "Subrace",
};

const fieldLabel = (key: string) => FIELD_LABELS[key.toLowerCase()] ?? abilityLabel(key);

const valueKey = (t: TypeLike) => t.name ?? t.base ?? "Value";

function nodeType(n: node): TypeLike | undefined {
  const types = n.component_types ?? [];
  return types.length === 1 ? (types[0] as TypeLike) : undefined;
}

function nodeRawValue(n: node): unknown {
  const t = nodeType(n);
  return t ? n.comp[valueKey(t)] : n.comp;
}

function useDictionaryFields(t: TypeLike, value: unknown): Field[] {
  const rulesetId = useRulesetId();
  const iface = t.restrictions?.interface;
  const fields: Record<string, string> =
    iface && typeof iface === "object" ? (iface as Record<string, string>) : {};
  const { types } = useTypes(rulesetId, fields);

  const dict: Record<string, unknown> =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const typed = Object.keys(fields).length > 0;
  const keys = typed ? Object.keys(fields) : Object.keys(dict);

  return keys
    .filter((key) => hasValue(dict[key]))
    .map((key) => ({
      key,
      value: dict[key],
      typed,
      sub: types[key] as unknown as TypeLike | undefined,
    }));
}

function useListItems(t: TypeLike, value: unknown) {
  const rulesetId = useRulesetId();
  const declared = t.item;
  const itemTypeId =
    !declared && typeof t.restrictions?.type === "string" ? t.restrictions.type : undefined;
  const { types } = useTypes(
    itemTypeId ? rulesetId : undefined,
    itemTypeId ? { item: itemTypeId } : {},
  );
  const nested = declared ?? (types.item as unknown as TypeLike | undefined);

  const items = (Array.isArray(value) ? value : [])
    .map((item, i) => ({ key: String(i), value: item as unknown }))
    .filter(({ value: item }) => hasValue(item));

  return { nested, items };
}

function Joined({
  items,
  stacked,
}: {
  items: { key: string; content: React.ReactNode }[];
  stacked?: boolean;
}) {
  if (items.length === 0) return <>—</>;
  if (stacked) {
    return (
      <>
        {items.map(({ key, content }) => (
          <span key={key} className="sv-line">
            {content}
          </span>
        ))}
      </>
    );
  }
  return (
    <>
      {items.map(({ key, content }, i) => (
        <React.Fragment key={key}>
          {i > 0 && ", "}
          {content}
        </React.Fragment>
      ))}
    </>
  );
}

function FieldValue({ field, large }: { field: Field; large?: boolean }) {
  if (!field.typed) return <>{fmt(field.value)}</>;
  if (!field.sub) return <>…</>;
  return large ? (
    <CardValue t={field.sub} value={field.value} />
  ) : (
    <PlainValue t={field.sub} value={field.value} />
  );
}

function PlainValue({ t, value, stacked }: { t: TypeLike; value: unknown; stacked?: boolean }) {
  if (t.base === "dictionary") return <PlainDictionary t={t} value={value} stacked={stacked} />;
  if (t.base === "list") return <PlainList t={t} value={value} stacked={stacked} />;
  return (
    <ValueText
      type={t.base ?? "string"}
      metadata={t.restrictions}
      options={t.options}
      item={t.item as TypeShape | undefined}
      value={value}
    />
  );
}

function PlainDictionary({ t, value, stacked }: { t: TypeLike; value: unknown; stacked?: boolean }) {
  const fields = useDictionaryFields(t, value);
  return (
    <Joined
      stacked={stacked}
      items={fields.map((field) => ({ key: field.key, content: <FieldValue field={field} /> }))}
    />
  );
}

function PlainList({ t, value, stacked }: { t: TypeLike; value: unknown; stacked?: boolean }) {
  const { nested, items } = useListItems(t, value);
  return (
    <Joined
      stacked={stacked}
      items={items.map(({ key, value: item }) => ({
        key,
        content: nested ? <PlainValue t={nested} value={item} /> : fmt(item),
      }))}
    />
  );
}

function isStatValue(base: string | undefined, value: unknown) {
  if (base !== "dictionary" && base !== "list") return false;
  const values = Array.isArray(value)
    ? value
    : value && typeof value === "object"
      ? Object.values(value)
      : [];
  const filled = values.filter(hasValue);
  return filled.length >= 2 && filled.every((v) => typeof v === "number");
}

const modifierText = (m: unknown) => (typeof m === "number" ? (m > 0 ? `+${m}` : String(m)) : null);

// `modifiers` (ability -> modifier) is written small under each score.
function CardStats({
  t,
  value,
  modifiers,
}: {
  t: TypeLike;
  value: unknown;
  modifiers?: unknown;
}) {
  const mods =
    modifiers && typeof modifiers === "object"
      ? Object.fromEntries(
          Object.entries(modifiers as Record<string, unknown>).map(([k, v]) => [k.toLowerCase(), v]),
        )
      : {};
  const list = Array.isArray(value) ? value : [];
  const dict =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const iface = t.restrictions?.interface;
  const keys =
    t.base === "list"
      ? list.map((_, i) => String(i + 1))
      : iface && typeof iface === "object"
        ? Object.keys(iface)
        : Object.keys(dict);
  // the six abilities come in the order of the sheet
  if (t.base !== "list") keys.splice(0, keys.length, ...sortFields(keys.map((field) => ({ field }))).map((f) => f.field));

  return (
    <ul className="sv-stats">
      {keys.map((key, i) => {
        const score = t.base === "list" ? list[i] : dict[key];
        const mod = hasValue(score) ? modifierText(mods[key.toLowerCase()]) : null;
        return (
          <li key={key} className="sv-stat">
            <KeyIcon name={key} size={15} />
            <span className="sv-stat-label">{fieldLabel(key)}</span>
            <span className={hasValue(score) ? "sv-stat-score" : "sv-stat-score sv-stat-score--empty"}>
              {hasValue(score) ? String(score) : "—"}
            </span>
            {mod !== null && <span className="sv-stat-mod">{mod}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function CardValue({ t, value }: { t: TypeLike; value: unknown }) {
  if (!hasValue(value) && isStatType(t)) return <CardStats t={t} value={value} />;
  if (!hasValue(value)) return <span className="sv-empty">—</span>;
  if (NUMBER_TYPES.has(t.base ?? "") || typeof value === "number") {
    return <span className="sv-number">{String(value)}</span>;
  }
  if (isStatValue(t.base, value)) return <CardStats t={t} value={value} />;
  if (t.base === "dictionary") return <CardDictionary t={t} value={value} />;
  if (t.base === "list") return <CardList t={t} value={value} />;
  return (
    <span className="sv-text">
      <PlainValue t={t} value={value} />
    </span>
  );
}

function CardDictionary({ t, value }: { t: TypeLike; value: unknown }) {
  const fields = useDictionaryFields(t, value);
  if (fields.length === 0) return <span className="sv-empty">—</span>;
  const [first, ...rest] = fields;
  return (
    <span className="sv-dict">
      <span className="sv-primary">
        <FieldValue field={first} large />
      </span>
      {rest.length > 0 && (
        <span className="sv-secondary">
          {rest.map((field) => (
            <span key={field.key} className="sv-meta">
              <span className="sv-key">{fieldLabel(field.key)}</span>
              <span className="sv-meta-val">
                <FieldValue field={field} />
              </span>
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

function CardList({ t, value }: { t: TypeLike; value: unknown }) {
  const { nested, items } = useListItems(t, value);
  if (items.length === 0) return <span className="sv-empty">—</span>;
  if (items.length === 1 && nested) return <CardValue t={nested} value={items[0].value} />;
  return (
    <ul className="sv-list">
      {items.map(({ key, value: item }) => (
        <li key={key}>{nested ? <CardListItem t={nested} value={item} /> : fmt(item)}</li>
      ))}
    </ul>
  );
}

// An item with a quantity (equipment): the quantity in front, the rest as it is.
function CardListItem({ t, value }: { t: TypeLike; value: unknown }) {
  if (t.base !== "dictionary") return <PlainValue t={t} value={value} />;
  return <QuantityItem t={t} value={value} />;
}

// A class with its level (multiclass): the name, then the level in a small round pill.
function LevelItem({
  fields,
}: {
  fields: { key: string; value: unknown }[];
}) {
  const level = fields.find((f) => typeof f.value === "number" && /level|lvl/i.test(f.key))!;
  const rest = fields.filter((f) => f !== level);
  return (
    <>
      {rest.map((f) => (
        <span key={f.key} className="sv-lvl-name">
          <FieldValue field={f as never} />
        </span>
      ))}
      <span className="sv-lvl">{String(level.value)}</span>
    </>
  );
}

// The icon of an item of the equipment, from its name (weapon, armor, clothes...).
function ItemIcon({ field }: { field: Field }) {
  const sub = field.sub;
  const isEnum = !!sub && (sub.base === "enum" || sub.base === "enum_tag");
  const name = useEnumName(sub?.restrictions ?? {}, isEnum ? field.value : undefined, sub?.options);
  if (!isEnum || !name) return null;
  const Icon = equipmentIcon(name);
  return <Icon className="sv-ico" size={16} strokeWidth={1.8} aria-hidden />;
}

function QuantityItem({ t, value }: { t: TypeLike; value: unknown }) {
  const fields = useDictionaryFields(t, value);
  const qty =
    fields.find((f) => typeof f.value === "number" && /qty|quant|count|amount|number/i.test(f.key)) ??
    (fields.length > 1 && typeof fields[0].value === "number" ? fields[0] : undefined);
  if (!qty && fields.some((f) => typeof f.value === "number" && /level|lvl/i.test(f.key))) {
    return <LevelItem fields={fields} />;
  }
  if (!qty) return <PlainValue t={t} value={value} />;
  const rest = fields.filter((f) => f !== qty);
  return (
    <>
      <span className={qty.value === 1 ? "sv-qty sv-qty--one" : "sv-qty"}>×{String(qty.value)}</span>
      <span className="sv-item">
        {rest.map((f, i) => (
          <React.Fragment key={f.key}>
            {i > 0 && ", "}
            <ItemIcon field={f} />
            <FieldValue field={f} />
          </React.Fragment>
        ))}
      </span>
    </>
  );
}


// ---- Spells: cantrips, then the spells level by level, as small tags -----------

const SPELL_NAME = /^(\d+)\s*·\s*(.+)$/;

// one list of spells (ids of enums): grouped by level when the names read "3 · Haste"
function SpellGroups({ field }: { field: Field }) {
  const rulesetId = useRulesetId();
  const t = field.sub;
  const { nested, items } = useListItems(t ?? ({ base: "list" } as TypeLike), field.value);
  const tags: string[] = Array.isArray(nested?.restrictions?.tags) ? nested!.restrictions!.tags : [];
  const own = nested?.options as { id: string; name: string }[] | undefined;
  const { options: fetched } = useEnumOptions(own && own.length > 0 ? undefined : rulesetId, tags);
  const list = own && own.length > 0 ? own : fetched;

  if (!t || t.base !== "list" || !nested || (nested.base !== "enum" && nested.base !== "enum_tag")) {
    return (
      <div className="sheet-spell-group">
        <span className="sheet-spell-label">{fieldLabel(field.key)}</span>
        <span className="sheet-spell-tags">{t ? <PlainValue t={t} value={field.value} /> : fmt(field.value)}</span>
      </div>
    );
  }

  const byLevel = new Map<number, string[]>();
  for (const { value: id } of items) {
    const name = list.find((o) => o.id === id)?.name;
    if (!name) continue;
    const m = SPELL_NAME.exec(name);
    const level = m ? Number(m[1]) : 0;
    const label = m ? m[2] : name;
    const names = byLevel.get(level) ?? [];
    if (!names.includes(label)) names.push(label);
    byLevel.set(level, names);
  }
  const levels = [...byLevel.keys()].sort((a, b) => a - b);
  if (levels.length === 0) return null;
  // a list without any level (cantrips) takes the name of its field
  const hasLevels = levels.some((l) => l > 0);
  return (
    <>
      {levels.map((level) => (
        <div key={level} className="sheet-spell-group">
          <span className="sheet-spell-label">
            {hasLevels && level > 0 ? `Level ${level}` : fieldLabel(field.key)}
          </span>
          <span className="sheet-spell-tags">
            {byLevel.get(level)!.map((name) => (
              <span key={name} className="sheet-spell">
                {name}
              </span>
            ))}
          </span>
        </div>
      ))}
    </>
  );
}

function SpellBook({ t, value }: { t: TypeLike; value: unknown }) {
  const fields = useDictionaryFields(t, value);
  return (
    <div className="sheet-spells">
      {fields.map((field) => (
        <SpellGroups key={field.key} field={field} />
      ))}
    </div>
  );
}

function NodeValue({ n, stacked }: { n: node; stacked?: boolean }) {
  const t = nodeType(n);
  if (t) return <PlainValue t={t} value={n.comp[valueKey(t)]} stacked={stacked} />;
  return <>{fmt(n.comp)}</>;
}

function CardNodeValue({ n }: { n: node }) {
  const t = nodeType(n);
  if (t) return <CardValue t={t} value={n.comp[valueKey(t)]} />;
  return isFilled(n) ? <span className="sv-text">{fmt(n.comp)}</span> : <span className="sv-empty">—</span>;
}

// The six abilities, even when no score is filled yet: their cards are shown empty.
function isStatType(t: TypeLike) {
  const iface = t.restrictions?.interface;
  if (t.base !== "dictionary" || !iface || typeof iface !== "object") return false;
  const keys = Object.keys(iface);
  return keys.length >= 3 && keys.every((k) => !!statAbbr(k));
}

function isStatNode(n: node) {
  const t = nodeType(n);
  return !!t && (isStatValue(t.base, n.comp[valueKey(t)]) || isStatType(t));
}

// a short text (a path, a school...) next to other rows: smaller than a headline number
function isTextNode(n: node) {
  const t = nodeType(n);
  return !!t && !NUMBER_TYPES.has(t.base ?? "") && typeof n.comp[valueKey(t)] !== "number";
}

// blocks whose computed values are modifiers (saving throws, skills): one line each, signed
const MODIFIER_BLOCKS = ["saves", "skills"];

function numberEntries(value: unknown): [string, number][] | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0 || !entries.every(([, v]) => typeof v === "number")) return null;
  const sorted = sortFields(entries.map(([field]) => ({ field }))).map((f) => f.field);
  const byKey = new Map(entries as [string, number][]);
  return sorted.map((k) => [k, byKey.get(k)!]);
}

// all the skills, listed from the start (their values come once the base stats are known)
const SKILL_PLACEHOLDER: [string, number | null][] = Object.keys(SKILL_ABILITY).map((k) => [k, null]);

const ABILITY_TAG: Record<string, string> = {
  str: "STR",
  dex: "DEX",
  con: "CON",
  int: "INT",
  wis: "WIS",
  cha: "CHA",
};

function ModifierList({
  entries,
  blockId,
  derived,
}: {
  entries: [string, number | null][];
  blockId: string;
  derived: Derived;
}) {
  const ctx = useMemo(() => masteryContext(derived), [derived]);
  const isSkills = blockId === "skills";
  // skills in alphabetical order, in columns; saving throws in the order of the abilities
  const rows = isSkills
    ? [...entries].sort((a, b) => fieldLabel(a[0]).localeCompare(fieldLabel(b[0])))
    : entries;
  return (
    <ul className="sheet-kv" style={{ "--kv-rows": Math.ceil(rows.length / 2) } as React.CSSProperties}>
      {rows.map(([key, v]) => {
        const norm = key.toLowerCase().replace(/[\s-]+/g, "_");
        const ability = isSkills ? SKILL_ABILITY[norm] : abilityOf(key);
        const mastery = v === null ? "none" : masteryOf(ability, v, ctx);
        return (
          <li key={key} className={`sheet-kv-item is-${mastery}${fieldLabel(key).length > 12 ? " is-long" : ""}`}>
            <span className="sheet-kv-val">{v === null ? "—" : v >= 0 ? `+${v}` : String(v)}</span>
            <KeyIcon name={key} size={14} />
            <span className="sheet-kv-key">{fieldLabel(key)}</span>
            {isSkills && ability && <span className="sheet-kv-stat">{ABILITY_TAG[ability]}</span>}
          </li>
        );
      })}
    </ul>
  );
}

// "Rage — Barbarian 1": the name of a feature and where it comes from
function featureEntries(value: unknown): [string, string][] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const out: [string, string][] = [];
  for (const item of value) {
    if (typeof item === "string") {
      const [name, ...rest] = item.split(" — ");
      out.push([name, rest.join(" — ")]);
    } else if (item && typeof item === "object") {
      const parts = Object.values(item as Record<string, unknown>).filter(
        (v): v is string | number => typeof v === "string" || typeof v === "number",
      );
      if (parts.length === 0) return null;
      out.push([String(parts[0]), parts.slice(1).map(String).join(" ")]);
    } else return null;
  }
  return out;
}

function FeatureList({ entries }: { entries: [string, string][] }) {
  return (
    <ul className="sheet-feats">
      {entries.map(([name, source], i) => (
        <li key={`${name}-${i}`} className="sheet-feat">
          <span className="sheet-feat-name">{name}</span>
          {source && <span className="sheet-feat-src">{source}</span>}
        </li>
      ))}
    </ul>
  );
}

const isObjectValue = (v: unknown) => v !== null && typeof v === "object";

function isCollection(n: node): boolean {
  const base = n.component_types?.[0]?.base;
  if (base === "dictionary" || base === "list") return true;
  // a step with several types holds its values as an object or a list
  return Object.values(n.comp ?? {}).some((v) => v !== null && typeof v === "object");
}

function hasValue(v: unknown): boolean {
  if (v === undefined || v === null || v === "") return false;
  if (Array.isArray(v)) return v.some(hasValue);
  if (typeof v === "object") return Object.values(v).some(hasValue);
  return true;
}

function isFilled(n: node) {
  return hasValue(n.comp);
}

function incompleteReason(n: node, components: ComponentMap): string | null {
  for (const raw of n.component_types ?? []) {
    const t = raw as TypeLike;
    if (t.base !== "list") continue;
    const restrictions = t.restrictions ?? {};
    const dependency = resolveDependency(
      restrictions as Parameters<typeof resolveDependency>[0],
      components as Parameters<typeof resolveDependency>[1],
    );
    if (dependency?.waiting) continue;
    const fixed = dependency?.count ?? restrictions.max_length;
    const required = typeof fixed === "number" ? fixed : restrictions.min_length;
    if (typeof required !== "number" || required <= 0) continue;
    const value = n.comp[valueKey(t)];
    const filled = Array.isArray(value) ? value.filter(hasValue).length : 0;
    if (filled < required) {
      return `${required} choice${required > 1 ? "s" : ""} expected, ${filled} filled.`;
    }
  }
  return null;
}

function Logo({ src }: { src: string }) {
  if (!src) return null;
  if (IMAGE_SRC.test(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className="sheet-logo" />;
  }
  return (
    <span className="sheet-logo sheet-logo--emoji" aria-hidden>
      {src}
    </span>
  );
}

function getNodesByComponent(nodes: nodeList, cid: string): [string, node][] {
  return Object.entries(nodes).filter(
    ([_, n]) => String(n.comp_id) === String(cid),
  );
}

function getBlockNodes(
  block: Block,
  nodes: nodeList,
): { nid: string; node: node; static: boolean }[] {
  const seen = new Set<string>();
  const result: { nid: string; node: node; static: boolean }[] = [];

  for (const component of block.components ?? []) {
    const entries = getNodesByComponent(nodes, component.id);
    for (const [nid, n] of entries) {
      if (!seen.has(nid)) {
        seen.add(nid);
        result.push({ nid, node: n, static: component.static });
      }
    }
  }
  return result;
}

// The values the rules computed for the components of a block.
function getDerivedRows(block: Block, derived: Derived) {
  return (block.components ?? []).flatMap((c) => {
    const d = derived[c.id];
    return d ? [{ id: c.id, name: d.name, value: d.value, type: (d.type ?? {}) as Partial<TypeShape> }] : [];
  });
}

/** Each locked block gets its own arrangement of vines, stable for a given block. */
function vineVariant(id: string): number {
  let h = 5381;
  for (let i = 0; i < id.length; i++) h = (h * 33 + id.charCodeAt(i)) >>> 0;
  return h % 6;
}

/** True when the content of the element is taller than the element (it is cut off). */
function useClipped<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [clipped, setClipped] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setClipped(el.scrollHeight > el.clientHeight + 10);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  });
  return [ref, clipped] as const;
}

/** Blocks that no step feeds: they show 0 (nothing is filled at the creation). */
const ZERO_BLOCK_IDS = ["death_saves"];

/** The block whose text is the name of the character (required to forge). */
const NAME_BLOCK_ID = "player";

function BlockCard({
  block,
  nodes,
  derived,
  active,
  errors,
  onOpen,
  readOnly = false,
}: {
  block: Block;
  nodes: nodeList;
  derived: Derived;
  active: boolean;
  errors: string[];
  onOpen: () => void;
  // a forged character: every block shows what it holds and opens to be read
  readOnly?: boolean;
}) {
  const loaded = getBlockNodes(block, nodes);
  const derivedRows = getDerivedRows(block, derived);
  const zero = loaded.length === 0 && derivedRows.length === 0 && ZERO_BLOCK_IDS.includes(block.id);
  // the skills are listed from the start, before the base stats give them a value
  const skillsFromStart = block.id === "skills";
  const unlocked = readOnly || loaded.length > 0 || derivedRows.length > 0 || zero || skillsFromStart;
  const [contentRef, clipped] = useClipped<HTMLElement>();
  // the button that covers the block takes the wheel and the touch: they scroll the list under it
  const touchRef = useRef({ y: 0, moved: false });
  const scrollContent = (dy: number) => {
    const el = contentRef.current;
    if (el && el.scrollHeight > el.clientHeight) el.scrollTop += dy;
  };
  // what the block shows, to pick the emblem of a class or a race
  const articleRef = useRef<HTMLElement>(null);
  const [shown, setShown] = useState("");
  useEffect(() => {
    const el = articleRef.current?.querySelector(".sheet-display, .sheet-rows");
    if (!el) {
      setShown("");
      return;
    }
    const read = () => setShown(el.textContent?.trim() ?? "");
    read();
    const observer = new MutationObserver(read);
    observer.observe(el, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [unlocked, loaded.length, derivedRows.length]);

  // When a block unlocks while the page is open, its vines fall away.
  const wasUnlocked = useRef(unlocked);
  const [releasing, setReleasing] = useState(false);
  useEffect(() => {
    if (unlocked && !wasUnlocked.current) {
      wasUnlocked.current = true;
      setReleasing(true);
      const timer = setTimeout(() => setReleasing(false), 1300);
      return () => clearTimeout(timer);
    }
    wasUnlocked.current = unlocked;
  }, [unlocked]);

  const emblems = unlocked ? emblemsOf(block.id, shown) : [];
  const filled = loaded.filter(({ node: n }) => isFilled(n)).length;
  const single =
    block.components.length === 1 && loaded.length + derivedRows.length === 1;
  const onlyNode = loaded.length === 1 && derivedRows.length === 0;
  // Base stats with the values the rules computed from them (scores with the
  // bonuses of the race, modifiers): shown as one card, the modifier small
  // under each score.
  const statNode = loaded.length === 1 && isStatNode(loaded[0].node) ? loaded[0].node : undefined;
  const modifierRow = derivedRows.find((r) => /modif/i.test(r.name));
  const scoreRow = derivedRows.find((r) => r !== modifierRow && isStatValue(r.type.base, r.value));
  const statsCard =
    !!statNode &&
    derivedRows.length > 0 &&
    derivedRows.every((r) => r === modifierRow || r === scoreRow) &&
    block.variant !== "bar";
  // one computed number or short text (armor class, initiative, speed...): shown like a
  // filled value, big and centred, not as a row
  const lone = loaded.length === 0 && derivedRows.length === 1 ? derivedRows[0] : undefined;
  const loneDisplay =
    !!lone &&
    !MODIFIER_BLOCKS.includes(block.id) &&
    block.variant !== "bar" &&
    (typeof lone.value === "number" || (typeof lone.value === "string" && lone.value.length <= 24));
  const display =
    statsCard ||
    loneDisplay ||
    zero ||
    (onlyNode && (single || isStatNode(loaded[0].node)) && block.variant !== "bar");
  // skills, saving throws: the modifiers say it all (colors show what is mastered), the
  // list of the chosen skills is not repeated above them
  const skillsPending = skillsFromStart && !derivedRows.some((r) => numberEntries(r.value));
  const hasModifierList =
    skillsPending || (MODIFIER_BLOCKS.includes(block.id) && derivedRows.some((r) => numberEntries(r.value)));

  const vines = (extra?: string) => (
    <span
      className={cx("sheet-bonds", `sheet-bonds--v${vineVariant(block.id)}`, extra)}
      aria-hidden
    >
      {["top", "left", "right", "h1", "h2", "h3", "h4", "h5", "r1", "r2"].map((part) => (
        <span key={part} className={`sheet-vine sheet-vine--${part}`} />
      ))}
    </span>
  );

  return (
    <article
      ref={articleRef}
      className={cx(
        "sheet-panel sheet-block",
        block.variant && `sheet-block--${block.variant}`,
        block.optional && block.id !== NAME_BLOCK_ID && "sheet-block--optional",
        unlocked ? "sheet-unlock" : "sheet-block--locked",
        releasing && "sheet-block--releasing",
        active && "sheet-active",
        display && "sheet-block--display",
        emblems.length > 0 && "sheet-block--emblem",
        errors.length > 0 && "sheet-block--error",
      )}
      title={unlocked && block.description ? block.description : undefined}
      data-family={BLOCK_FAMILY[block.id]}
      data-block={block.id}
      data-filled={loaded.length > 0 && filled === loaded.length ? "true" : undefined}
    >
      <div className="sheet-block-head">
        <BlockIcon blockId={block.id} text={shown} />
        <Logo src={block.logo} />
        <div className="sheet-block-text">
          <h3 className="sheet-block-title">{block.name}</h3>
          {unlocked && block.description && (
            <p className="sheet-block-desc">{block.description}</p>
          )}
        </div>
        {loaded.length > 0 && !single && !display && (
          <span className="sheet-block-count">
            {filled}/{loaded.length}
          </span>
        )}
      </div>

      {unlocked && releasing && vines("sheet-bonds--falling")}

      {errors.length > 0 && (
        <span className="sheet-block-error" title={errors.join("\n")}>
          <span aria-hidden>!</span>
          <span className="sr-only">Erreur : {errors.join(" ")}</span>
        </span>
      )}

      {unlocked ? (
        <>
          {emblems.length > 0 && <Emblems icons={emblems} />}
          {zero ? (
            <div className="sheet-display">
              <span className="sv-number">0</span>
            </div>
          ) : display ? (
            <div ref={contentRef as React.RefObject<HTMLDivElement>} className={cx("sheet-display", clipped && "is-clipped")}>
              {statsCard && statNode ? (
                <CardStats
                  t={nodeType(statNode)!}
                  value={scoreRow?.value ?? statNode.comp[valueKey(nodeType(statNode)!)]}
                  modifiers={modifierRow?.value}
                />
              ) : loneDisplay && lone ? (
                <CardValue t={lone.type} value={lone.value} />
              ) : (
                <CardNodeValue n={loaded[0].node} />
              )}
            </div>
          ) : (
            <ul ref={contentRef as React.RefObject<HTMLUListElement>} className={cx("sheet-rows", clipped && "is-clipped")}>
              {(hasModifierList ? [] : loaded).map(({ nid, node: n }) => (
                <li key={nid} className="sheet-row">
                  {!single && <span className="sheet-row-name">{n.name}</span>}
                  <span
                    className={cx(
                      "sheet-row-val",
                      (single || isCollection(n)) && "sheet-row-val--wrap",
                      isCollection(n) && block.id !== "attacks" && "sheet-row-val--list",
                      block.id === "attacks" && isCollection(n) && "sheet-row-val--spells",
                      !single && !isCollection(n) && isTextNode(n) && "sheet-row-val--text",
                      !isFilled(n) && "sheet-row-val--empty",
                    )}
                  >
                    {block.id === "attacks" && nodeType(n)?.base === "dictionary" ? (
                      <SpellBook t={nodeType(n)!} value={nodeRawValue(n)} />
                    ) : (
                      <NodeValue n={n} stacked={single || isCollection(n)} />
                    )}
                  </span>
                </li>
              ))}
              {derivedRows.map((row) => {
                const modifiers = MODIFIER_BLOCKS.includes(block.id) ? numberEntries(row.value) : null;
                return (
                  <li key={row.id} className="sheet-row sheet-row--derived">
                    {!single && <span className="sheet-row-name">{row.name}</span>}
                    <span
                      className={cx(
                        "sheet-row-val",
                        modifiers
                          ? "sheet-row-val--kv"
                          : (single || isObjectValue(row.value)) && "sheet-row-val--wrap",
                        !modifiers &&
                          !(block.id === "features" && featureEntries(row.value)) &&
                          isObjectValue(row.value) &&
                          "sheet-row-val--list",
                        block.id === "features" && !!featureEntries(row.value) && "sheet-row-val--feats",
                      )}
                    >
                      {modifiers ? (
                        <ModifierList entries={modifiers} blockId={block.id} derived={derived} />
                      ) : block.id === "features" && featureEntries(row.value) ? (
                        <FeatureList entries={featureEntries(row.value)!} />
                      ) : (
                        <ValueText
                          type={row.type.base ?? "string"}
                          metadata={row.type.restrictions}
                          options={row.type.options}
                          item={row.type.item}
                          value={row.value}
                          stacked={single || isObjectValue(row.value)}
                        />
                      )}
                    </span>
                  </li>
                );
              })}
              {skillsPending && (
                <li className="sheet-row sheet-row--derived">
                  <span className="sheet-row-val sheet-row-val--kv">
                    <ModifierList entries={SKILL_PLACEHOLDER} blockId={block.id} derived={derived} />
                  </span>
                </li>
              )}
            </ul>
          )}
          {loaded.length > 0 && (
            <button
              className="sheet-block-open"
              onClick={(e) => {
                // a drag that scrolled the list is no click
                if (touchRef.current.moved) {
                  touchRef.current.moved = false;
                  e.preventDefault();
                  return;
                }
                onOpen();
              }}
              onTouchStart={(e) => {
                touchRef.current = { y: e.touches[0].clientY, moved: false };
              }}
              onTouchMove={(e) => {
                const y = e.touches[0].clientY;
                const dy = touchRef.current.y - y;
                if (Math.abs(dy) > 4) touchRef.current.moved = true;
                touchRef.current.y = y;
                scrollContent(dy);
              }}
              aria-label={`${readOnly ? "Read" : "Edit"} ${block.name}`}
            />
          )}
        </>
      ) : (
        <>
          {vines()}
          <span className="sr-only">Locked</span>
        </>
      )}
    </article>
  );
}

const STAT_ORDER = ["FOR", "DEX", "CON", "INT", "SAG", "CHA"];

const STAT_PREFIXES: [string, string][] = [
  ["str", "FOR"],
  ["for", "FOR"],
  ["dex", "DEX"],
  ["con", "CON"],
  ["int", "INT"],
  ["wis", "SAG"],
  ["sag", "SAG"],
  ["cha", "CHA"],
];

function statAbbr(key: string) {
  const k = key
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return STAT_PREFIXES.find(([prefix]) => k.startsWith(prefix))?.[1];
}

function scoreOf(v: unknown): unknown {
  if (typeof v === "number" || (typeof v === "string" && v !== "")) return v;
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const o = v as Record<string, unknown>;
  for (const key of ["score", "total", "value", "base"]) {
    if (typeof o[key] === "number") return o[key];
  }
  return Object.values(o).find((x) => typeof x === "number");
}

const BADGES = [
  { id: "proficiency", label: "Proficiency" },
  { id: "hp", label: "HP" },
  { id: "armor", label: "AC" },
  { id: "initiative", label: "Init." },
  { id: "speed", label: "Speed" },
];

function readStats(values: unknown[]): Record<string, unknown> {
  const stats: Record<string, unknown> = {};
  const put = (abbr: string, v: unknown) => {
    const score = scoreOf(v);
    if (stats[abbr] === undefined && score !== undefined) stats[abbr] = score;
  };

  for (const value of values) {
    if (Array.isArray(value)) {
      if (value.length === STAT_ORDER.length) value.forEach((v, i) => put(STAT_ORDER[i], v));
      continue;
    }
    if (!value || typeof value !== "object") continue;
    const entries = Object.entries(value as Record<string, unknown>);
    let matched = false;
    for (const [key, v] of entries) {
      const abbr = statAbbr(key);
      if (abbr) {
        put(abbr, v);
        matched = true;
      }
    }
    if (!matched && entries.length === STAT_ORDER.length) {
      entries.forEach(([, v], i) => put(STAT_ORDER[i], v));
    }
  }
  return stats;
}

function formatStat(v: unknown) {
  return typeof v === "number" || (typeof v === "string" && v !== "") ? String(v) : "—";
}

function crestIcon(text: string): LucideIcon {
  const lower = text.toLowerCase();
  const key = Object.keys(DEFAULT_ICONS).find((k) => lower.includes(k));
  return ICON_LIBRARY[key ? DEFAULT_ICONS[key] : "shield"] ?? ICON_LIBRARY.shield;
}

function useTextOf<T extends HTMLElement>(dependency: unknown) {
  const ref = useRef<T>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      setText("");
      return;
    }
    const read = () => setText(el.textContent?.trim() ?? "");
    read();
    const observer = new MutationObserver(read);
    observer.observe(el, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [dependency]);

  return { ref, text };
}

// The summary on the right (its call is commented out in the page for now).
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function CharacterPanel({
  blocks,
  nodes,
  derived,
  currentPath,
  characterName,
  onOpen,
}: {
  blocks: Block[];
  nodes: nodeList;
  derived: Derived;
  currentPath: string[];
  characterName: string;
  onOpen: (blockId: string) => void;
}) {
  const stepOf = new Map(currentPath.map((nid, i) => [nid, i]));
  const byId = new Map(blocks.map((b) => [b.id, b]));

  const order = (nid: string) => stepOf.get(nid) ?? Number.MAX_SAFE_INTEGER;
  const rowsOf = (block?: Block) =>
    block
      ? getBlockNodes(block, nodes).sort((a, b) => order(a.nid) - order(b.nid))
      : [];

  const race = rowsOf(byId.get("race"))[0];
  const level = rowsOf(byId.get("level"))[0];
  const klass = rowsOf(byId.get("class"))[0];
  const abilities = byId.get("abilities");
  const statRows = rowsOf(abilities);
  // the scores with the bonuses of the race come first, then the ones typed
  // (the modifiers are not scores)
  const stats = readStats([
    ...(abilities
      ? getDerivedRows(abilities, derived)
          .filter((row) => !/modif/i.test(row.name))
          .map((row) => row.value)
      : []),
    ...statRows.map(({ node: n }) => nodeRawValue(n)),
  ]);
  const hasStats = Object.keys(stats).length > 0;

  const { ref: classRef, text: classText } = useTextOf<HTMLSpanElement>(klass?.nid);
  const CrestIcon = crestIcon(classText);

  const badges = BADGES.map((badge) => ({ ...badge, row: rowsOf(byId.get(badge.id))[0] })).filter(
    (badge) => badge.row,
  );

  const header = new Set([
    "race",
    "class",
    "level",
    ...BADGES.map((badge) => badge.id),
    ...(hasStats ? ["abilities"] : []),
  ]);

  const placed = new Set(blocks.flatMap((b) => rowsOf(b).map(({ nid }) => nid)));
  const sections = blocks
    .filter((b) => !header.has(b.id))
    .map((block) => ({ block, rows: rowsOf(block) }))
    .filter(({ rows }) => rows.length > 0);
  const others = currentPath.filter((nid) => nodes[nid] && !placed.has(nid));
  const filled = currentPath.filter((nid) => nodes[nid] && isFilled(nodes[nid])).length;

  return (
    <aside className="hero" aria-labelledby="hero-name">
      <div className="hero-crest" aria-hidden>
        <span className="hero-crest-core">
          <CrestIcon size={30} strokeWidth={1.6} />
        </span>
      </div>

      <h2 id="hero-name" className="hero-name">
        {characterName.trim() || "Unnamed"}
      </h2>
      <p className={race ? "hero-line" : "hero-line hero-empty"}>
        {race ? <NodeValue n={race.node} /> : "Choose a race"}
      </p>
      <p className={level || klass ? "hero-line" : "hero-line hero-empty"}>
        {level && (
          <>
            Level <NodeValue n={level.node} />{" "}
          </>
        )}
        {klass ? (
          <span ref={classRef}>
            <NodeValue n={klass.node} />
          </span>
        ) : (
          !level && "Choose a class"
        )}
      </p>

      <button
        type="button"
        className="hero-stats"
        onClick={() => onOpen("abilities")}
        disabled={statRows.length === 0}
        title="Edit ability scores"
      >
        <span className="sr-only">Ability scores:</span>
        {STAT_ORDER.map((abbr) => (
          <span key={abbr} className="hero-stat">
            <span className="hero-stat-label">{abbr}</span>
            <span className="hero-stat-value">{formatStat(stats[abbr])}</span>
          </span>
        ))}
      </button>

      {badges.length > 0 && (
        <div className="hero-badges">
          {badges.map((badge) => (
            <button
              key={badge.id}
              type="button"
              className="hero-badge"
              onClick={() => onOpen(badge.id)}
            >
              <span className="hero-badge-value">
                <NodeValue n={badge.row!.node} />
              </span>
              <span className="hero-badge-label">{badge.label}</span>
            </button>
          ))}
        </div>
      )}

      <p className="hero-progress">
        {filled}/{currentPath.length} steps filled
      </p>

      {sections.map(({ block, rows }) => (
        <section key={block.id} className="hero-section">
          <h3 className="hero-section-title">
            <button type="button" onClick={() => onOpen(block.id)}>
              {block.name}
            </button>
          </h3>
          <dl className="hero-list">
            {rows.map(({ nid, node: n }) => (
              <div key={nid} className="hero-entry">
                {rows.length > 1 && <dt>{n.name}</dt>}
                <dd className={isFilled(n) ? undefined : "hero-empty"}>
                  <NodeValue n={n} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      {others.length > 0 && (
        <section className="hero-section">
          <h3 className="hero-section-title">
            <span>Others</span>
          </h3>
          <dl className="hero-list">
            {others.map((nid) => (
              <div key={nid} className="hero-entry">
                <dt>{nodes[nid].name}</dt>
                <dd className={isFilled(nodes[nid]) ? undefined : "hero-empty"}>
                  <NodeValue n={nodes[nid]} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </aside>
  );
}

// what the level changes: shown under the level field
const LEVEL_NOTES = [
  { icon: Sparkles, title: "Class features", text: "New abilities, spells and choices unlock as your class levels up." },
  { icon: Award, title: "Proficiency bonus", text: "Grows every few levels and applies to every skill, save and attack you are trained in." },
  { icon: Heart, title: "Hit points", text: "Each level adds a hit die and more hit points to your maximum." },
];
function LevelNotes() {
  return (
    <ul className="sheet-level-notes">
      {LEVEL_NOTES.map(({ icon: Icon, title, text }) => (
        <li key={title} className="sheet-level-note">
          <Icon size={20} aria-hidden />
          <b>{title}</b>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function NodeForm({
  nid,
  n,
  inputs,
  components,
  onChange,
}: {
  nid: string;
  n: node;
  inputs?: Record<string, unknown>;
  components: Record<string, unknown>;
  onChange: (comp: node["comp"]) => void;
}) {
  return (
    <>
      {n.component_types.map((type, i) => {
        const Component = TypeComponents[type.base];
        const field = inputs
          ? { ...type, restrictions: { ...type.restrictions, ...inputs } }
          : type;
        const fieldName = type.name ?? type.base;
        return (
          <div key={`${nid}-${i}-${fieldName}`} className="sheet-field">
            {fieldName !== type.base && <div className="sheet-field-label">{fieldName}</div>}
            <div className="sheet-field-body">
              {Component ? (
                <Component
                  component={n.comp}
                  setter={onChange}
                  type_interface={field}
                  components={components}
                />
              ) : (
                <p className="text-sm italic">
                  Unsupported type: {String(type.base)}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}

// One modal per block. A block can hold several nodes (e.g. level and class);
// there is one tab per node that is already unlocked.
// "Class" under a block called "Classe": the title of the window already says it
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/[es]+$/, "");
const repeatsBlockTitle = (nodeName: string, blockName: string) =>
  plain(nodeName) === plain(blockName);

function BlockModal({
  block,
  nodes,
  currentNode,
  setNodeComp,
  onClose,
  onAdvance,
  onDone,
  freeNodeIds,
  onFree,
  suggestionsFor,
  error,
  advancing,
  needs,
  onOpenBlock,
  themeStyle,
  errors,
  readOnly = false,
}: {
  block: Block;
  nodes: nodeList;
  currentNode?: string;
  themeStyle: React.CSSProperties;
  setNodeComp: (nid: string, comp: node["comp"]) => void;
  onClose: () => void;
  onAdvance: () => void;
  onDone: () => void;
  freeNodeIds: string[];
  onFree: (nid: string) => void;
  suggestionsFor: (nid: string) => string[] | null;
  error: string | null;
  advancing: boolean;
  needs: { block_id: string; name: string }[];
  onOpenBlock: (blockId: string) => void;
  errors: Record<string, string>;
  // a forged character: the values can be read, not changed
  readOnly?: boolean;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const unlockedNodes = getBlockNodes(block, nodes);
  const unlockedIds = unlockedNodes.map(({ nid }) => nid);
  const hasTabs = unlockedIds.length > 1;

  const [activeNid, setActiveNid] = useState<string | undefined>(() =>
    currentNode && unlockedIds.includes(currentNode)
      ? currentNode
      : unlockedIds[0],
  );

  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = document.createElement("div");
    document.documentElement.appendChild(el);
    setHost(el);
    return () => {
      el.remove();
    };
  }, []);

  useEffect(() => {
    if (host) dialogRef.current?.focus();
  }, [host]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // editing a step locks the following ones: the current node moves back
  useEffect(() => {
    if (currentNode && unlockedIds.includes(currentNode))
      setActiveNid(currentNode);
  }, [currentNode, unlockedIds]);

  const onTabKeys = (e: React.KeyboardEvent) => {
    const index = activeNid ? unlockedIds.indexOf(activeNid) : -1;
    const last = unlockedIds.length - 1;
    const targets: Record<string, string | undefined> = {
      ArrowRight: unlockedIds[index === last ? 0 : index + 1],
      ArrowLeft: unlockedIds[index <= 0 ? last : index - 1],
      Home: unlockedIds[0],
      End: unlockedIds[last],
    };
    const next = targets[e.key];
    if (!next) return;
    e.preventDefault();
    setActiveNid(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  const n = activeNid ? nodes[activeNid] : undefined;
  const isCurrent = !!activeNid && activeNid === currentNode;
  const isFree = !!activeNid && freeNodeIds.includes(activeNid);
  const required = isFree && block.free?.required === true;
  // the text of a free step suggests the ones of the background
  const formNode = (() => {
    const suggestions = activeNid ? suggestionsFor(activeNid) : null;
    if (!n || !suggestions || n.component_types.length === 0) return n;
    const [first, ...rest] = n.component_types;
    return {
      ...n,
      component_types: [
        { ...first, restrictions: { ...first.restrictions, suggestions } },
        ...rest,
      ],
    };
  })();

  const componentsMap = useMemo(() => nodesToComponentMap(nodes), [nodes]);

  if (!host) return null;

  // Outside of the body, the modal needs the same filter and the sheet theme.
  return createPortal(
    <div
      className="sheet-backdrop brightness-150"
      style={themeStyle}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="sheet-modal"
        data-block={block.id}
        role="dialog"
        aria-modal="true"
        aria-label={block.name}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sheet-modal-head">
          <Logo src={block.logo} />
          <div>
            <h2 className="sheet-modal-title">{block.name}</h2>
            <p className="sheet-modal-desc">{block.description}</p>
          </div>
          <button className="sheet-close" onClick={onClose} aria-label="Close">
            <span aria-hidden>✕</span>
          </button>
        </header>

        {hasTabs && (
          <div
            className="sheet-tabstrip"
            role="tablist"
            aria-label={`${block.name} steps`}
            onKeyDown={onTabKeys}
          >
            {unlockedIds.map((nid) => {
              const selected = nid === activeNid;
              return (
                <button
                  key={nid}
                  id={`tab-${nid}`}
                  role="tab"
                  aria-selected={selected}
                  aria-controls="sheet-tabpanel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveNid(nid)}
                  className={cx("sheet-tab", selected && "sheet-tab--active")}
                  title={nodes[nid].name}
                >
                  <span className="sheet-tab-label">{nodes[nid].name}</span>
                  {nid === currentNode && (
                    <>
                      <span className="sheet-tab-dot" aria-hidden />
                      <span className="sr-only">(current step)</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div
          id="sheet-tabpanel"
          className={cx(
            "sheet-modal-body",
            hasTabs && "sheet-modal-body--tabbed",
          )}
          role={hasTabs ? "tabpanel" : undefined}
          aria-labelledby={
            hasTabs && activeNid ? `tab-${activeNid}` : undefined
          }
        >
          {n && activeNid && (
            <section key={activeNid}>
              {!hasTabs && !repeatsBlockTitle(n.name, block.name) && (
                <h3 className="sheet-node-title">{n.name}</h3>
              )}
              <ReadOnlyContext.Provider value={readOnly}>
                <div className={cx(readOnly && "ts-readonly")}>
                  <NodeForm
                    nid={activeNid}
                    n={formNode ?? n}
                    inputs={block.inputs}
                    components={componentsMap}
                    onChange={(comp) => {
                      if (!readOnly) setNodeComp(activeNid, comp);
                    }}
                  />
                </div>
              </ReadOnlyContext.Provider>
              {block.id === "level" && <LevelNotes />}
              {errors[activeNid] && (
                <p className="sheet-field-error" role="alert">
                  {friendlyError(errors[activeNid])}
                </p>
              )}
              {isCurrent && !n.last && incompleteReason(n, componentsMap) && (
                <p className="sheet-field-error" role="status">
                  {incompleteReason(n, componentsMap)}
                </p>
              )}
              {isCurrent && n.last && needs.length > 0 && (
                <div className="sheet-step-needs" role="status">
                  <span>Fill in first:</span>
                  {needs.map((need) => (
                    <button
                      key={need.block_id}
                      type="button"
                      className="sheet-step-needs-link"
                      onClick={() => onOpenBlock(need.block_id)}
                    >
                      {need.name}
                    </button>
                  ))}
                </div>
              )}
              {(isCurrent || isFree) && error && (
                <p className="sheet-step-error" role="alert">
                  {friendlyError(error)}
                </p>
              )}
              {readOnly ? (
                <button className="btn sheet-advance" onClick={onClose}>
                  Close
                </button>
              ) : isFree ? (
                <button
                  className="btn sheet-advance"
                  onClick={() => onFree(activeNid)}
                  disabled={advancing || (required && !isFilled(n))}
                >
                  {required || isFilled(n) ? "Validate" : "Close"}
                </button>
              ) : isCurrent && !n.last ? (
                <button
                  className="btn sheet-advance"
                  onClick={onAdvance}
                  disabled={advancing || !isFilled(n) || !!incompleteReason(n, componentsMap)}
                >
                  Validate
                </button>
              ) : (
                <button
                  className="btn sheet-advance"
                  onClick={isCurrent ? onDone : onClose}
                  disabled={
                    advancing ||
                    (isCurrent && !isFilled(n)) ||
                    (isCurrent && needs.length > 0)
                  }
                >
                  {isCurrent ? "Done" : "Close"}
                </button>
              )}
            </section>
          )}
        </div>
      </div>
    </div>,
    host,
  );
}

export default function CharacterCreation({
  params,
}: {
    params: Promise<{ ruleset_id: string, character_id: string }>;
}) {
  const { ruleset_id, character_id } = React.use(params);
  const router = useRouter();
  const viewing = useContext(SheetModeContext) === "view";

  const [dashboard, setDashboard] = useState<Dashboard>({
    grafloria: {},
    blocks: [],
    theme: {},
  });
  const [nodes, setNodes] = useState<nodeList>({});
  const [currentNode, setCurrentNode] = useState<string | undefined>();
  const [currentPath, setCurrentPath] = useState<string[]>([]);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  // Why the step being edited was refused by the rules of the ruleset.
  const [stepError, setStepError] = useState<string | null>(null);
  const [forgeError, setForgeError] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  // The last step once it was validated, with the value it was validated with:
  // the sheet stops pointing at it, until it is changed.
  const [doneStep, setDoneStep] = useState<{ nid: string; comp: string } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [nodeErrors, setNodeErrors] = useState<Record<string, string>>({});
  // Values computed by the rules from the steps validated so far.
  const [derived, setDerived] = useState<Derived>({});
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [viewError, setViewError] = useState<string | null>(null);

  const staticValuesRef = useRef<StaticValueMap>({});
  const dashboardBlocksRef = useRef(dashboard.blocks);
  dashboardBlocksRef.current = dashboard.blocks;

  // A character that was already started keeps its saved static components and
  // what the rules computed for it: show them right away instead of waiting.
  useEffect(() => {
    if (!ruleset_id || !character_id || !viewing) return;
    let cancelled = false;
    readSavedCharacter(ruleset_id, character_id).then((saved) => {
      if (cancelled) return;
      if (!saved) {
        setViewError("This character could not be read.");
        return;
      }
      const next: nodeList = {};
      for (const c of saved.components) {
        const type = c.type as unknown as TypeShape;
        next[c.id] = fillNodeValue(
          {
            type_id: String((type as { type_id?: string }).type_id ?? ""),
            comp_id: c.id,
            name: c.name,
            last: false,
            next: null,
            comp: {},
            component_types: [{ ...type, name: type.name ?? type.base ?? "Value" }],
          },
          c.value,
        );
      }
      setNodes(next);
      setDerived(saved.dynamicComponents);
    });
    return () => {
      cancelled = true;
    };
  }, [ruleset_id, character_id, viewing]);

  useEffect(() => {
    if (!ruleset_id || !character_id || viewing) return;
    let cancelled = false;
    readCharacter(ruleset_id, character_id).then((loaded) => {
      if (cancelled || !loaded) return;
      staticValuesRef.current = loaded.staticValues;
      setDerived((prev) =>
        Object.keys(prev).length ? prev : loaded.dynamicComponents,
      );
      if (Object.keys(loaded.staticValues).length === 0) return;
      setNodes((prev) => {
        let changed = false;
        const next: nodeList = { ...prev };
        for (const [nid, n] of Object.entries(prev)) {
          if (
            Object.keys(n.comp).length === 0 &&
            n.comp_id in loaded.staticValues
          ) {
            next[nid] = fillNodeValue(n, loaded.staticValues[n.comp_id]);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      setCommitted((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const b of dashboardBlocksRef.current) {
          const f = b.free;
          if (f && f.template_id in loaded.staticValues && next[f.node_id] === undefined) {
            const adapted = adaptNode(f);
            if (adapted) {
              next[f.node_id] = fillNodeValue(
                adapted.node,
                loaded.staticValues[f.template_id],
              ).comp;
              changed = true;
            }
          }
        }
        return changed ? next : prev;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [ruleset_id, character_id, viewing]);
  const previewSeq = useRef(0);
  // the picture of the chosen class fills the hero block on the right (--class-art)
  const pageRef = useRef<HTMLDivElement>(null);
  const [classArt, setClassArt] = useState<string | undefined>();
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const read = () =>
      setClassArt(classArtOf(root.querySelector('article[data-block="class"]')?.textContent ?? ""));
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  // What the free steps held when they were validated (or started with). Only
  // this is sent: what is typed and not validated is dropped on close.
  const [committed, setCommitted] = useState<Record<string, node["comp"]>>({});
  // The sheet has no separate field for the name of the character: it is the
  // text of the "name" block (see NAME_BLOCK_ID).
  const nameNodeId = dashboard.blocks.find((b) => b.id === NAME_BLOCK_ID)?.free?.node_id;
  const nameOf = (c: Record<string, node["comp"]>) => {
    const comp = nameNodeId ? c[nameNodeId] : undefined;
    const text = comp ? Object.values(comp).find((v): v is string => typeof v === "string") : undefined;
    return (text ?? "").trim();
  };
  const characterName = nameOf(committed);
  const nameNodeIdRef = useRef<string | undefined>(undefined);
  nameNodeIdRef.current = nameNodeId;

  const throttledSave = useMemo(
    () =>
      createThrottledSaver<nodeList>((latestNodes) => {
        if (!ruleset_id || !character_id) return;
        const nid = nameNodeIdRef.current;
        const comp = nid ? latestNodes[nid]?.comp : undefined;
        const text = comp
          ? Object.values(comp).find((v): v is string => typeof v === "string")
          : undefined;
        return saveCharacter(ruleset_id, character_id, (text ?? "").trim(), latestNodes);
      }),
    [ruleset_id, character_id],
  );

  useEffect(() => () => throttledSave.cancel(), [throttledSave]);
  // Steps of the path validated so far (what the preview is computed from).
  const validatedRef = useRef<string[]>([]);

  const { style: themeStyle, fontImport } = useMemo(
    () => themeOverrides(dashboard.theme),
    [dashboard.theme],
  );

  useEffect(() => {
    if (!ruleset_id) return;
    let cancelled = false;
    fetchDashboard(ruleset_id)
      .then((d) => !cancelled && setDashboard(d))
      .catch((e) => {
        console.error(e);
        alert("Failed to load the sheet");
      });
    return () => {
      cancelled = true;
    };
  }, [ruleset_id]);

  useEffect(() => {
    if (!ruleset_id || viewing) return;
    let cancelled = false;
    (async () => {
      try {
        const resp = await fetch(`/api/${ruleset_id}/first_node`);
        if (!resp.ok) {
          alert("failed to fetch first node");
          return;
        }
        const adapted = adaptNode(await resp.json());
        if (cancelled) return;
        if (!adapted) {
          alert("no first node returned");
          return;
        }
        const initialNode =
          adapted.node.comp_id in staticValuesRef.current
            ? fillNodeValue(adapted.node, staticValuesRef.current[adapted.node.comp_id])
            : adapted.node;
        setNodes((prev) => ({ ...prev, [adapted.id]: initialNode }));
        setCurrentNode(adapted.id);
        setCurrentPath([adapted.id]);
      } catch (e) {
        console.error(e);
        alert("failed to fetch first node");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ruleset_id, viewing]);

  // The blocks come from the sheet config, and each one lists every component
  // it can hold (via node.comp_id)
  const blocks = useMemo<Block[]>(() => {
    const knownCompIds = new Set(
      dashboard.blocks.flatMap((b) =>
        (b.components ?? []).map((c) => String(c.id)),
      ),
    );
    const extra: Record<string, { static: boolean; id: string }[]> = {};

    currentPath.forEach((nid, i) => {
      const current = nodes[nid];
      if (!current || i === 0) return;

      const cid = String(current.comp_id);
      if (knownCompIds.has(cid)) return;

      const prevNode = nodes[currentPath[i - 1]];
      const prevCid = prevNode ? String(prevNode.comp_id) : undefined;
      if (!prevCid) return;

      const host =
        dashboard.blocks.find((b) =>
          (b.components ?? []).some((c) => String(c.id) === prevCid),
        ) ??
        dashboard.blocks.find((b) =>
          extra[b.id]?.some((c) => String(c.id) === prevCid),
        );

      if (host) {
        (extra[host.id] ??= []).push({ static: false, id: cid });
        knownCompIds.add(cid);
      } else {
        console.warn("Node component in no block of the sheet:", nid, cid);
      }
    });

    if (Object.keys(extra).length === 0) return dashboard.blocks;
    return dashboard.blocks.map((b) =>
      extra[b.id]
        ? { ...b, components: [...(b.components ?? []), ...extra[b.id]] }
        : b,
    );
  }, [dashboard.blocks, currentPath, nodes]);

  const blockOfNode = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of blocks) {
      for (const { nid } of getBlockNodes(b, nodes)) {
        map[nid] = b.id;
      }
    }
    return map;
  }, [blocks, nodes]);

  const stepDone =
    !!currentNode &&
    doneStep?.nid === currentNode &&
    doneStep.comp === JSON.stringify(nodes[currentNode]?.comp);
  const activeBlockId =
    currentNode && !stepDone ? blockOfNode[currentNode] : undefined;
  const componentMap = useMemo(() => nodesToComponentMap(nodes), [nodes]);

  // Steps of the blocks that depend on nothing (name of the player,
  // experience...): they are open from the start, outside of the path, and
  // may stay empty. Numbers start at 0.
  const freeNodeIds = useMemo(
    () =>
      dashboard.blocks.flatMap((b) => (b.free ? [b.free.node_id] : [])),
    [dashboard.blocks],
  );
  useEffect(() => {
    if (viewing) return;
    const free = dashboard.blocks.flatMap((b) => (b.free ? [b.free] : []));
    if (free.length === 0) return;
    setNodes((prev) => {
      const next = { ...prev };
      for (const f of free) {
        if (next[f.node_id]) continue;
        const adapted = adaptNode(f);
        if (!adapted) continue;
        if (f.template_id in staticValuesRef.current) {
          next[adapted.id] = fillNodeValue(
            adapted.node,
            staticValuesRef.current[f.template_id],
          );
        } else {
          const name = adapted.node.component_types[0]?.name;
          const start = FIELD_DEFAULTS[f.template_id];
          if (name && start !== undefined) adapted.node.comp = { [name]: start };
          next[adapted.id] = adapted.node;
        }
      }
      return next;
    });
    setCommitted((prev) => {
      const next = { ...prev };
      for (const f of free) {
        if (next[f.node_id] !== undefined) continue;
        const adapted = adaptNode(f);
        if (!adapted) continue;
        if (f.template_id in staticValuesRef.current) {
          next[f.node_id] = fillNodeValue(
            adapted.node,
            staticValuesRef.current[f.template_id],
          ).comp;
        } else {
          const start = FIELD_DEFAULTS[f.template_id];
          const name = adapted.node.component_types[0]?.name;
          if (name && start !== undefined) next[f.node_id] = { [name]: start };
        }
      }
      return next;
    });
  }, [dashboard.blocks, viewing]);

  // The free steps required to forge, with the name of their block.
  const requiredFree = useMemo(
    () =>
      dashboard.blocks.flatMap((b) =>
        b.free?.required || (b.free && b.id === NAME_BLOCK_ID)
          ? [{ id: b.free.node_id, name: b.name, block_id: b.id }]
          : [],
      ),
    [dashboard.blocks],
  );

  // The nodes as they are validated: the free steps hold their committed value
  // and the ones that were never validated are left out.
  const withCommitted = (base: nodeList, c: Record<string, node["comp"]>) => {
    const next: nodeList = { ...base };
    const ids: string[] = [];
    for (const fid of freeNodeIds) {
      if (c[fid] && base[fid]) {
        next[fid] = { ...base[fid], comp: c[fid] };
        ids.push(fid);
      }
    }
    return { nodes: next, ids };
  };

  // Leaving a free step without validating it drops what was typed.
  const closeModal = () => {
    const fid = modalBlock?.free?.node_id;
    if (fid && nodes[fid] && nodes[fid].comp !== committed[fid]) {
      const next = {
        ...nodes,
        [fid]: { ...nodes[fid], comp: committed[fid] ?? {} },
      };
      setNodes(next);
      throttledSave.trigger(next);
    }
    setStepError(null);
    setOpenBlock(null);
  };

  // Replaces the nodes of the path, the free steps stay.
  const setPathNodes = (pathNodes: nodeList) =>
    setNodes((prev) => {
      const next: nodeList = { ...pathNodes };
      for (const fid of freeNodeIds) if (prev[fid]) next[fid] = prev[fid];
      return next;
    });

  // Editing a step that is not the last one invalidates the steps after it:
  // they are locked again until this step is validated.
  const clearError = (nid: string) =>
    setNodeErrors((prev) => {
      if (!(nid in prev)) return prev;
      const next = { ...prev };
      delete next[nid];
      return next;
    });

  const setNodeComp = (nid: string, comp: node["comp"]) => {
    setStepError(null);
    const index = currentPath.indexOf(nid);
    if (index !== -1) validatedRef.current = currentPath.slice(0, index);
    if (index !== -1 && index < currentPath.length - 1) {
      const kept = currentPath.slice(0, index + 1);
      const next: nodeList = {};
      for (const k of kept) next[k] = nodes[k];
      for (const fid of freeNodeIds) if (nodes[fid]) next[fid] = nodes[fid];
      next[nid] = { ...nodes[nid], comp, next: null };
      setNodes(next);
      throttledSave.trigger(next);
      setCurrentPath(kept);
      setCurrentNode(nid);
      return;
    }
    const next = { ...nodes, [nid]: { ...nodes[nid], comp } };
    setNodes(next);
    throttledSave.trigger(next);
  };

  // Saves the validated steps as a draft and shows what the rules compute from
  // them. Not awaited by the steps: an answer older than the last request is
  // ignored.
  const refreshDerived = (
    validatedPath: string[],
    free: Record<string, node["comp"]> = committed,
    // the nodes to read the values from, when the state has not caught up yet
    // (a generated character sets its nodes and previews in the same tick)
    base: nodeList = nodes,
  ) => {
    validatedRef.current = validatedPath;
    const seq = ++previewSeq.current;
    const sent = withCommitted(base, free);
    previewDerived(
      ruleset_id,
      character_id,
      nameOf(free),
      [...validatedPath, ...sent.ids],
      sent.nodes,
    ).then((p) => {
      if (seq !== previewSeq.current) return;
      if ("derived" in p) {
        setDerived(p.derived);
        setPreviewError(null);
      } else {
        setPreviewError(p.error);
      }
    });
  };

  const advance = async () => {
    const current = currentNode ? nodes[currentNode] : undefined;
    if (!current || !currentNode || current.last || advancing) return;
    setAdvancing(true);
    try {
      const refused = await validateNode(ruleset_id, currentNode, nodes, currentPath);
      if (refused) {
        setStepError(refused);
        return;
      }
      setStepError(null);
      refreshDerived(currentPath.slice(0, currentPath.indexOf(currentNode) + 1));
      const ok = await getNextNode(
        ruleset_id,
        nodes,
        currentNode,
        currentPath,
        setPathNodes,
        setCurrentNode,
        setCurrentPath,
        "node_id",
        staticValuesRef.current,
      );
      if (ok) {
        clearError(currentNode);
        setOpenBlock(null);
      }
    } finally {
      setAdvancing(false);
    }
  };

  // A free step is checked when it is filled, then its modal closes. Left
  // empty, it is simply closed.
  const finishFree = async (nid: string) => {
    const n = nodes[nid];
    if (!n || advancing) return;
    if (!isFilled(n)) {
      const { [nid]: _dropped, ...rest } = committed;
      setCommitted(rest);
      setStepError(null);
      setOpenBlock(null);
      refreshDerived(validatedRef.current, rest);
      return;
    }
    setAdvancing(true);
    try {
      const refused = await validateNode(ruleset_id, nid, nodes, [nid]);
      if (refused) {
        setStepError(refused);
        return;
      }
      const next = { ...committed, [nid]: n.comp };
      setCommitted(next);
      clearError(nid);
      setStepError(null);
      setOpenBlock(null);
      refreshDerived(validatedRef.current, next);
    } finally {
      setAdvancing(false);
    }
  };

  // The last step has no next one: it is checked, then its modal closes.
  const finish = async () => {
    if (!currentNode || advancing) return;
    // some rules (hit points...) read the steps that are outside of the path
    const lacking = requiredFree.filter((r) => !committed[r.id]);
    if (lacking.length > 0) {
      setStepError(`Fill in first: ${lacking.map((r) => r.name).join(", ")}`);
      return;
    }
    setAdvancing(true);
    try {
      const sent = withCommitted(nodes, committed);
      const refused = await validateNode(
        ruleset_id,
        currentNode,
        sent.nodes,
        currentPath,
        sent.ids,
      );
      if (refused) {
        setStepError(refused);
        return;
      }
      setStepError(null);
      clearError(currentNode);
      refreshDerived(currentPath);
      setDoneStep({ nid: currentNode, comp: JSON.stringify(nodes[currentNode]?.comp) });
      setOpenBlock(null);
    } finally {
      setAdvancing(false);
    }
  };

  // The character can be forged once the path is over, every step is filled
  // and the character has a name.
  const pathDone =
    currentPath.length > 0 &&
    !!nodes[currentPath[currentPath.length - 1]]?.last;
  const missingParts: string[] = [];
  if (!pathDone) missingParts.push("validate every step");
  else if (!currentPath.every((nid) => nodes[nid] && isFilled(nodes[nid])))
    missingParts.push("fill every step");
  else if (currentPath.some((nid) => nodes[nid] && incompleteReason(nodes[nid], componentMap)))
    missingParts.push("complete every list");
  for (const r of requiredFree)
    if (!committed[r.id]) missingParts.push(`fill ${r.name}`);
  const canForge = missingParts.length === 0;

  // What is left to do before forging, as links to the place to do it.
  const todo: { key: string; label: string; go: () => void }[] = [];
  const blockNameOf = (nid: string) =>
    dashboard.blocks.find((b) => b.id === blockOfNode[nid])?.name;
  const openBlockOf = (nid?: string) => {
    const bid = nid ? blockOfNode[nid] : undefined;
    if (bid) setOpenBlock(bid);
  };
  if (!pathDone) {
    const where = currentNode ? blockNameOf(currentNode) : undefined;
    todo.push({
      key: "path",
      label: where ? `Continue: ${where}` : "Validate the steps",
      go: () => openBlockOf(currentNode),
    });
  } else {
    const loose = currentPath.find(
      (nid) =>
        nodes[nid] &&
        (!isFilled(nodes[nid]) || incompleteReason(nodes[nid], componentMap)),
    );
    if (loose) {
      const where = blockNameOf(loose) ?? nodes[loose].name;
      todo.push({ key: "loose", label: `Complete: ${where}`, go: () => openBlockOf(loose) });
    }
  }
  for (const r of requiredFree)
    if (!committed[r.id])
      todo.push({ key: r.id, label: `Remplir : ${r.name}`, go: () => setOpenBlock(r.block_id) });

  const forge = async () => {
    if (!canForge || advancing) return;
    setAdvancing(true);
    setNodeErrors({});
    setForgeError(null);
    try {
      const sent = withCommitted(nodes, committed);
      const res = await submitCharacter(
        character_id,
        ruleset_id,
        characterName.trim(),
        [...currentPath, ...sent.ids],
        sent.nodes,
      );
      router.push(`/ruleset/${ruleset_id}/character/${res.id}`);
    } catch (e) {
      console.error(e);
      if (e instanceof SubmitError && Object.keys(e.fields).length > 0) {
        setNodeErrors(e.fields);
        setForgeError(null);
      } else {
        setForgeError(e instanceof Error ? e.message : "Failed to create the character");
      }
    } finally {
      setAdvancing(false);
    }
  };

  const handleGenerateCharacter = async () => {
    if (!ruleset_id || generating || advancing) return;
    setGenerating(true);
    setStepError(null);
    setNodeErrors({});
    try {
      const resp = await fetch(`/api/${ruleset_id}/character/generate`);
      if (!resp.ok) {
        alert(`Failed to generate character (${resp.status})`);
        return;
      }
      const data: {
        node_list?: Record<string, unknown>;
        current_tree?: { node_id?: string; next?: any };
      } = await resp.json();

      const nodeValues = data.node_list ?? {};
      const path: string[] = [];
      let cursor = data.current_tree;
      while (cursor?.node_id) {
        path.push(cursor.node_id);
        cursor = cursor.next;
      }

      const withGeneratedValue = fillNodeValue;

      const nextNodes: nodeList = {};
      const nextCommitted: Record<string, node["comp"]> = { ...committed };

      for (const fid of freeNodeIds) {
        if (nodes[fid]) {
          const updated =
            fid in nodeValues
              ? withGeneratedValue(nodes[fid], nodeValues[fid])
              : nodes[fid];
          nextNodes[fid] = updated;
          if (fid in nodeValues) {
            nextCommitted[fid] = updated.comp;
          }
        }
      }

      if (path.length > 0) {
        let first = nodes[path[0]];
        if (!first) {
          const firstResp = await fetch(`/api/${ruleset_id}/first_node`);
          if (firstResp.ok) {
            const adapted = adaptNode(await firstResp.json());
            if (adapted && adapted.id === path[0]) {
              first = adapted.node;
            }
          }
        }

        if (first) {
          nextNodes[path[0]] = withGeneratedValue(first, nodeValues[path[0]]);

          const buildTree = (ids: string[]) => {
            let tree: any = undefined;
            for (let i = ids.length - 1; i >= 0; i--) {
              tree = tree ? { node_id: ids[i], next: tree } : { node_id: ids[i] };
            }
            return tree;
          };

          for (let i = 0; i < path.length - 1; i++) {
            const curId = path[i];
            const expectedNextId = path[i + 1];
            const prefix = path.slice(0, i + 1);
            const prefixValues: Record<string, unknown> = {};
            for (const nid of prefix) {
              prefixValues[nid] =
                nid in nodeValues ? nodeValues[nid] : getNodeValue(nextNodes[nid]);
            }

            let nextNodeObj = nodes[expectedNextId];
            if (!nextNodeObj) {
              const nextResp = await fetch(
                `/api/nodes/${ruleset_id}/get_next_node/${curId}`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    node_values: prefixValues,
                    current_tree: buildTree(prefix),
                  }),
                },
              );
              if (nextResp.ok) {
                const adapted = adaptNode(await nextResp.json());
                if (adapted) {
                  nextNodeObj = adapted.node;
                }
              }
            }

            if (!nextNodeObj) break;
            nextNodes[curId] = {
              ...nextNodes[curId],
              next: expectedNextId,
              last: false,
            };
            nextNodes[expectedNextId] = withGeneratedValue(
              nextNodeObj,
              nodeValues[expectedNextId],
            );
          }

          const lastId = path[path.length - 1];
          if (nextNodes[lastId]) {
            nextNodes[lastId] = { ...nextNodes[lastId], last: true, next: null };
          }
        }
      }

      setCommitted(nextCommitted);
      setNodes(nextNodes);
      throttledSave.trigger(nextNodes);
      setCurrentPath(path);
      setCurrentNode(path[path.length - 1]);
      validatedRef.current = path;
      refreshDerived(path, nextCommitted, { ...nodes, ...nextNodes });
    } catch (e) {
      console.error(e);
      alert("Failed to generate character");
    } finally {
      setGenerating(false);
    }
  };

  const modalBlock = blocks.find((b) => b.id === openBlock);
  const blockById = useMemo(
    () => new Map(blocks.map((b) => [b.id, b])),
    [blocks],
  );

  const errorEntries = Object.entries(nodeErrors).map(
    ([nid, message]): [string, string] => [nid, friendlyError(message)],
  );
  const errorsByBlock: Record<string, string[]> = {};
  for (const [nid, message] of errorEntries) {
    const bid = blockOfNode[nid];
    if (bid) (errorsByBlock[bid] ??= []).push(message);
  }

  return (
    <div
      ref={pageRef}
      className="sheet-page page-min-h"
      style={themeStyle}
    >
      {fontImport && <style>{`@import url('${fontImport}');`}</style>}

      <div className="sheet-content">

        <main id="main-content" className="sheet-main">
          {dashboard.blocks.length === 0 ? (
            <p className="sheet-empty">The ancient scrolls are loading...</p>
          ) : (
            <div className="sheet-workspace">
              <div className="sheet-board-col">
                <HeroArtContext.Provider value={classArt}>
                <HeroActionsContext.Provider
                  value={
                    viewing ? null : (
                    <>
                      <span className={cx("sheet-forge-wrap", canForge && !advancing && "is-ready")}>
                        <button
                          type="button"
                          className="btn sheet-forge-btn disabled:cursor-not-allowed disabled:opacity-40 disabled:grayscale"
                          onClick={forge}
                          disabled={!canForge || advancing}
                          title={canForge ? undefined : todo.map((t) => t.label).join(" · ")}
                        >
                          Forge Character
                        </button>
                      </span>
                      <button
                        type="button"
                        className="btn sheet-generate-btn disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={handleGenerateCharacter}
                        disabled={generating || advancing}
                      >
                        {generating ? "Generating..." : "Generate"}
                      </button>
                    </>
                    )
                  }
                >
                {renderDashboard(dashboard.grafloria, dashboard.blocks, (block) => (
                  <BlockCard
                    block={blockById.get(block.id) ?? block}
                    nodes={nodes}
                    derived={derived}
                    active={!viewing && !canForge && block.id === activeBlockId}
                    readOnly={viewing}
                    errors={errorsByBlock[block.id] ?? []}
                    onOpen={() => {
                      setStepError(null);
                      setOpenBlock(block.id);
                    }}
                  />
                ))}
                </HeroActionsContext.Provider>
                </HeroArtContext.Provider>
              </div>
              {/* Summary on the right: switched off for now.
              <CharacterPanel
                blocks={blocks}
                nodes={nodes}
                derived={derived}
                currentPath={currentPath}
                characterName={characterName}
                onOpen={(id) => {
                  setStepError(null);
                  setOpenBlock(id);
                }}
              />
              */}
            </div>
          )}

          {viewError && (
            <div className="sheet-errors" role="alert">
              <p className="sheet-errors-title">{viewError}</p>
            </div>
          )}

          {previewError && (
            <div className="sheet-errors" role="alert">
              <p className="sheet-errors-title">The computed blocks could not be updated</p>
              <ul>
                <li>
                  <span>{friendlyError(previewError)}</span>
                </li>
              </ul>
            </div>
          )}

          {forgeError && (
            <div className="sheet-errors" role="alert">
              <p className="sheet-errors-title">The forge failed</p>
              <ul>
                <li>
                  <span>{friendlyError(forgeError)}</span>
                </li>
              </ul>
            </div>
          )}

          {errorEntries.length > 0 && (
            <div className="sheet-errors" role="alert">
              <p className="sheet-errors-title">The forge was refused</p>
              <ul>
                {errorEntries.map(([nid, message]) => {
                  const block = blockById.get(blockOfNode[nid]);
                  return (
                    <li key={nid}>
                      {block && (
                        <button type="button" onClick={() => setOpenBlock(block.id)}>
                          {block.name}
                        </button>
                      )}
                      <span>{message}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

        </main>
      </div>

      {modalBlock && (
        <BlockModal
          key={modalBlock.id}
          block={modalBlock}
          nodes={nodes}
          currentNode={currentNode}
          setNodeComp={setNodeComp}
          onClose={closeModal}
          onAdvance={advance}
          onDone={finish}
          freeNodeIds={freeNodeIds}
          onFree={finishFree}
          suggestionsFor={(nid) =>
            fieldSuggestions(nodes, currentPath, nodes[nid]?.comp_id ?? "")
          }
          error={stepError}
          advancing={advancing}
          needs={requiredFree.filter((r) => !committed[r.id])}
          onOpenBlock={(id) => {
            closeModal();
            setOpenBlock(id);
          }}
          themeStyle={themeStyle}
          errors={nodeErrors}
          readOnly={viewing}
        />
      )}
    </div>
  );
}
