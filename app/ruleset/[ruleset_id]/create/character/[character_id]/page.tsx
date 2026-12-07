"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { TypeComponents } from "@/components/TypedSetters/utils";
import { ValueText } from "@/components/TypedShower/ValueText";
import { type as TypeShape } from "@/components/TypedSetters/typed_setter.type";
import { node, nodeList, adaptNode, nodesToComponentMap } from "./node_type";
import { submitCharacter } from "./submit";
import { Derived, previewDerived } from "./preview";
import { FIELD_DEFAULTS, fieldSuggestions } from "./field_defaults";
import { validateNode } from "./validate_node";
import { getNextNode } from "./get_next_node";
import {
  Block,
  Dashboard,
  fetchDashboard,
  renderDashboard,
  themeOverrides,
} from "./dashboard";
import "./sheet.css";

const IMAGE_SRC = /^(https?:|\/|data:)/;

const cx = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(" ");

function fmt(v: unknown): string {
  if (v === undefined || v === null || v === "") return "—";
  if (Array.isArray(v)) return v.map(fmt).join(", ");
  if (typeof v === "object") {
    return Object.entries(v)
      .map(([key, value]) => `${key}: ${fmt(value)}`)
      .join(", ");
  }
  return String(v);
}


function NodeValue({ n, stacked }: { n: node; stacked?: boolean }) {
  const types = n.component_types ?? [];
  if (types.length === 1) {
    const t = types[0];
    return (
      <ValueText
        type={t.base}
        metadata={t.restrictions}
        options={t.options}
        item={t.item}
        value={n.comp[t.name ?? t.base ?? "Value"]}
        stacked={stacked}
      />
    );
  }
  return <>{fmt(n.comp)}</>;
}

// A dictionary or a list takes one line per field / item in its block, even
// when the block holds several values (otherwise "Force: 15, Dextérité: 14…"
// is cut on a single line).
function isCollection(n: node): boolean {
  const base = n.component_types?.[0]?.base;
  return base === "dictionary" || base === "list";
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

function BlockCard({
  block,
  nodes,
  derived,
  active,
  onOpen,
}: {
  block: Block;
  nodes: nodeList;
  derived: Derived;
  active: boolean;
  onOpen: () => void;
}) {
  const loaded = getBlockNodes(block, nodes);
  const derivedRows = getDerivedRows(block, derived);
  const unlocked = loaded.length > 0 || derivedRows.length > 0;

  const filled = loaded.filter(({ node: n }) => isFilled(n)).length;
  // A block with a single component/node only shows its value: the node name
  // would just repeat the title.
  const single =
    block.components.length === 1 && loaded.length + derivedRows.length === 1;

  return (
    <article
      className={cx(
        "sheet-panel sheet-block",
        block.variant && `sheet-block--${block.variant}`,
        block.optional && "sheet-block--optional",
        unlocked ? "sheet-unlock" : "sheet-block--locked",
        active && "sheet-active",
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
        {loaded.length > 0 && !single && (
          <span className="sheet-block-count">
            {filled}/{loaded.length}
          </span>
        )}
      </div>

      {unlocked ? (
        <>
          <ul className="sheet-rows">
            {loaded.map(({ nid, node: n }) => (
              <li key={nid} className="sheet-row">
                {!single && (
                  <span className="sheet-row-name">{n.name}</span>
                )}
                <span
                  className={cx(
                    "sheet-row-val",
                    (single || isCollection(n)) && "sheet-row-val--wrap",
                    !isFilled(n) && "sheet-row-val--empty",
                  )}
                >
                  <NodeValue n={n} stacked={single || isCollection(n)} />
                </span>
              </li>
            ))}
            {derivedRows.map((row) => (
              <li key={row.id} className="sheet-row sheet-row--derived">
                {!single && <span className="sheet-row-name">{row.name}</span>}
                <span className={cx("sheet-row-val", single && "sheet-row-val--wrap")}>
                  <ValueText
                    type={row.type.base ?? "string"}
                    metadata={row.type.restrictions}
                    options={row.type.options}
                    item={row.type.item}
                    value={row.value}
                    stacked={single}
                  />
                </span>
              </li>
            ))}
          </ul>
          {loaded.length > 0 && (
            <button
              className="sheet-block-open"
              onClick={onOpen}
              aria-label={`Edit ${block.name}`}
            />
          )}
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
                n={formNode ?? n}
                inputs={block.inputs}
                components={componentsMap}
                onChange={(comp) => setNodeComp(activeNid, comp)}
              />
              {isCurrent && n.last && needs.length > 0 && (
                <div className="sheet-step-needs" role="status">
                  <span>À remplir d&apos;abord :</span>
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
                  {error}
                </p>
              )}
              {isFree ? (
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
                  disabled={advancing || !isFilled(n)}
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
  const [advancing, setAdvancing] = useState(false);
  const [characterName, setCharacterName] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  // Values computed by the rules from the steps validated so far.
  const [derived, setDerived] = useState<Derived>({});
  const previewSeq = useRef(0);
  // What the free steps held when they were validated (or started with). Only
  // this is sent: what is typed and not validated is dropped on close.
  const [committed, setCommitted] = useState<Record<string, node["comp"]>>({});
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
        setNodes((prev) => ({ ...prev, [adapted.id]: adapted.node }));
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

  // Steps of the blocks that depend on nothing (name of the player,
  // experience...): they are open from the start, outside of the path, and
  // may stay empty. Numbers start at 0.
  const freeNodeIds = useMemo(
    () =>
      dashboard.blocks.flatMap((b) => (b.free ? [b.free.node_id] : [])),
    [dashboard.blocks],
  );
  useEffect(() => {
    const free = dashboard.blocks.flatMap((b) => (b.free ? [b.free] : []));
    if (free.length === 0) return;
    setNodes((prev) => {
      const next = { ...prev };
      for (const f of free) {
        if (next[f.node_id]) continue;
        const adapted = adaptNode(f);
        if (!adapted) continue;
        const name = adapted.node.component_types[0]?.name;
        const start = FIELD_DEFAULTS[f.template_id];
        if (name && start !== undefined) adapted.node.comp = { [name]: start };
        next[adapted.id] = adapted.node;
      }
      return next;
    });
    setCommitted((prev) => {
      const next = { ...prev };
      for (const f of free) {
        const start = FIELD_DEFAULTS[f.template_id];
        const name = adaptNode(f)?.node.component_types[0]?.name;
        if (next[f.node_id] === undefined && name && start !== undefined)
          next[f.node_id] = { [name]: start };
      }
      return next;
    });
  }, [dashboard.blocks]);

  // The free steps required to forge, with the name of their block.
  const requiredFree = useMemo(
    () =>
      dashboard.blocks.flatMap((b) =>
        b.free?.required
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
      setNodes((prev) => ({
        ...prev,
        [fid]: { ...prev[fid], comp: committed[fid] ?? {} },
      }));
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
  const setNodeComp = (nid: string, comp: node["comp"]) => {
    setStepError(null);
    const index = currentPath.indexOf(nid);
    if (index !== -1) validatedRef.current = currentPath.slice(0, index);
    if (index !== -1 && index < currentPath.length - 1) {
      const kept = currentPath.slice(0, index + 1);
      setNodes((prev) => {
        const next: nodeList = {};
        for (const k of kept) next[k] = prev[k];
        for (const fid of freeNodeIds) if (prev[fid]) next[fid] = prev[fid];
        next[nid] = { ...prev[nid], comp, next: null };
        return next;
      });
      setCurrentPath(kept);
      setCurrentNode(nid);
      return;
    }
    setNodes((prev) => ({ ...prev, [nid]: { ...prev[nid], comp } }));
  };

  // Saves the validated steps as a draft and shows what the rules compute from
  // them. Not awaited by the steps: an answer older than the last request is
  // ignored.
  const refreshDerived = (
    validatedPath: string[],
    free: Record<string, node["comp"]> = committed,
  ) => {
    validatedRef.current = validatedPath;
    const seq = ++previewSeq.current;
    const sent = withCommitted(nodes, free);
    previewDerived(
      ruleset_id,
      character_id,
      characterName.trim(),
      [...validatedPath, ...sent.ids],
      sent.nodes,
    ).then((d) => {
      if (d && seq === previewSeq.current) setDerived(d);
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
      );
      // The next step is unlocked, but it is up to the user to open it.
      if (ok) setOpenBlock(null);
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
      setStepError(`Fill first: ${lacking.map((r) => r.name).join(", ")}`);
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
      refreshDerived(currentPath);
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
  for (const r of requiredFree)
    if (!committed[r.id]) missingParts.push(`fill ${r.name}`);
  if (!characterName.trim()) missingParts.push("name your character");
  const canForge = missingParts.length === 0;

  const forge = async () => {
    if (!canForge || advancing) return;
    setAdvancing(true);
    try {
      const sent = withCommitted(nodes, committed);
      const res = await submitCharacter(
        character_id,
        ruleset_id,
        characterName.trim(),
        [...currentPath, ...sent.ids],
        sent.nodes,
      );
      router.push(`/characters/${res.id}`);
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : "Failed to create the character");
    } finally {
      setAdvancing(false);
    }
  };

  const modalBlock = blocks.find((b) => b.id === openBlock);
  const blockById = useMemo(
    () => new Map(blocks.map((b) => [b.id, b])),
    [blocks],
  );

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
            // The grid only reads its widgets when it mounts: it gets the
            // blocks of the config, and each card looks up its current content.
            renderDashboard(dashboard.grafloria, dashboard.blocks, (block) => (
              <BlockCard
                block={blockById.get(block.id) ?? block}
                nodes={nodes}
                derived={derived}
                active={block.id === activeBlockId}
                onOpen={() => {
                  setStepError(null);
                  setOpenBlock(block.id);
                }}
              />
            ))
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
        />
      )}
    </div>
  );
}
