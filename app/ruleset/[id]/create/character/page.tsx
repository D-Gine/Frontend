"use client";
import { TypeComponents } from "@/components/TypedSetters/utils";
import React, { useEffect, useState } from "react";
import { node, nodeList, adaptNode } from "./node_type";
import { submitCharacter } from "./submit";
import { getNextNode } from "./get_next_node";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import type { CanvasNode } from "@/app/components/DrawflowCanvas";

const DrawflowCanvas = dynamic(
  () => import("@/app/components/DrawflowCanvas"),
  { ssr: false },
);

const NODE_W = 520;
const NODE_GAP = 620;

// Icône affichée devant chaque champ, selon son type
const GLYPH: Record<string, string> = {
  int: "🎲",
  number: "🎲",
  dictionary: "📜",
  enum: "⚔️",
};

function isFilled(n: node) {
  return Object.values(n.comp).some((v) => v !== undefined && v !== "");
}

function NodeCard({
  index,
  node,
  active,
  onChange,
  onSelect,
  onNext,
  onSubmit,
}: {
  index: number;
  node: node;
  active: boolean;
  onChange: (comp: node["comp"]) => void;
  onSelect: () => void;
  onNext: () => void;
  onSubmit: () => void;
}) {
  const filled = isFilled(node);
  return (
    <div
      className={`rpg-card ${active ? "rpg-card--active" : "rpg-card--idle"}`}
      style={{ width: NODE_W }}
    >
      {/* ornements d'angle */}
      <span className="rpg-corner rpg-corner--tl">❖</span>
      <span className="rpg-corner rpg-corner--tr">❖</span>
      <span className="rpg-corner rpg-corner--bl">❖</span>
      <span className="rpg-corner rpg-corner--br">❖</span>

      {/* les cartes inactives sont cliquables pour y revenir */}
      {!active && <div className="absolute inset-0 z-10 cursor-pointer" onClick={onSelect} />}

      {/* médaillon d'étape */}
      <div className={`rpg-seal ${filled ? "rpg-seal--done" : ""}`}>
        {filled ? "✓" : index + 1}
      </div>

      {/* bannière de titre */}
      <div className="rpg-banner">
        <h2 className="font-cinzel">{node.name}</h2>
      </div>

      <ul className="rpg-fields">
        {node.component_types.map((v, i) => {
          const Component = TypeComponents[v.type];
          return (
            <li key={`${i}-${v.name}`} className="rpg-field">
              <div className="rpg-field-label">
                <span className="rpg-glyph">{GLYPH[v.type] ?? "✦"}</span>
                <span className="font-cinzel">{v.name}</span>
              </div>
              <div className="rpg-field-body">
                {Component ? (
                  <Component component={node.comp} setter={onChange} type_interface={v} />
                ) : (
                  <p className="text-sm italic">Type non supporté : {String(v.type)}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="rpg-divider">
        <span />
        <em>✦</em>
        <span />
      </div>

      {active ? (
        <div className="flex justify-center">
          <button onClick={node.last ? onSubmit : onNext} className="rpg-btn font-cinzel">
            {node.last ? "⚒ Forge Character" : "Continue Quest  ➤"}
          </button>
        </div>
      ) : (
        <p className="font-cinzel text-center text-[10px] uppercase tracking-[3px] text-[#6b5535]">
          Cliquer pour modifier
        </p>
      )}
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

  const [nodes, setNodes] = useState<nodeList>({});
  const [currentNode, setCurrentNode] = useState<string | undefined>(undefined);
  const [currentPath, setCurrentPath] = useState<string[]>([]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const resp = await fetch(`/api/ruleset/first_node?ruleset_id=${id}`);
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
    return () => {
      cancelled = true;
    };
  }, [id]);

  const blocks = currentPath.filter((nid) => nodes[nid]);
  const stepIndex = currentNode ? blocks.indexOf(currentNode) : 0;
  const totalSteps = blocks.length;
  const pct = totalSteps ? ((stepIndex + 1) / totalSteps) * 100 : 0;

  const canvasNodes: CanvasNode[] = blocks.map((nid, i) => ({
    id: nid,
    x: i * NODE_GAP,
    y: 40,
    inputs: 0,
    outputs: 0,
    component: (
      <NodeCard
        index={i}
        node={nodes[nid]}
        active={nid === currentNode}
        onChange={(comp) =>
          setNodes((prev) => ({ ...prev, [nid]: { ...prev[nid], comp } }))
        }
        onSelect={() => setCurrentNode(nid)}
        onNext={() =>
          getNextNode(id, nodes, nid, currentPath, setNodes, setCurrentNode, setCurrentPath)
        }
        onSubmit={async () => {
          const res = await submitCharacter(id, "bob", currentPath, nodes);
          router.push(`/characters/${res.id}`);
        }}
      />
    ),
  }));

  const canvasLinks: CanvasLink[] = blocks
    .slice(1)
    .map((nid, i) => ({ from: blocks[i], to: nid }));

  const HeightWindow = window.innerHeight - 66;
  const WidthWindow = window.innerWidth - 66;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;900&family=Crimson+Text:ital,wght@0,400;0,600;1,400&display=swap');
        .font-cinzel  { font-family: 'Cinzel', serif; }
        .font-crimson { font-family: 'Crimson Text', Georgia, serif; }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        @keyframes pulseGlow { 0%,100% { box-shadow: 0 0 25px rgba(201,163,90,.25), 0 10px 40px rgba(0,0,0,.7); } 50% { box-shadow: 0 0 45px rgba(201,163,90,.45), 0 10px 40px rgba(0,0,0,.7); } }
        .progress-fill { background: linear-gradient(90deg,#7a5c20,#c9a35a,#7a5c20); background-size: 200% auto; animation: shimmer 2s linear infinite; transition: width .5s ease; }

        /* ---------- Carte RPG ---------- */
        .rpg-card {
          position: relative;
          padding: 54px 26px 22px;
          text-align: left;
          color: #e8d5a3;
          background:
            radial-gradient(ellipse at top, rgba(160,120,48,.12), transparent 60%),
            linear-gradient(180deg, #1c130a 0%, #110c06 100%);
          border: 2px solid #a07830;
          border-radius: 6px;
          outline: 1px solid rgba(201,163,90,.35);
          outline-offset: -9px;
          transition: opacity .3s, filter .3s;
        }
        .rpg-card--active { animation: pulseGlow 3.5s ease-in-out infinite; border-color: #c9a35a; }
        .rpg-card--idle { opacity: .6; filter: saturate(.6); box-shadow: 0 10px 40px rgba(0,0,0,.7); }
        .rpg-card--idle:hover { opacity: .9; filter: none; }

        .rpg-corner { position: absolute; color: #c9a35a; font-size: 14px; line-height: 1; text-shadow: 0 0 8px rgba(201,163,90,.6); }
        .rpg-corner--tl { top: 3px; left: 5px; } .rpg-corner--tr { top: 3px; right: 5px; }
        .rpg-corner--bl { bottom: 3px; left: 5px; } .rpg-corner--br { bottom: 3px; right: 5px; }

        .rpg-seal {
          position: absolute; top: -20px; left: 50%; transform: translateX(-50%);
          width: 42px; height: 42px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Cinzel', serif; font-weight: 900; font-size: 16px;
          color: #c9a35a; background: radial-gradient(circle at 35% 30%, #3a2a10, #14100a);
          border: 2px solid #a07830; box-shadow: 0 0 14px rgba(0,0,0,.8); z-index: 2;
        }
        .rpg-seal--done { color: #1a1208; background: radial-gradient(circle at 35% 30%, #e6c273, #a07830); }

        .rpg-banner {
          position: absolute; top: 10px; left: 50%; transform: translateX(-50%);
          min-width: 60%; padding: 6px 34px; text-align: center;
          background: linear-gradient(180deg, #7a5c20, #4a3512);
          clip-path: polygon(0 0, 100% 0, calc(100% - 14px) 50%, 100% 100%, 0 100%, 14px 50%);
          margin-top: 22px;
        }
        .rpg-banner h2 { font-size: 15px; letter-spacing: 4px; text-transform: uppercase; color: #f3dfa6; text-shadow: 0 1px 3px rgba(0,0,0,.9); }

        .rpg-fields { list-style: none; margin: 14px 0 0; padding: 0; display: flex; flex-direction: column; gap: 18px; }
        .rpg-field-label { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
        .rpg-field-label .font-cinzel { font-size: 15px; letter-spacing: 3px; text-transform: uppercase; color: #e6c273; }
        .rpg-glyph { font-size: 22px; filter: drop-shadow(0 0 6px rgba(201,163,90,.5)); }
        .rpg-field-body {
          padding: 14px; font-size: 18px; color: rgba(250,225,160,.8);
          background: rgba(6,4,2,.55);
          border: 1px solid rgba(160,120,48,.35);
          border-radius: 4px; box-shadow: inset 0 2px 10px rgba(0,0,0,.6);
        }
        .rpg-field-body input, .rpg-field-body select { font-size: 18px !important; }

        .rpg-divider { display: flex; align-items: center; gap: 12px; margin: 22px 0 16px; }
        .rpg-divider span { flex: 1; height: 1px; background: linear-gradient(90deg, transparent, rgba(201,163,90,.5), transparent); }
        .rpg-divider em { color: #c9a35a; font-style: normal; }

        .rpg-btn {
          padding: 12px 34px; font-size: 13px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase;
          color: #1a1208; border: 1px solid #e6c273; border-radius: 3px; cursor: pointer;
          background: linear-gradient(135deg,#a07830 0%,#e6c273 50%,#a07830 100%);
          transition: all .25s;
        }
        .rpg-btn:hover { transform: translateY(-2px); box-shadow: 0 0 28px rgba(201,163,90,.55), 0 6px 18px rgba(0,0,0,.5); }

        /* ---------- Canvas Drawflow ---------- */
        .parent-drawflow {
          background-color: #0a0805;
          background-image: radial-gradient(rgba(201,163,90,.16) 1px, transparent 1px);
          background-size: 30px 30px;
        }
        .parent-drawflow .drawflow .drawflow-node.box {
          width: auto; min-height: 0; padding: 0; background: transparent;
          border: none; box-shadow: none; color: inherit; display: block;
        }
        .parent-drawflow .drawflow .drawflow-node.box.selected { background: transparent; box-shadow: none; }
          stroke: #c9a35a; stroke-width: 4px; stroke-dasharray: 10 7;
          filter: drop-shadow(0 0 5px rgba(201,163,90,.6));
        }
      `}</style>

      <div className={`font-crimson flex h-screen w-screen flex-col overflow-hidden bg-[#0a0805]`}>
        {/* Barre du haut compacte */}
        <header className="z-20 flex shrink-0 items-center gap-8 border-b-2 border-[#7a5c20] bg-[rgba(10,8,5,0.95)] px-6 py-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl text-[#c9a35a]">⚜</span>
            <h1
              className="font-cinzel text-xl font-black uppercase tracking-[5px] text-[#c9a35a]"
              style={{ textShadow: "0 0 30px rgba(201,163,90,0.4)" }}
            >
              Character Forge
            </h1>
          </div>

          <div className="w-64">
            <div className="mb-1 flex justify-between">
              <span className="font-cinzel text-[10px] tracking-widest text-[#c9a35a]">PROGRESS</span>
              <span className="font-cinzel text-[10px] tracking-widest text-[#8b7045]">
                {totalSteps ? stepIndex + 1 : 0} / {totalSteps}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[rgba(100,80,45,0.25)]">
              <div className="progress-fill h-full rounded-full" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <nav className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
            {blocks.map((nid, i) => (
              <button
                key={nid}
                onClick={() => setCurrentNode(nid)}
                className={[
                  "font-cinzel shrink-0 rounded-sm border px-3 py-1.5 text-[10px] uppercase tracking-wide transition-all",
                  nid === currentNode
                    ? "border-[#c9a35a] bg-[rgba(160,120,48,0.25)] text-[#e6c273]"
                    : "border-[rgba(100,80,45,0.4)] text-[#8b7045] hover:text-[#c9a35a]",
                ].join(" ")}
              >
                {i + 1}. {nodes[nid].name}
              </button>
            ))}
          </nav>
        </header>

        {/* Canvas plein écran */}
        <main className="relative min-h-0 flex-1">
          {canvasNodes.length > 0 ? (
            <DrawflowCanvas
              nodes={canvasNodes}
              focusId={currentNode}
              nodeWidth={NODE_W}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <p className="animate-pulse text-base italic text-[#6b5535]">
                The ancient scrolls are loading...
              </p>
            </div>
          )}
          <p className="font-cinzel pointer-events-none absolute bottom-3 right-4 text-[10px] uppercase tracking-[3px] text-[#4a3820]">
            Glisser pour naviguer · Ctrl + molette pour zoomer
          </p>
        </main>
      </div>
    </>
  );
}