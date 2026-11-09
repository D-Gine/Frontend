"use client";
import { TypeComponents } from "@/components/TypedSetters/utils";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { node, nodeList, adaptNode } from "./node_type";
import { submitCharacter } from "./submit";
import { getNextNode } from "./get_next_node";
import { useRouter } from "next/navigation";
import { Block, Dashboard, fetchDashboard, renderDashboard } from "./dashboard";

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
  if (src == "") { // no image = no logo (@Ethan it creates a bad alignment of the block title tho if you know how to fix it ?)
    return
  }
  if (/^(https?:|\/|data:)/.test(src)) {
    return React.createElement("img", { src, alt: "", className: "dnd-logo" });
  }
  return React.createElement("span", { className: "dnd-logo dnd-logo--emoji" }, src || "✦");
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
          {unlocked ? `${filled}/${block.nodes.length}` : "🔒"}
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

/* ---------- Modal ---------- */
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

  const hasTabs = block.nodes.length > 1; // tabs only appear with 2+ nodes
  const unlockedIds = block.nodes.filter((nid) => nodes[nid]);

  const [activeNid, setActiveNid] = useState<string>(() =>
    currentNode && block.nodes.includes(currentNode)
      ? currentNode
      : unlockedIds[0] ?? block.nodes[0]
  );

  // Follow the flow: when a node of this block becomes current, jump to its tab.
  useEffect(() => {
    if (currentNode && block.nodes.includes(currentNode)) setActiveNid(currentNode);
  }, [currentNode, block.nodes]);

  const onTabKeys = (e: React.KeyboardEvent) => {
    const i = unlockedIds.indexOf(activeNid);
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

  const n = nodes[activeNid];
  const isCurrent = activeNid === currentNode;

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
            {block.nodes.map((nid) => {
              const tn = nodes[nid];
              const selected = nid === activeNid;
              return (
                <button
                  key={nid}
                  id={`tab-${nid}`}
                  role="tab"
                  aria-selected={selected}
                  aria-controls="dnd-tabpanel"
                  tabIndex={selected ? 0 : -1}
                  disabled={!tn}
                  onClick={() => setActiveNid(nid)}
                  className={`dnd-tab ${selected ? "dnd-tab--active" : ""} ${tn ? "" : "dnd-tab--locked"}`}
                  title={tn ? tn.name : "Locked step"}
                >
                  <span className="dnd-tab-label">{tn ? tn.name : ""}</span>
                  {tn && nid === currentNode && (
                    <span className="dnd-tab-dot" aria-label="Current step" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div
          id="dnd-tabpanel"
          className={`dnd-modal-body ${hasTabs ? "dnd-modal-body--tabbed" : ""}`}
          role={hasTabs ? "tabpanel" : undefined}
          aria-labelledby={hasTabs ? `tab-${activeNid}` : undefined}
        >
          {n ? (
            <section key={activeNid}>
              {!hasTabs && <h3 className="dnd-node-title">{n.name}</h3>}
              <NodeForm nid={activeNid} n={n} onChange={(comp) => setNodeComp(activeNid, comp)} />
              {isCurrent && (
                <button className="dnd-btn" onClick={onAdvance} disabled={advancing}>
                  {n.last ? "Forge Character" : "Validate"}
                </button>
              )}
            </section>
          ) : (
            <p className="dnd-sealed">🔒 Locked step</p>
          )}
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

  const [dashboard, setDashboard] = useState<Dashboard>({ grafloria: {}, blocks: [] });
  const [nodes, setNodes] = useState<nodeList>({});
  const [currentNode, setCurrentNode] = useState<string | undefined>(undefined);
  const [currentPath, setCurrentPath] = useState<string[]>([]);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const autoOpened = useRef(false);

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
        @import url('https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@400;700&family=Cinzel:wght@600;700;900&display=swap');
        .sheet { font-family: 'Roboto Condensed', sans-serif; color: #2a1a14;
          background:
            radial-gradient(ellipse at 15% 10%, rgba(255,214,170,.55), transparent 55%),
            radial-gradient(ellipse at 85% 85%, rgba(230,120,90,.30), transparent 55%),
            #3d2807; }
        .font-cinzel { font-family: 'Cinzel', serif; }

        @keyframes unlock { 0% { transform: scale(.94); filter: brightness(1.8) saturate(1.5); } 60% { transform: scale(1.02); } 100% { transform: scale(1); filter: none; } }
        @keyframes glow { 0%,100% { box-shadow: 0 0 0 3px rgba(179,38,45,.25), 0 6px 18px rgba(0,0,0,.25); } 50% { box-shadow: 0 0 0 5px rgba(179,38,45,.45), 0 6px 22px rgba(0,0,0,.3); } }
        @keyframes modal-in { from { opacity: 0; transform: translateY(12px) scale(.98); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .dnd-unlock, .dnd-active, .dnd-modal { animation: none !important; } }

        .gf-grid { display: grid; gap: 20px; grid-template-columns: 1fr; }
        .gf-item { min-width: 0; }
        @media (min-width: 640px) { .gf-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (min-width: 1024px) {
          .gf-grid { grid-template-columns: repeat(var(--gf-cols, 12), minmax(0, 1fr)); grid-auto-flow: dense; }
          .gf-item { grid-column: span 4; }
          .gf-item--placed { grid-column: var(--gf-col); grid-row: var(--gf-row); }
        }

        .dnd-panel { position: relative; background: rgba(31, 21, 2, 0.94); border: 2px solid #b3262d;
          border-radius: 16px; box-shadow: 0 4px 14px rgba(60,20,10,.18); }
        .dnd-panel::before { content:''; position:absolute; inset:4px; border:1px solid rgba(179,38,45,.35); border-radius: 12px; pointer-events:none; }
        .dnd-unlock { animation: unlock .7s ease both; }
        .dnd-locked { border-style: dashed; filter: grayscale(.85); opacity: .55; }
        .dnd-active { animation: glow 2.2s ease-in-out infinite; }

        .dnd-block { display:block; width:100%; height:100%; padding: 16px 14px 12px; text-align:left; cursor:pointer; color:#f0dcae; }
        .dnd-block:disabled { cursor: default; }
        .dnd-block:focus-visible { outline: 3px solid #e6c273; outline-offset: 3px; }
        .dnd-block-head { display:flex; align-items:center; gap: 12px; margin-bottom: 10px; }
        .dnd-block-text { flex: 1; min-width: 0; }
        .dnd-block-title { font-family:'Cinzel',serif; font-size: 16px; font-weight: 700; color:#f6e3b0; }
        .dnd-block-desc { font-size: 13px; color:#c9b8a8; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .dnd-block-count { font-weight:700; font-size: 14px; color:#e6c273; }
        .dnd-block-rows { list-style:none; margin:0; padding:0; }
        .dnd-logo { width: 40px; height: 40px; flex-shrink: 0; object-fit: contain; }
        .dnd-logo--emoji { display:flex; align-items:center; justify-content:center; font-size: 26px;
          border:2px solid #b3262d; border-radius: 999px; background: rgba(0,0,0,.35); }

        .dnd-sealed { text-align:center; padding: 18px 0; font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color:#8a6a5a; }
        .dnd-row { display:flex; width:100%; justify-content:space-between; gap:12px; align-items:center; text-align:left;
          padding: 6px 10px; margin-bottom: 4px; border-radius: 999px; border:1px solid rgba(179,38,45,.45); background:#fff; color:#2a1a14; }
        .dnd-row-name { font-size: 12px; font-weight:700; letter-spacing:1px; text-transform: uppercase; }
        .dnd-row-val { font-size: 15px; font-weight:700; text-align:right; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .dnd-row-val--empty { color:#b9a79a; }

        .dnd-backdrop { position: fixed; inset: 0; z-index: 50; display:flex; align-items:center; justify-content:center;
          background: rgba(10,5,2,.72); backdrop-filter: blur(2px); }
        .dnd-editor { background: linear-gradient(180deg,#24140e,#150c08); color:#f0dcae; border:2px solid #b3262d; border-radius:16px;
          box-shadow: 0 10px 30px rgba(40,10,5,.45); }
        .dnd-modal { width: 60%; height: 90%; display:flex; flex-direction:column; animation: modal-in .25s ease both; }
        @media (max-width: 1024px) { .dnd-modal { width: 92%; } }
        .dnd-modal-head { display:flex; align-items:center; gap: 14px; padding: 18px 22px; border-bottom: 1px solid rgba(230,194,115,.25); }
        .dnd-modal-head h2 { font-family:'Cinzel',serif; font-size: 24px; color:#f6e3b0; }
        .dnd-modal-body { flex: 1; overflow-y: auto; padding: 22px; }
        .dnd-modal-body--tabbed { background: #2b1912; border-radius: 0 0 14px 14px; }

        .dnd-tabstrip { display:flex; align-items:flex-end; gap: 0; padding: 8px 14px 0; overflow-x: auto; overflow-y: hidden;
          background: #120a06; scrollbar-width: thin; }
        .dnd-tab { position: relative; display:flex; align-items:center; gap: 8px; flex: 0 1 200px; min-width: 96px; height: 36px;
          padding: 0 14px; color:#a8957f; font-size: 14px; font-weight: 700; white-space: nowrap; cursor: pointer;
          background: linear-gradient(rgba(240,220,174,.22), rgba(240,220,174,.22)) left center / 1px 16px no-repeat;
          border-radius: 10px 10px 0 0; transition: background-color .15s, color .15s; }
        .dnd-tab:first-child { background-image: none; }
        .dnd-tab:hover:not(.dnd-tab--active):not(:disabled) { background-color: rgba(240,220,174,.1); color:#f0dcae; }
        .dnd-tab:focus-visible { outline: 2px solid #e6c273; outline-offset: -2px; }
        .dnd-tab--active { background-color: #2b1912; background-image: none; color:#f6e3b0; z-index: 1; }
        .dnd-tab--active + .dnd-tab { background-image: none; }
        .dnd-tab--active::before, .dnd-tab--active::after { content:''; position:absolute; bottom:0; width:10px; height:10px; }
        .dnd-tab--active::before { left:-10px; background: radial-gradient(circle at 0 0, transparent 10px, #2b1912 10.5px); }
        .dnd-tab--active::after { right:-10px; background: radial-gradient(circle at 100% 0, transparent 10px, #2b1912 10.5px); }
        .dnd-tab--locked { opacity: .45; cursor: not-allowed; }
        .dnd-tab-label { flex: 1; min-width: 0; overflow:hidden; text-overflow:ellipsis; text-align:left; }
        .dnd-tab-dot { width: 8px; height: 8px; flex-shrink: 0; border-radius: 999px; background:#d23a40; }
        .dnd-close { margin-left:auto; width:36px; height:36px; border-radius:999px; border:1px solid rgba(230,194,115,.4); color:#f0dcae; cursor:pointer; }
        .dnd-close:hover { background: rgba(179,38,45,.4); }
        .dnd-editor-tag { font-size: 13px; color:#e0836f; }
        .dnd-node-title { font-family:'Cinzel',serif; font-size: 18px; color:#f6e3b0; margin-bottom: 12px; }
        .dnd-field { margin-bottom: 16px; }
        .dnd-field-label { font-size: 13px; letter-spacing:2px; color:#e6c273; margin-bottom:6px; }
        .dnd-field-body { padding: 14px; font-size: 17px; background: rgba(0,0,0,.35); border:1px solid rgba(230,194,115,.3); border-radius:10px; }
        .dnd-field-body input, .dnd-field-body select { font-size: 17px !important; }
        .dnd-btn { width:100%; padding: 13px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#fff;
          background: linear-gradient(180deg,#d23a40,#a01f26); border:1px solid #e06a6f; border-radius: 10px; cursor:pointer; transition: all .2s; }
        .dnd-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 18px rgba(179,38,45,.5); }
        .dnd-btn:disabled { opacity: .6; cursor: wait; }
      `}</style>

      <div className="sheet min-h-screen w-full">
        <header className="flex flex-wrap items-center gap-6 bg-[#1b1b1b] px-6 py-4 text-white">
          <h1 className="font-cinzel text-xl font-black uppercase tracking-[4px]">
            Character Creation
          </h1>
          <span className="text-sm tracking-widest text-[#c9b8a8]">
            {unlockedBlocks} / {dashboard.blocks.length} sections unlocked
          </span>
        </header>

        <main className="mx-auto max-w-[1500px] p-4 lg:p-6">
          {dashboard.blocks.length === 0 ? (
            <p className="py-20 text-center italic text-[#c9b8a8]">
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
