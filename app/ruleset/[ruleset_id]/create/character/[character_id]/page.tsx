"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useParams, useRouter } from "next/navigation";
import { TypeComponents } from "@/components/TypedSetters/utils";
import { ValueText } from "@/components/TypedShower/ValueText";
import { useTypes } from "@/components/TypedSetters/type_cache";
import { toInterface } from "@/components/TypedSetters/to_interface";
import { node, nodeList, adaptNode } from "./node_type";
import { SubmitError, submitCharacter } from "./submit";
import { getNextNode } from "./get_next_node";
import {
  Block,
  Dashboard,
  fetchDashboard,
  renderDashboard,
  themeOverrides,
} from "./dashboard";
import type { LucideIcon } from "lucide-react";
import { DEFAULT_ICONS, ICON_LIBRARY } from "@/components/TypedSetters/choosers/icons";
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
type SubType = { type: string; metadata: Metadata };
type Field = { key: string; value: unknown; typed: boolean; sub?: SubType };

const NUMBER_TYPES = new Set(["number", "int", "integer", "float"]);

const FIELD_LABELS: Record<string, string> = {
  level: "Niveau",
  class: "Classe",
  subclass: "Sous-classe",
  race: "Race",
  subrace: "Sous-race",
};

const fieldLabel = (key: string) => FIELD_LABELS[key.toLowerCase()] ?? key;

function useRulesetId() {
  const params = useParams<{ ruleset_id?: string; id?: string }>();
  return params?.ruleset_id ?? params?.id;
}

function useDictionaryFields(metadata: Metadata, value: unknown): Field[] {
  const rulesetId = useRulesetId();
  const iface = metadata?.interface;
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
    .map((key) => {
      const fieldType = types[key];
      const sub = fieldType ? toInterface(fieldType, key, fieldType.id) : undefined;
      return { key, value: dict[key], typed, sub };
    });
}

function useListItems(metadata: Metadata, value: unknown) {
  const rulesetId = useRulesetId();
  const declared = metadata?.nested as SubType | undefined;
  const itemTypeId =
    !declared && typeof metadata?.item_type === "string" ? metadata.item_type : undefined;
  const { types } = useTypes(
    itemTypeId ? rulesetId : undefined,
    itemTypeId ? { item: itemTypeId } : {},
  );
  const itemType = types.item;
  const nested: SubType | undefined =
    declared ??
    (itemType ? toInterface(itemType, itemType.name ?? itemType.base, itemType.id) : undefined);

  const items = (Array.isArray(value) ? value : [])
    .map((item, i) => ({ key: String(i), value: item as unknown }))
    .filter(({ value: item }) => hasValue(item));

  return { nested, items };
}

function Joined({ items }: { items: { key: string; content: React.ReactNode }[] }) {
  if (items.length === 0) return <>—</>;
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
    <CardValue type={field.sub.type} metadata={field.sub.metadata} value={field.value} />
  ) : (
    <PlainValue type={field.sub.type} metadata={field.sub.metadata} value={field.value} />
  );
}

function PlainValue({ type, metadata, value }: { type: string; metadata: Metadata; value: unknown }) {
  if (type === "dictionary") return <PlainDictionary metadata={metadata} value={value} />;
  if (type === "list") return <PlainList metadata={metadata} value={value} />;
  return <ValueText type={type} metadata={metadata} value={value} />;
}

function PlainDictionary({ metadata, value }: { metadata: Metadata; value: unknown }) {
  const fields = useDictionaryFields(metadata, value);
  return (
    <Joined items={fields.map((field) => ({ key: field.key, content: <FieldValue field={field} /> }))} />
  );
}

function PlainList({ metadata, value }: { metadata: Metadata; value: unknown }) {
  const { nested, items } = useListItems(metadata, value);
  return (
    <Joined
      items={items.map(({ key, value: item }) => ({
        key,
        content: nested ? (
          <PlainValue type={nested.type} metadata={nested.metadata} value={item} />
        ) : (
          fmt(item)
        ),
      }))}
    />
  );
}

function isStatValue(type: string, value: unknown) {
  if (type !== "dictionary" && type !== "list") return false;
  const values = Array.isArray(value)
    ? value
    : value && typeof value === "object"
      ? Object.values(value)
      : [];
  const filled = values.filter(hasValue);
  return filled.length >= 2 && filled.every((v) => typeof v === "number");
}

function CardStats({ type, metadata, value }: { type: string; metadata: Metadata; value: unknown }) {
  const list = Array.isArray(value) ? value : [];
  const dict =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const iface = metadata?.interface;
  const keys =
    type === "list"
      ? list.map((_, i) => String(i + 1))
      : iface && typeof iface === "object"
        ? Object.keys(iface)
        : Object.keys(dict);

  return (
    <ul className="sv-stats">
      {keys.map((key, i) => {
        const score = type === "list" ? list[i] : dict[key];
        return (
          <li key={key} className="sv-stat">
            <span className="sv-stat-label">{fieldLabel(key)}</span>
            <span className={hasValue(score) ? "sv-stat-score" : "sv-stat-score sv-stat-score--empty"}>
              {hasValue(score) ? String(score) : "—"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function CardValue({ type, metadata, value }: { type: string; metadata: Metadata; value: unknown }) {
  if (!hasValue(value)) return <span className="sv-empty">—</span>;
  if (NUMBER_TYPES.has(type) || typeof value === "number") {
    return <span className="sv-number">{String(value)}</span>;
  }
  if (isStatValue(type, value)) return <CardStats type={type} metadata={metadata} value={value} />;
  if (type === "dictionary") return <CardDictionary metadata={metadata} value={value} />;
  if (type === "list") return <CardList metadata={metadata} value={value} />;
  return (
    <span className="sv-text">
      <ValueText type={type} metadata={metadata} value={value} />
    </span>
  );
}

function CardDictionary({ metadata, value }: { metadata: Metadata; value: unknown }) {
  const fields = useDictionaryFields(metadata, value);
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

function CardList({ metadata, value }: { metadata: Metadata; value: unknown }) {
  const { nested, items } = useListItems(metadata, value);
  if (items.length === 0) return <span className="sv-empty">—</span>;
  if (items.length === 1 && nested) {
    return <CardValue type={nested.type} metadata={nested.metadata} value={items[0].value} />;
  }
  return (
    <ul className="sv-list">
      {items.map(({ key, value: item }) => (
        <li key={key}>
          {nested ? (
            <PlainValue type={nested.type} metadata={nested.metadata} value={item} />
          ) : (
            fmt(item)
          )}
        </li>
      ))}
    </ul>
  );
}

function NodeValue({ n }: { n: node; stacked?: boolean }) {
  const types = n.component_types ?? [];
  if (types.length === 1) {
    const t = types[0];
    return <PlainValue type={t.type} metadata={t.metadata} value={n.comp[t.name]} />;
  }
  return <>{fmt(n.comp)}</>;
}

function isStatNode(n: node) {
  const types = n.component_types ?? [];
  return types.length === 1 && isStatValue(types[0].type, n.comp[types[0].name]);
}

function CardNodeValue({ n }: { n: node }) {
  const types = n.component_types ?? [];
  if (types.length === 1) {
    const t = types[0];
    return <CardValue type={t.type} metadata={t.metadata} value={n.comp[t.name]} />;
  }
  return isFilled(n) ? <span className="sv-text">{fmt(n.comp)}</span> : <span className="sv-empty">—</span>;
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

function requiredCount(metadata: Metadata): number | undefined {
  const size = metadata?.size ?? metadata?.min_length;
  return typeof size === "number" && size > 0 ? size : undefined;
}

function incompleteReason(n: node): string | null {
  for (const t of n.component_types ?? []) {
    if (t.type !== "list") continue;
    const required = requiredCount(t.metadata);
    if (!required) continue;
    const value = n.comp[t.name];
    const filled = Array.isArray(value) ? value.filter(hasValue).length : 0;
    if (filled < required) {
      return `${required} choix attendus, ${filled} rempli${filled > 1 ? "s" : ""}.`;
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

function BlockCard({
  block,
  nodes,
  active,
  errors,
  onOpen,
}: {
  block: Block;
  nodes: nodeList;
  active: boolean;
  errors: string[];
  onOpen: () => void;
}) {
  const loaded = getBlockNodes(block, nodes);
  const unlocked = loaded.length > 0;

  const filled = loaded.filter(({ node: n }) => isFilled(n)).length;
  // A block with a single component/node only shows its value: the node name
  // would just repeat the title.
  const single = block.components.length === 1 && loaded.length === 1;
  const statNode = loaded.length === 1 && isStatNode(loaded[0].node);
  const display = (single || statNode) && block.variant !== "bar";

  return (
    <article
      className={cx(
        "sheet-panel sheet-block",
        block.variant && `sheet-block--${block.variant}`,
        unlocked ? "sheet-unlock" : "sheet-block--locked",
        active && "sheet-active",
        display && "sheet-block--display",
        errors.length > 0 && "sheet-block--error",
      )}
    >
      <div className="sheet-block-head">
        <Logo src={block.logo} />
        <div className="sheet-block-text">
          <h3 className="sheet-block-title">{block.name}</h3>
          {unlocked && block.description && (
            <p className="sheet-block-desc">{block.description}</p>
          )}
        </div>
        {unlocked && !display && !single && (
          <span className="sheet-block-count">
            {filled}/{loaded.length}
          </span>
        )}
      </div>

      {errors.length > 0 && (
        <span className="sheet-block-error" title={errors.join("\n")}>
          <span aria-hidden>!</span>
          <span className="sr-only">Erreur : {errors.join(" ")}</span>
        </span>
      )}

      {unlocked ? (
        <>
          {display ? (
            <div className="sheet-display">
              <CardNodeValue n={loaded[0].node} />
            </div>
          ) : (
            <ul className="sheet-rows">
              {loaded.map(({ nid, node: n }) => (
                <li key={nid} className="sheet-row">
                  {!single && (
                    <span className="sheet-row-name">{n.name}</span>
                  )}
                  <span
                    className={cx(
                      "sheet-row-val",
                      single && "sheet-row-val--wrap",
                      !isFilled(n) && "sheet-row-val--empty",
                    )}
                  >
                    <NodeValue n={n} stacked={single} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <button
            className="sheet-block-open"
            onClick={onOpen}
            aria-label={`Edit ${block.name}`}
          />
        </>
      ) : (
        <>
          <span className="sheet-seal" aria-hidden />
          <span className="sr-only">Locked</span>
        </>
      )}
    </article>
  );
}

const STAT_ORDER = ["FOR", "DEX", "CON", "INT", "SAG", "CHA"];

const STAT_ABBR: Record<string, string> = {
  strength: "FOR",
  force: "FOR",
  str: "FOR",
  for: "FOR",
  dexterity: "DEX",
  dextérité: "DEX",
  dexterite: "DEX",
  dex: "DEX",
  constitution: "CON",
  con: "CON",
  intelligence: "INT",
  int: "INT",
  wisdom: "SAG",
  sagesse: "SAG",
  wis: "SAG",
  sag: "SAG",
  charisma: "CHA",
  charisme: "CHA",
  cha: "CHA",
};

const BADGES = [
  { id: "proficiency", label: "Maîtrise" },
  { id: "hp", label: "PV" },
  { id: "armor", label: "CA" },
  { id: "initiative", label: "Init." },
  { id: "speed", label: "Vitesse" },
];

function rawValue(n: node): unknown {
  const types = n.component_types ?? [];
  return types.length === 1 ? n.comp[types[0].name] : n.comp;
}

function readStats(rows: { node: node }[]): Record<string, unknown> {
  const stats: Record<string, unknown> = {};
  for (const { node: n } of rows) {
    const value = rawValue(n);
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    for (const [key, v] of Object.entries(value)) {
      const abbr = STAT_ABBR[key.trim().toLowerCase()];
      if (abbr && stats[abbr] === undefined) stats[abbr] = v;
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

function CharacterPanel({
  blocks,
  nodes,
  currentPath,
  characterName,
  onOpen,
}: {
  blocks: Block[];
  nodes: nodeList;
  currentPath: string[];
  characterName: string;
  onOpen: (blockId: string) => void;
}) {
  const stepOf = new Map(currentPath.map((nid, i) => [nid, i]));
  const byId = new Map(blocks.map((b) => [b.id, b]));

  const rowsOf = (block?: Block) =>
    block
      ? getBlockNodes(block, nodes)
          .filter(({ nid }) => stepOf.has(nid))
          .sort((a, b) => stepOf.get(a.nid)! - stepOf.get(b.nid)!)
      : [];

  const race = rowsOf(byId.get("race"))[0];
  const level = rowsOf(byId.get("level"))[0];
  const klass = rowsOf(byId.get("class"))[0];
  const statRows = rowsOf(byId.get("abilities"));
  const stats = readStats(statRows);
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
        {characterName.trim() || "Sans nom"}
      </h2>
      <p className={race ? "hero-line" : "hero-line hero-empty"}>
        {race ? <NodeValue n={race.node} /> : "Race à choisir"}
      </p>
      <p className={level || klass ? "hero-line" : "hero-line hero-empty"}>
        {level && (
          <>
            Niveau <NodeValue n={level.node} />{" "}
          </>
        )}
        {klass ? (
          <span ref={classRef}>
            <NodeValue n={klass.node} />
          </span>
        ) : (
          !level && "Classe à choisir"
        )}
      </p>

      <button
        type="button"
        className="hero-stats"
        onClick={() => onOpen("abilities")}
        disabled={statRows.length === 0}
        title="Modifier les caractéristiques"
      >
        <span className="sr-only">Caractéristiques :</span>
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
        {filled}/{currentPath.length} étapes remplies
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
            <span>Autres</span>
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

function NodeForm({
  nid,
  n,
  inputs,
  onChange,
}: {
  nid: string;
  n: node;
  inputs?: Record<string, unknown>;
  onChange: (comp: node["comp"]) => void;
}) {
  return (
    <>
      {n.component_types.map((type, i) => {
        const Component = TypeComponents[type.type];
        const field = inputs ? { ...type, metadata: { ...type.metadata, ...inputs } } : type;
        return (
          <div key={`${nid}-${i}-${type.name}`} className="sheet-field">
            {type.name !== type.type && <div className="sheet-field-label">{type.name}</div>}
            <div className="sheet-field-body">
              {Component ? (
                <Component
                  component={n.comp}
                  setter={onChange}
                  type_interface={field}
                />
              ) : (
                <p className="text-sm italic">
                  Unsupported type: {String(type.type)}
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
function BlockModal({
  block,
  nodes,
  currentNode,
  setNodeComp,
  onClose,
  onAdvance,
  advancing,
  themeStyle,
  errors,
  onConfirm,
}: {
  block: Block;
  nodes: nodeList;
  currentNode?: string;
  themeStyle: React.CSSProperties;
  setNodeComp: (nid: string, comp: node["comp"]) => void;
  onClose: () => void;
  onAdvance: () => void;
  advancing: boolean;
  errors: Record<string, string>;
  onConfirm: (nid: string) => void;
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
              {!hasTabs && <h3 className="sheet-node-title">{n.name}</h3>}
              <NodeForm
                nid={activeNid}
                n={n}
                inputs={block.inputs}
                onChange={(comp) => setNodeComp(activeNid, comp)}
              />
              {errors[activeNid] && (
                <p className="sheet-field-error" role="alert">
                  {errors[activeNid]}
                </p>
              )}
              {isCurrent && !n.last && incompleteReason(n) && (
                <p className="sheet-field-error" role="status">
                  {incompleteReason(n)}
                </p>
              )}
              {isCurrent && !n.last ? (
                <button
                  className="btn sheet-advance"
                  onClick={onAdvance}
                  disabled={advancing || !isFilled(n) || !!incompleteReason(n)}
                >
                  Validate
                </button>
              ) : (
                <button
                  className="btn sheet-advance"
                  onClick={() => {
                    if (isCurrent) onConfirm(activeNid);
                    onClose();
                  }}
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

  const [dashboard, setDashboard] = useState<Dashboard>({
    grafloria: {},
    blocks: [],
    theme: {},
  });
  const [nodes, setNodes] = useState<nodeList>({});
  const [currentNode, setCurrentNode] = useState<string | undefined>();
  const [currentPath, setCurrentPath] = useState<string[]>([]);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [characterName, setCharacterName] = useState("");
  const [nodeErrors, setNodeErrors] = useState<Record<string, string>>({});
  const nameRef = useRef<HTMLInputElement>(null);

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
    if (!ruleset_id) return;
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
        setNodes({ [adapted.id]: adapted.node });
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
  }, [ruleset_id]);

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

  const activeBlockId = currentNode ? blockOfNode[currentNode] : undefined;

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
    const index = currentPath.indexOf(nid);
    if (index !== -1 && index < currentPath.length - 1) {
      const kept = currentPath.slice(0, index + 1);
      setNodes((prev) => {
        const next: nodeList = {};
        for (const k of kept) next[k] = prev[k];
        next[nid] = { ...prev[nid], comp, next: null };
        return next;
      });
      setCurrentPath(kept);
      setCurrentNode(nid);
      return;
    }
    setNodes((prev) => ({ ...prev, [nid]: { ...prev[nid], comp } }));
  };

  const advance = async () => {
    const current = currentNode ? nodes[currentNode] : undefined;
    if (!current || !currentNode || current.last || advancing) return;
    setAdvancing(true);
    try {
      const ok = await getNextNode(
        ruleset_id,
        nodes,
        currentNode,
        currentPath,
        setNodes,
        setCurrentNode,
        setCurrentPath,
      );
      if (ok) {
        clearError(currentNode);
        setOpenBlock(null);
      }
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
  else if (currentPath.some((nid) => nodes[nid] && incompleteReason(nodes[nid])))
    missingParts.push("complete every list");
  if (!characterName.trim()) missingParts.push("name your character");
  const canForge = missingParts.length === 0;

  const forge = async () => {
    if (!canForge || advancing) return;
    setAdvancing(true);
    setNodeErrors({});
    try {
      const res = await submitCharacter(
        character_id,
        ruleset_id,
        characterName.trim(),
        currentPath,
        nodes,
      );
      router.push(`/characters/${res.id}`);
    } catch (e) {
      console.error(e);
      if (e instanceof SubmitError && Object.keys(e.fields).length > 0) {
        setNodeErrors(e.fields);
      } else {
        alert(e instanceof Error ? e.message : "Failed to create the character");
      }
    } finally {
      setAdvancing(false);
    }
  };

  const modalBlock = blocks.find((b) => b.id === openBlock);
  const blockById = useMemo(
    () => new Map(blocks.map((b) => [b.id, b])),
    [blocks],
  );

  const errorEntries = Object.entries(nodeErrors);
  const errorsByBlock: Record<string, string[]> = {};
  for (const [nid, message] of errorEntries) {
    const bid = blockOfNode[nid];
    if (bid) (errorsByBlock[bid] ??= []).push(message);
  }

  return (
    <div className="sheet-page page-min-h" style={themeStyle}>
      {fontImport && <style>{`@import url('${fontImport}');`}</style>}

      <div className="sheet-content">
        <header className="sheet-header">
          <div className="sheet-ornament" aria-hidden>
            <span>◆</span>
          </div>
          <h1 className="sheet-title">Character Sheet</h1>
          <label className="mt-4 flex items-center justify-center gap-3">
            <span className="sheet-field-label">Character name</span>
            <input
              ref={nameRef}
              type="text"
              value={characterName}
              maxLength={64}
              placeholder="Name your character"
              onChange={(e) => setCharacterName(e.target.value)}
              className="w-64 rounded-sm border border-current/40 bg-transparent px-3 py-1 text-center"
            />
          </label>
        </header>

        <main id="main-content" className="sheet-main">
          {dashboard.blocks.length === 0 ? (
            <p className="sheet-empty">The ancient scrolls are loading...</p>
          ) : (
            <div className="sheet-workspace">
              <div className="sheet-board-col">
                {renderDashboard(dashboard.grafloria, dashboard.blocks, (block) => (
                  <BlockCard
                    block={blockById.get(block.id) ?? block}
                    nodes={nodes}
                    active={block.id === activeBlockId}
                    errors={errorsByBlock[block.id] ?? []}
                    onOpen={() => setOpenBlock(block.id)}
                  />
                ))}
              </div>
              <CharacterPanel
                blocks={blocks}
                nodes={nodes}
                currentPath={currentPath}
                characterName={characterName}
                onOpen={setOpenBlock}
              />
            </div>
          )}

          {errorEntries.length > 0 && (
            <div className="sheet-errors" role="alert">
              <p className="sheet-errors-title">La forge a été refusée</p>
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

          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              className="btn sheet-advance disabled:cursor-not-allowed disabled:opacity-40 disabled:grayscale"
              onClick={forge}
              disabled={!canForge || advancing}
              title={
                canForge ? undefined : `To forge: ${missingParts.join(", ")}`
              }
            >
              Forge Character
            </button>
            {!canForge && blocks.length > 0 && (
              <p className="text-sm opacity-70">
                To forge: {missingParts.join(", ")}
              </p>
            )}
          </div>
        </main>
      </div>

      {modalBlock && (
        <BlockModal
          key={modalBlock.id}
          block={modalBlock}
          nodes={nodes}
          currentNode={currentNode}
          setNodeComp={setNodeComp}
          onClose={() => setOpenBlock(null)}
          onAdvance={advance}
          advancing={advancing}
          themeStyle={themeStyle}
          errors={nodeErrors}
          onConfirm={clearError}
        />
      )}
    </div>
  );
}