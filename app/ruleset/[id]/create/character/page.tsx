"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TypeComponents } from "@/components/TypedSetters/utils";
import { ValueText } from "@/components/TypedShower/ValueText";
import { node, nodeList, adaptNode } from "./node_type";
import { submitCharacter } from "./submit";
import { getNextNode } from "./get_next_node";
import { Block, Dashboard, fetchDashboard, themeOverrides } from "./dashboard";
import "./sheet.css";

const IMAGE_SRC = /^(https?:|\/|data:)/;

// The steps after the class depend on the choices made, so their names are
// only known once the previous step is validated. Until then, locked
// placeholders are shown so the whole path looks like one sheet; the usual
// flow (level, class, class step, base stats, hp) has this many steps.
const EXPECTED_STEPS = 5;
const PLACEHOLDER_PREFIX = "__next__";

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
                {block.nodes.length > 1 && (
                  <span className="sheet-row-name">{nodes[nid].name}</span>
                )}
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

// One modal per block, and one node per block.
function BlockModal({
  block,
  nid,
  n,
  isCurrent,
  onChange,
  onClose,
  onAdvance,
  advancing,
}: {
  block: Block;
  nid: string;
  n: node;
  isCurrent: boolean;
  onChange: (comp: node["comp"]) => void;
  onClose: () => void;
  onAdvance: () => void;
  advancing: boolean;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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

        <div id="sheet-tabpanel" className="sheet-modal-body">
          <section>
            <NodeForm nid={nid} n={n} onChange={onChange} />
            {isCurrent && !n.last ? (
              <button
                className="btn sheet-advance"
                onClick={onAdvance}
                disabled={advancing || !isFilled(n)}
              >
                Validate
              </button>
            ) : (
              <button className="btn sheet-advance" onClick={onClose}>
                {isCurrent ? "Done" : "Close"}
              </button>
            )}
          </section>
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
  const [characterName, setCharacterName] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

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

  // One block per step of the path, in order. A step only exists (is
  // unlocked) once the previous one is validated; a locked placeholder shows
  // that more steps will follow.
  const blocks = useMemo<Block[]>(() => {
    const steps: Block[] = currentPath
      .filter((nid) => nodes[nid])
      .map((nid, i) => ({
        id: nid,
        logo: String(i + 1),
        name: nodes[nid].name,
        description: `Step ${i + 1}`,
        nodes: [nid],
      }));
    if (steps.length === 0) return steps;
    const last = currentPath[currentPath.length - 1];
    // The path is over: no more steps to come.
    if (nodes[last]?.last) return steps;
    const missing = Math.max(EXPECTED_STEPS - steps.length, 1);
    const placeholders: Block[] = Array.from({ length: missing }, (_, i) => ({
      id: `${PLACEHOLDER_PREFIX}${i}`,
      logo: String(steps.length + i + 1),
      name: "???",
      description: "",
      nodes: [],
    }));
    return [...steps, ...placeholders];
  }, [currentPath, nodes]);

  // Editing a step that is not the last one invalidates the steps after it:
  // they are locked again until this step is validated.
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
      const ok = await getNextNode(id, nodes, currentNode, currentPath, setNodes, setCurrentNode, setCurrentPath);
      // The next step is unlocked, but it is up to the user to open it.
      if (ok) setOpenBlock(null);
    } finally {
      setAdvancing(false);
    }
  };

  // The character can be forged once the path is over, every step is filled
  // and the character has a name.
  const pathDone = currentPath.length > 0 && !!nodes[currentPath[currentPath.length - 1]]?.last;
  const missingParts: string[] = [];
  if (!pathDone) missingParts.push("validate every step");
  else if (!currentPath.every((nid) => nodes[nid] && isFilled(nodes[nid]))) missingParts.push("fill every step");
  if (!characterName.trim()) missingParts.push("name your character");
  const canForge = missingParts.length === 0;

  const forge = async () => {
    if (!canForge || advancing) return;
    setAdvancing(true);
    try {
      const res = await submitCharacter(id, characterName.trim(), currentPath, nodes);
      router.push(`/characters/${res.id}`);
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : "Failed to create the character");
    } finally {
      setAdvancing(false);
    }
  };

  const modalBlock = blocks.find((b) => b.id === openBlock);
  const modalNode = modalBlock ? nodes[modalBlock.id] : undefined;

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
            currentBlockId={currentNode}
            onSelect={setOpenBlock}
          />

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
          {blocks.length === 0 ? (
            <p className="sheet-empty">The ancient scrolls are loading...</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {blocks.map((block) => (
                <BlockCard
                  key={block.id}
                  block={block}
                  nodes={nodes}
                  active={block.id === currentNode}
                  onOpen={() => setOpenBlock(block.id)}
                />
              ))}
            </div>
          )}

          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              className="btn sheet-advance disabled:cursor-not-allowed disabled:opacity-40 disabled:grayscale"
              onClick={forge}
              disabled={!canForge || advancing}
              title={canForge ? undefined : `To forge: ${missingParts.join(", ")}`}
            >
              Forge Character
            </button>
            {!canForge && blocks.length > 0 && (
              <p className="text-sm opacity-70">To forge: {missingParts.join(", ")}</p>
            )}
          </div>
        </main>
      </div>

      {modalBlock && modalNode && (
        <BlockModal
          key={modalBlock.id}
          block={modalBlock}
          nid={modalBlock.id}
          n={modalNode}
          isCurrent={modalBlock.id === currentNode}
          onChange={(comp) => setNodeComp(modalBlock.id, comp)}
          onClose={() => setOpenBlock(null)}
          onAdvance={advance}
          advancing={advancing}
        />
      )}
    </div>
  );
}
