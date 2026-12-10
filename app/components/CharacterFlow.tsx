"use client";
import { createContext, useContext, useEffect, useRef } from "react";
import {
  GrafloriaFlow,
  useGrafloria,
  useNodesState,
  type NodeProps,
} from "@grafloria/react";
import { TypeComponents } from "@/components/TypedSetters/utils";
import type { node, nodeList } from "@/app/ruleset/[ruleset_id]/create/character/[character_id]/node_type"; // adapt path

export const NODE_W = 520;
export const NODE_GAP = 620;
const START_H = 420; // initial height, corrected automatically below

const GLYPH: Record<string, string> = {
  int: "🎲",
  number: "🎲",
  dictionary: "📜",
  enum: "⚔️",
  list: "📋",
};

// The page provides this; cards read it, so they always see fresh state
export type SheetCtx = {
  nodes: nodeList;
  blocks: string[];
  currentNode?: string;
  onChange: (nid: string, comp: node["comp"]) => void;
  onSelect: (nid: string) => void;
  onNext: (nid: string) => void;
  onSubmit: () => void;
};
export const SheetContext = createContext<SheetCtx | null>(null);

function isFilled(n: node) {
  return Object.values(n.comp).some((v) => v !== undefined && v !== "");
}

function PlayerCard({ id, node: model }: NodeProps<Record<string, never>>) {
  const ctx = useContext(SheetContext);
  const grafloria = useGrafloria();
  const contentRef = useRef<HTMLDivElement>(null);
  const fieldsRef = useRef<HTMLUListElement>(null);

  // 1. Resize the node box to fit the card content (setSize is a tracked setter)
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const fit = () => {
      const h = Math.ceil(el.offsetHeight);
      if (h > 0 && Math.abs(h - model.size.height) > 1) {
        model.setSize(NODE_W, h);
        grafloria?.renderNow();
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Keep pointer events inside the fields from starting a node drag / pan.
  //    Native listener on purpose: React's stopPropagation would run too late.
  useEffect(() => {
    const el = fieldsRef.current;
    if (!el) return;
    const stop = (e: Event) => e.stopPropagation();
    el.addEventListener("pointerdown", stop);
    el.addEventListener("wheel", stop);
    return () => {
      el.removeEventListener("pointerdown", stop);
      el.removeEventListener("wheel", stop);
    };
  }, []);

  if (!ctx || !ctx.nodes[id]) return null;
  const n = ctx.nodes[id];
  const index = ctx.blocks.indexOf(id);
  const active = id === ctx.currentNode;
  const filled = isFilled(n);

  return (
    <div style={{ height: "100%", boxSizing: "border-box" }}>
      <div
        ref={contentRef}
        className={`rpg-card ${active ? "rpg-card--active" : "rpg-card--idle"}`}
        style={{ width: NODE_W }}
      >
        <span className="rpg-corner rpg-corner--tl">❖</span>
        <span className="rpg-corner rpg-corner--tr">❖</span>
        <span className="rpg-corner rpg-corner--bl">❖</span>
        <span className="rpg-corner rpg-corner--br">❖</span>

        {!active && (
          <div
            className="absolute inset-0 z-10 cursor-pointer"
            onClick={() => ctx.onSelect(id)}
          />
        )}

        <div className={`rpg-seal ${filled ? "rpg-seal--done" : ""}`}>
          {filled ? "✓" : index + 1}
        </div>
        <div className="rpg-banner">
          <h2 className="font-cinzel">{n.name}</h2>
        </div>

        <ul ref={fieldsRef} className="rpg-fields">
          {n.component_types.map((v, i) => {
            const Component = TypeComponents[v.base];
            return (
              <li key={`${i}-${v.name}`} className="rpg-field">
                <div className="rpg-field-label">
                  <span className="rpg-glyph">{GLYPH[v.base] ?? "✦"}</span>
                  <span className="font-cinzel">{v.name ?? v.base}</span>
                </div>
                <div className="rpg-field-body">
                  {Component ? (
                    <Component
                      component={n.comp}
                      setter={(comp: node["comp"]) => ctx.onChange(id, comp)}
                      type_interface={v}
                    />
                  ) : (
                    <p className="text-sm italic">Unsupported type: {String(v.base)}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="rpg-divider"><span /><em>✦</em><span /></div>

        {active ? (
          <div className="flex justify-center">
            <button
              onClick={() => (n.last ? ctx.onSubmit() : ctx.onNext(id))}
              className="rpg-btn font-cinzel"
            >
              {n.last ? "⚒ Forge Character" : "Continue Quest  ➤"}
            </button>
          </div>
        ) : (
          <p className="font-cinzel text-center text-[10px] uppercase tracking-[3px] text-[#6b5535]">
            Click to edit
          </p>
        )}
      </div>
    </div>
  );
}

const nodeTypes = { card: PlayerCard as never }; // cast required by the library's type-erased registry

function specFor(nid: string, i: number) {
  return {
    id: nid,
    type: "card",
    custom: true, // required: routes the node through the HTML layer
    position: { x: i * NODE_GAP, y: 40 },
    size: { width: NODE_W, height: START_H },
    data: {},
  };
}

export default function CharacterFlow({ blocks }: { blocks: string[] }) {
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState(
    blocks.map(specFor),
  );

  // Add/remove nodes when the path changes (e.g. after "Continue Quest")
  useEffect(() => {
    setFlowNodes((all: any[]) => {
      const byId = new Map(all.map((n) => [n.id, n]));
      return blocks.map((nid, i) => byId.get(nid) ?? specFor(nid, i));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks.join("|")]);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <GrafloriaFlow
        nodes={flowNodes}
        onNodesChange={onNodesChange}
        edges={[]}
        nodeTypes={nodeTypes}
      />
    </div>
  );
}
