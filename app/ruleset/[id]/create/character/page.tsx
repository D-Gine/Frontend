"use client";
import { TypeComponents } from "@/components/TypedSetters/utils";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { node, nodeList, adaptNode } from "./node_type";
import { submitCharacter } from "./submit";
import { getNextNode } from "./get_next_node";
import { useRouter } from "next/navigation";
import { Block, Dashboard, fetchDashboard, renderDashboard, resolveTheme } from "./dashboard";

/* ---------- Helpers ---------- */
function nodeValue(n: node) {
  const t = n.component_types ?? [];
  return t.length === 1 ? n.comp[t[0].name] : n.comp;
}
function fmt(v: any): string {
  if (v === undefined || v === null || v === "") return "—";
  if (Array.isArray(v)) return v.map(fmt).join(", ");
  if (typeof v === "object")
    return Object.entries(v).map(([k, x]) => `${k}: ${fmt(x)}`).join(", ");
  return String(v);
}
function isFilled(n: node) {
  return Object.values(n.comp).some((v) => v !== undefined && v !== "");
}

/* ---------- Logo (emoji or image) ---------- */
function Logo({ src }: { src: string }) {
  if (!src) return null;
  if (/^(https?:|\/|data:)/.test(src)) {
    return React.createElement("img", { src, alt: "", className: "dnd-logo" });
  }
  return React.createElement("span", { className: "dnd-logo dnd-logo--emoji" }, src);
}

/* ---------- Block Card ---------- */
function BlockCard({
  block, nodes, active, onOpen,
}: {
  block: Block; nodes: nodeList; active: boolean; onOpen: () => void;
}) {
  const loaded = block.nodes.filter((nid) => nodes[nid]);
  const unlocked = loaded.length > 0;
  const filled = loaded.filter((nid) => isFilled(nodes[nid])).length;

  return (
    <button
      disabled={!unlocked}
      onClick={onOpen}
      className={`dnd-panel dnd-block ${unlocked ? "dnd-unlock" : "dnd-locked"} ${active ? "dnd-active" : ""}`}
    >
      <div className="dnd-block-head">
        <Logo src={block.logo} />
        <div className="dnd-block-text">
          <h3 className="dnd-block-title">{block.name}</h3>
          <p className="dnd-block-desc">{block.description}</p>
        </div>
        <span className="dnd-block-count">
          {unlocked ? `${filled}/${loaded.length}` : "🔒"}
        </span>
      </div>

      {unlocked && (
        <ul className="dnd-block-rows">
          {loaded.map((nid) => (
            <li key={nid} className="dnd-row">
              <span className="dnd-row-name">{nodes[nid].name}</span>
              <span className={`dnd-row-val ${isFilled(nodes[nid]) ? "" : "dnd-row-val--empty"}`}>
                {fmt(nodeValue(nodes[nid]))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </button>
  );
}

/* ---------- Node form ---------- */
function NodeForm({
  nid, n, onChange,
}: {
  nid: string; n: node; onChange: (comp: node["comp"]) => void;
}) {
  return (
    <>
      {n.component_types.map((v, i) => {
        const Component = TypeComponents[v.type];
        return (
          <div key={`${nid}-${i}-${v.name}`} className="dnd-field">
            <div className="dnd-field-label">{v.name}</div>
            <div className="dnd-field-body">
              {Component ? (
                <Component component={n.comp} setter={onChange} type_interface={v} />
              ) : (
                <p className="text-sm italic">Unsupported type: {String(v.type)}</p>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ---------- Modal (60% x 90%) with browser-style tabs ---------- */
function BlockModal({
  block, nodes, currentNode, setNodeComp, onClose, onAdvance, advancing,
}: {
  block: Block;
  nodes: nodeList;
  currentNode?: string;
  setNodeComp: (nid: string, comp: node["comp"]) => void;
  onClose: () => void;
  onAdvance: () => void;
  advancing: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Only nodes already reached are visible: upcoming ones are never shown.
  const unlockedIds = block.nodes.filter((nid) => nodes[nid]);
  const hasTabs = unlockedIds.length > 1; // tabs appear once 2+ nodes are unlocked

  const [activeNid, setActiveNid] = useState<string | undefined>(() =>
    currentNode && unlockedIds.includes(currentNode) ? currentNode : unlockedIds[0]
  );

  // Follow the flow: when a node of this block becomes current, jump to its tab.
  useEffect(() => {
    if (currentNode && block.nodes.includes(currentNode)) setActiveNid(currentNode);
  }, [currentNode, block.nodes]);

  const onTabKeys = (e: React.KeyboardEvent) => {
    const i = activeNid ? unlockedIds.indexOf(activeNid) : -1;
    const len = unlockedIds.length;
    let next: string | undefined;
    if (e.key === "ArrowRight") next = unlockedIds[(i + 1) % len];
    else if (e.key === "ArrowLeft") next = unlockedIds[(i - 1 + len) % len];
    else if (e.key === "Home") next = unlockedIds[0];
    else if (e.key === "End") next = unlockedIds[len - 1];
    if (next) {
      e.preventDefault();
      setActiveNid(next);
      document.getElementById(`tab-${next}`)?.focus();
    }
  };

  const n = activeNid ? nodes[activeNid] : undefined;
  const isCurrent = !!activeNid && activeNid === currentNode;

  return (
    <div className="dnd-backdrop" onClick={onClose}>
      <div
        className="dnd-editor dnd-modal"
        role="dialog"
        aria-modal="true"
        aria-label={block.name}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="dnd-modal-head">
          <Logo src={block.logo} />
          <div>
            <h2>{block.name}</h2>
            <p className="dnd-editor-tag">{block.description}</p>
          </div>
          <button className="dnd-close" onClick={onClose} aria-label="Close">✕</button>
        </header>

        {hasTabs && (
          <div
            className="dnd-tabstrip"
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
                  aria-controls="dnd-tabpanel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveNid(nid)}
                  className={`dnd-tab ${selected ? "dnd-tab--active" : ""}`}
                  title={nodes[nid].name}
                >
                  <span className="dnd-tab-label">{nodes[nid].name}</span>
                  {nid === currentNode && <span className="dnd-tab-dot" aria-label="Current step" />}
                </button>
              );
            })}
          </div>
        )}

        <div
          id="dnd-tabpanel"
          className={`dnd-modal-body ${hasTabs ? "dnd-modal-body--tabbed" : ""}`}
          role={hasTabs ? "tabpanel" : undefined}
          aria-labelledby={hasTabs && activeNid ? `tab-${activeNid}` : undefined}
        >
          {n && activeNid ? (
            <section key={activeNid}>
              {!hasTabs && <h3 className="dnd-node-title">{n.name}</h3>}
              <NodeForm nid={activeNid} n={n} onChange={(comp) => setNodeComp(activeNid, comp)} />
              {isCurrent && (
                <button className="dnd-btn" onClick={onAdvance} disabled={advancing}>
                  {n.last ? "Forge Character" : "Validate"}
                </button>
              )}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ---------- Page ---------- */
export default function CharacterCreation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const router = useRouter();

  const [dashboard, setDashboard] = useState<Dashboard>({ grafloria: {}, blocks: [], theme: {} });
  const [nodes, setNodes] = useState<nodeList>({});
  const [currentNode, setCurrentNode] = useState<string | undefined>(undefined);
  const [currentPath, setCurrentPath] = useState<string[]>([]);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const autoOpened = useRef(false);
  const { style: themeStyle, fontImport } = useMemo(() => resolveTheme(dashboard.theme), [dashboard.theme]);

  /* Dashboard */
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchDashboard(id)
      .then((d) => !cancelled && setDashboard(d))
      .catch((e) => {
        console.error(e);
        alert("Failed to load the sheet");
      });
    return () => { cancelled = true; };
  }, [id]);

  /* First node */
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const resp = await fetch(`/api/${id}/first_node`);
        if (!resp.ok) {
          alert("failed to fetch first node");
          return;
        }
        const res = await resp.json();
        if (cancelled) return;
        const adapted = adaptNode(res);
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
    return () => { cancelled = true; };
  }, [id]);

  /* node id -> block id */
  const blockOfNode = useMemo(() => {
    const m: Record<string, string> = {};
    for (const b of dashboard.blocks) for (const nid of b.nodes) m[nid] = b.id;
    return m;
  }, [dashboard.blocks]);

  const activeBlockId = currentNode ? blockOfNode[currentNode] : undefined;

  /* Automatically opens first active node block */
  useEffect(() => {
    if (autoOpened.current || !activeBlockId) return;
    autoOpened.current = true;
    setOpenBlock(activeBlockId);
  }, [activeBlockId]);

  /* Opens a block and close the modal when a node in another block unlocks */
  useEffect(() => {
    if (!autoOpened.current) return;
    setOpenBlock((prev) => (prev && activeBlockId && prev !== activeBlockId ? null : prev));
  }, [activeBlockId]);

  useEffect(() => {
    if (currentNode && !blockOfNode[currentNode] && dashboard.blocks.length) {
      console.warn(`Le node ${currentNode} n'appartient à aucun bloc du dashboard.`);
    }
  }, [currentNode, blockOfNode, dashboard.blocks.length]);

  const setNodeComp = useCallback((nid: string, comp: node["comp"]) => {
    setNodes((prev) => ({ ...prev, [nid]: { ...prev[nid], comp } }));
  }, []);

  const advance = async () => {
    const current = currentNode ? nodes[currentNode] : undefined;
    if (!current || !currentNode || advancing) return;
    setAdvancing(true);
    try {
      if (current.last) {
        const res = await submitCharacter(id, "bob", currentPath, nodes);
        router.push(`/characters/${res.id}`);
      } else {
        await getNextNode(id, nodes, currentNode, currentPath, setNodes, setCurrentNode, setCurrentPath);
      }
    } finally {
      setAdvancing(false);
    }
  };

  const unlockedBlocks = dashboard.blocks.filter((b) => b.nodes.some((nid) => nodes[nid])).length;
  const modalBlock = dashboard.blocks.find((b) => b.id === openBlock);

  return (
    <>
      <style>{`
        @import url('${fontImport}');
        .sheet { font-family: var(--font-body); color: var(--c-ink); background: var(--sheet-bg); }
        .font-heading { font-family: var(--font-heading); }

        @keyframes unlock { 0% { transform: scale(.94); filter: brightness(1.8) saturate(1.5); } 60% { transform: scale(1.02); } 100% { transform: scale(1); filter: none; } }
        @keyframes glow {
          0%,100% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--c-accent) 25%, transparent), 0 6px 18px rgba(0,0,0,.25); }
          50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--c-accent) 45%, transparent), 0 6px 22px rgba(0,0,0,.3); } }
        @keyframes modal-in { from { opacity: 0; transform: translateY(12px) scale(.98); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .dnd-unlock, .dnd-active, .dnd-modal { animation: none !important; } }

        /* top bar */
        .dnd-topbar { background: color-mix(in srgb, var(--c-panel) 55%, black); color: var(--c-text); }
        .dnd-topbar-sub { color: color-mix(in srgb, var(--c-text) 70%, transparent); }
        .dnd-empty { color: color-mix(in srgb, var(--c-text) 70%, transparent); }

        .dnd-panel { position: relative; background: color-mix(in srgb, var(--c-panel) 94%, transparent); border: 2px solid var(--c-accent);
          border-radius: 16px; box-shadow: 0 4px 14px rgba(0,0,0,.25); }
        .dnd-panel::before { content:''; position:absolute; inset:4px; border:1px solid color-mix(in srgb, var(--c-accent) 35%, transparent); border-radius: 12px; pointer-events:none; }
        .dnd-unlock { animation: unlock .7s ease both; }
        .dnd-locked { border-style: dashed; filter: grayscale(.85); opacity: .55; }
        .dnd-active { animation: glow 2.2s ease-in-out infinite; }

        /* block card */
        .dnd-block { display:block; width:100%; height:100%; padding: 16px 14px 12px; text-align:left; cursor:pointer; color: var(--c-text); }
        .dnd-block:disabled { cursor: default; }
        .dnd-block:focus-visible { outline: 3px solid var(--c-highlight); outline-offset: 3px; }
        .dnd-block-head { display:flex; align-items:center; gap: 12px; margin-bottom: 10px; }
        .dnd-block-text { flex: 1; min-width: 0; }
        .dnd-block-title { font-family: var(--font-heading); font-size: 16px; font-weight: 700; color: color-mix(in srgb, var(--c-text) 75%, white); }
        .dnd-block-desc { font-size: 13px; color: color-mix(in srgb, var(--c-text) 65%, transparent); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .dnd-block-count { font-weight:700; font-size: 14px; color: var(--c-highlight); }
        .dnd-block-rows { list-style:none; margin:0; padding:0; }
        .dnd-logo { width: 40px; height: 40px; flex-shrink: 0; object-fit: contain; }
        .dnd-logo--emoji { display:flex; align-items:center; justify-content:center; font-size: 26px;
          border:2px solid var(--c-accent); border-radius: 999px; background: rgba(0,0,0,.35); }

        .dnd-row { display:flex; width:100%; justify-content:space-between; gap:12px; align-items:center; text-align:left;
          padding: 6px 10px; margin-bottom: 4px; border-radius: 999px; border:1px solid color-mix(in srgb, var(--c-accent) 45%, transparent);
          background: var(--c-paper); color: var(--c-ink); }
        .dnd-row-name { font-size: 12px; font-weight:700; letter-spacing:1px; text-transform: uppercase; }
        .dnd-row-val { font-size: 15px; font-weight:700; text-align:right; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .dnd-row-val--empty { color: color-mix(in srgb, var(--c-ink) 35%, var(--c-paper)); }

        /* modal */
        .dnd-backdrop { position: fixed; inset: 0; z-index: 50; display:flex; align-items:center; justify-content:center;
          background: rgba(10,5,2,.72); backdrop-filter: blur(2px); }
        .dnd-editor { background: linear-gradient(180deg, color-mix(in srgb, var(--c-panel) 92%, white), color-mix(in srgb, var(--c-panel) 88%, black));
          color: var(--c-text); border:2px solid var(--c-accent); border-radius:16px; box-shadow: 0 10px 30px rgba(0,0,0,.45); }
        .dnd-modal { --c-surface: color-mix(in srgb, var(--c-panel) 85%, var(--c-text)); width: 60%; height: 90%; display:flex; flex-direction:column; animation: modal-in .25s ease both; }
        @media (max-width: 1024px) { .dnd-modal { width: 92%; } }
        .dnd-modal-head { display:flex; align-items:center; gap: 14px; padding: 18px 22px; border-bottom: 1px solid color-mix(in srgb, var(--c-highlight) 25%, transparent); }
        .dnd-modal-head h2 { font-family: var(--font-heading); font-size: 24px; color: color-mix(in srgb, var(--c-text) 75%, white); }
        .dnd-modal-body { flex: 1; overflow-y: auto; padding: 22px; }
        .dnd-modal-body--tabbed { background: var(--c-surface); border-radius: 0 0 14px 14px; }
        .dnd-close { margin-left:auto; width:36px; height:36px; border-radius:999px; border:1px solid color-mix(in srgb, var(--c-highlight) 40%, transparent); color: var(--c-text); cursor:pointer; }
        .dnd-close:hover { background: color-mix(in srgb, var(--c-accent) 40%, transparent); }
        .dnd-editor-tag { font-size: 13px; color: color-mix(in srgb, var(--c-accent) 60%, var(--c-text)); }
        .dnd-node-title { font-family: var(--font-heading); font-size: 18px; color: color-mix(in srgb, var(--c-text) 75%, white); margin-bottom: 12px; }
        .dnd-field { margin-bottom: 16px; }
        .dnd-field-label { font-size: 13px; letter-spacing:2px; color: var(--c-highlight); margin-bottom:6px; }
        .dnd-field-body { padding: 14px; font-size: 17px; background: rgba(0,0,0,.35); border:1px solid color-mix(in srgb, var(--c-highlight) 30%, transparent); border-radius:10px; }
        .dnd-field-body input, .dnd-field-body select { font-size: 17px !important; }
        .dnd-btn { width:100%; padding: 13px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#fff;
          background: linear-gradient(180deg, color-mix(in srgb, var(--c-accent) 82%, white), color-mix(in srgb, var(--c-accent) 85%, black));
          border:1px solid color-mix(in srgb, var(--c-accent) 70%, white); border-radius: 10px; cursor:pointer; transition: all .2s; }
        .dnd-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 18px color-mix(in srgb, var(--c-accent) 50%, transparent); }
        .dnd-btn:disabled { opacity: .6; cursor: wait; }

        /* browser-style tabs */
        .dnd-tabstrip { display:flex; align-items:flex-end; gap: 0; padding: 8px 14px 0; overflow-x: auto; overflow-y: hidden;
          background: color-mix(in srgb, var(--c-panel) 70%, black); scrollbar-width: thin; }
        .dnd-tab { position: relative; display:flex; align-items:center; gap: 8px; flex: 0 1 200px; min-width: 96px; height: 36px;
          padding: 0 14px; color: color-mix(in srgb, var(--c-text) 60%, transparent); font-size: 14px; font-weight: 700; white-space: nowrap; cursor: pointer;
          background: linear-gradient(color-mix(in srgb, var(--c-text) 22%, transparent), color-mix(in srgb, var(--c-text) 22%, transparent)) left center / 1px 16px no-repeat;
          border-radius: 10px 10px 0 0; transition: background-color .15s, color .15s; }
        .dnd-tab:first-child { background-image: none; }
        .dnd-tab:hover:not(.dnd-tab--active) { background-color: color-mix(in srgb, var(--c-text) 10%, transparent); color: var(--c-text); }
        .dnd-tab:focus-visible { outline: 2px solid var(--c-highlight); outline-offset: -2px; }
        .dnd-tab--active { background-color: var(--c-surface); background-image: none; color: color-mix(in srgb, var(--c-text) 75%, white); z-index: 1; }
        .dnd-tab--active + .dnd-tab { background-image: none; }
        .dnd-tab--active::before, .dnd-tab--active::after { content:''; position:absolute; bottom:0; width:10px; height:10px; }
        .dnd-tab--active::before { left:-10px; background: radial-gradient(circle at 0 0, transparent 10px, var(--c-surface) 10.5px); }
        .dnd-tab--active::after { right:-10px; background: radial-gradient(circle at 100% 0, transparent 10px, var(--c-surface) 10.5px); }
        .dnd-tab-label { flex: 1; min-width: 0; overflow:hidden; text-overflow:ellipsis; text-align:left; }
        .dnd-tab-dot { width: 8px; height: 8px; flex-shrink: 0; border-radius: 999px; background: color-mix(in srgb, var(--c-accent) 82%, white); }
      `}</style>

      <div className="sheet min-h-screen w-full" style={themeStyle}>
        <header className="dnd-topbar flex flex-wrap items-center gap-6 px-6 py-4">
          <h1 className="font-heading text-xl font-black uppercase tracking-[4px]">
            Character Creation
          </h1>
          <span className="dnd-topbar-sub text-sm tracking-widest">
            {unlockedBlocks} / {dashboard.blocks.length} sections unlocked
          </span>
        </header>

        <main className="mx-auto max-w-[1500px] p-4 lg:p-6">
          {dashboard.blocks.length === 0 ? (
            <p className="dnd-empty py-20 text-center italic">
              The ancient scrolls are loading...
            </p>
          ) : (
            renderDashboard(dashboard.grafloria, dashboard.blocks, (block) => (
              <BlockCard
                block={block}
                nodes={nodes}
                active={block.id === activeBlockId}
                onOpen={() => setOpenBlock(block.id)}
              />
            ))
          )}
        </main>

        {modalBlock && (
          <BlockModal
            block={modalBlock}
            nodes={nodes}
            currentNode={currentNode}
            setNodeComp={setNodeComp}
            onClose={() => setOpenBlock(null)}
            onAdvance={advance}
            advancing={advancing}
          />
        )}
      </div>
    </>
  );
}