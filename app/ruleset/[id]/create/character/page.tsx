"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TypeComponents } from "@/components/TypedSetters/utils";
import { ValueText } from "@/components/TypedShower/ValueText";
import { node, nodeList, adaptNode } from "./node_type";
import { submitCharacter } from "./submit";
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

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(" ");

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

// Value of a node as readable text (enum names instead of ids, typed
// dictionaries and lists), falls back to a plain dump when the node has
// several types.
function NodeValue({ n }: { n: node }) {
  const types = n.component_types ?? [];
  if (types.length === 1) {
    const t = types[0];
    return (
      <ValueText type={t.type} metadata={t.metadata} value={n.comp[t.name]} />
    );
  }
  return <>{fmt(n.comp)}</>;
}

function isFilled(n: node) {
  return Object.values(n.comp).some((v) => v !== undefined && v !== "");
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

function Stepper({
  blocks,
  nodes,
  currentBlockId,
  onSelect,
}: {
  blocks: Block[];
  nodes: nodeList;
  currentBlockId?: string;
  onSelect: (blockId: string) => void;
}) {
  return (
    <ol className="sheet-steps">
      {blocks.map((block) => {
        const unlocked = block.nodes.some((nid) => nodes[nid]);
        const current = block.id === currentBlockId;
        const state = current ? "current" : unlocked ? "unlocked" : "locked";

        return (
          <li key={block.id} className={`sheet-step sheet-step--${state}`}>
            <button
              className="sheet-step-btn"
              disabled={!unlocked}
              onClick={() => onSelect(block.id)}
              aria-current={current ? "step" : undefined}
            >
              <span className="sheet-step-mark" aria-hidden />
              <span className="sheet-step-label">{block.name}</span>
              {!unlocked && <span className="sr-only">(locked)</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function BlockCard({
  block,
  nodes,
  active,
  onOpen,
}: {
  block: Block;
  nodes: nodeList;
  active: boolean;
  onOpen: () => void;
}) {
  const loaded = block.nodes.filter((nid) => nodes[nid]);
  const unlocked = loaded.length > 0;
  const filled = loaded.filter((nid) => isFilled(nodes[nid])).length;

  return (
    <article
      className={cx(
        "sheet-panel sheet-block",
        block.variant && `sheet-block--${block.variant}`,
        unlocked ? "sheet-unlock" : "sheet-block--locked",
        active && "sheet-active",
      )}
    >
      <div className="sheet-block-head">
        <Logo src={block.logo} />
        <div className="sheet-block-text">
          <h3 className="sheet-block-title">{block.name}</h3>
          {unlocked && <p className="sheet-block-desc">{block.description}</p>}
        </div>
        {unlocked && (
          <span className="sheet-block-count">
            {filled}/{loaded.length}
          </span>
        )}
      </div>

      {unlocked ? (
        <>
          <ul className="sheet-rows">
            {loaded.map((nid) => (
              <li key={nid} className="sheet-row">
                <span className="sheet-row-name">{nodes[nid].name}</span>
                <span className={cx("sheet-row-val", !isFilled(nodes[nid]) && "sheet-row-val--empty")}>
                  <NodeValue n={nodes[nid]} />
                </span>
              </li>
            ))}
          </ul>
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

function NodeForm({
  nid,
  n,
  onChange,
}: {
  nid: string;
  n: node;
  onChange: (comp: node["comp"]) => void;
}) {
  return (
    <>
      {n.component_types.map((type, i) => {
        const Component = TypeComponents[type.type];
        return (
          <div key={`${nid}-${i}-${type.name}`} className="sheet-field">
            <div className="sheet-field-label">{type.name}</div>
            <div className="sheet-field-body">
              {Component ? (
                <Component component={n.comp} setter={onChange} type_interface={type} />
              ) : (
                <p className="text-sm italic">Unsupported type: {String(type.type)}</p>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}

function BlockModal({
  block,
  nodes,
  currentNode,
  setNodeComp,
  onClose,
  onAdvance,
  advancing,
}: {
  block: Block;
  nodes: nodeList;
  currentNode?: string;
  setNodeComp: (nid: string, comp: node["comp"]) => void;
  onClose: () => void;
  onAdvance: () => void;
  advancing: boolean;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const unlockedIds = block.nodes.filter((nid) => nodes[nid]);
  const hasTabs = unlockedIds.length > 1;

  const [activeNid, setActiveNid] = useState<string | undefined>(() =>
    currentNode && unlockedIds.includes(currentNode) ? currentNode : unlockedIds[0],
  );

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (currentNode && block.nodes.includes(currentNode)) setActiveNid(currentNode);
  }, [currentNode, block.nodes]);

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

  return (
    <div className="sheet-backdrop" onClick={onClose}>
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
          className={cx("sheet-modal-body", hasTabs && "sheet-modal-body--tabbed")}
          role={hasTabs ? "tabpanel" : undefined}
          aria-labelledby={hasTabs && activeNid ? `tab-${activeNid}` : undefined}
        >
          {n && activeNid && (
            <section key={activeNid}>
              {!hasTabs && <h3 className="sheet-node-title">{n.name}</h3>}
              <NodeForm nid={activeNid} n={n} onChange={(comp) => setNodeComp(activeNid, comp)} />
              {isCurrent && (
                <button className="btn sheet-advance" onClick={onAdvance} disabled={advancing}>
                  {n.last ? "Forge Character" : "Validate"}
                </button>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CharacterCreation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const router = useRouter();

  const [dashboard, setDashboard] = useState<Dashboard>({ grafloria: {}, blocks: [], theme: {} });
  const [nodes, setNodes] = useState<nodeList>({});
  const [currentNode, setCurrentNode] = useState<string | undefined>();
  const [currentPath, setCurrentPath] = useState<string[]>([]);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const autoOpened = useRef(false);

  const { style: themeStyle, fontImport } = useMemo(
    () => themeOverrides(dashboard.theme),
    [dashboard.theme],
  );

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchDashboard(id)
      .then((d) => !cancelled && setDashboard(d))
      .catch((e) => {
        console.error(e);
        alert("Failed to load the sheet");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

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
  }, [id]);

  const blockOfNode = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of dashboard.blocks) for (const nid of b.nodes) map[nid] = b.id;
    return map;
  }, [dashboard.blocks]);

  const activeBlockId = currentNode ? blockOfNode[currentNode] : undefined;

  useEffect(() => {
    if (!activeBlockId) return;
    const first = !autoOpened.current;
    autoOpened.current = true;
    setOpenBlock((prev) =>
      first ? activeBlockId : prev && prev !== activeBlockId ? null : prev,
    );
  }, [activeBlockId]);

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

  const { blocks } = dashboard;
  const unlockedCount = blocks.filter((b) => b.nodes.some((nid) => nodes[nid])).length;
  const modalBlock = blocks.find((b) => b.id === openBlock);

  return (
    <div className="sheet-page page-min-h" style={themeStyle}>
      {fontImport && <style>{`@import url('${fontImport}');`}</style>}

      <div className="sheet-content">
        <header className="sheet-header">
          <div className="sheet-ornament" aria-hidden>
            <span>◆</span>
          </div>
          <h1 className="sheet-title">Character Sheet</h1>
          <Stepper
            blocks={blocks}
            nodes={nodes}
            currentBlockId={activeBlockId}
            onSelect={setOpenBlock}
          />

        </header>

        <main id="main-content" className="sheet-main">
          {blocks.length === 0 ? (
            <p className="sheet-empty">The ancient scrolls are loading...</p>
          ) : (
            renderDashboard(dashboard.grafloria, blocks, (block) => (
              <BlockCard
                block={block}
                nodes={nodes}
                active={block.id === activeBlockId}
                onOpen={() => setOpenBlock(block.id)}
              />
            ))
          )}
        </main>
      </div>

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
  );
}
