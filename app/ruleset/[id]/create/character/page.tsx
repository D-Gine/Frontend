"use client";
import { TypeComponents } from "@/components/TypedSetters/utils";
import React, { useEffect, useState } from "react";
import { node, nodeList, adaptNode } from "./node_type";
import { submitCharacter } from "./submit";
import { getNextNode } from "./get_next_node";
import { useRouter } from "next/navigation";

/* ---------- Where each node lives on the sheet ---------- */
type Zone = { id: string; label: string; kind: "tile" | "panel"; match: RegExp };

// Order matters: the first matching zone wins. The last one is the catch-all.
const ZONES: Zone[] = [
  { id: "saves", label: "Saving Throws", kind: "panel", match: /saving|\bsave|sauvegarde/i },
  { id: "skills", label: "Skills", kind: "panel", match: /skill|comp[ée]tence/i },
  { id: "senses", label: "Senses", kind: "panel", match: /sense|vision|\bsens\b/i },
  { id: "vitals", label: "Hit Points & Armor", kind: "panel", match: /hit point|\bhp\b|health|armor class|\bac\b|speed|initiative|vie|vitesse/i },
  { id: "training", label: "Proficiencies & Training", kind: "panel", match: /proficienc|language|tool|armor|weapon|langue|outil|armure|arme/i },
  { id: "str", label: "Strength", kind: "tile", match: /strength|\bstr\b|force/i },
  { id: "dex", label: "Dexterity", kind: "tile", match: /dexterity|\bdex\b|dext/i },
  { id: "con", label: "Constitution", kind: "tile", match: /constitution|\bcon\b/i },
  { id: "int", label: "Intelligence", kind: "tile", match: /intelligence|\bint\b/i },
  { id: "wis", label: "Wisdom", kind: "tile", match: /wisdom|\bwis\b|sagesse/i },
  { id: "cha", label: "Charisma", kind: "tile", match: /charisma|\bcha\b|charisme/i },
  { id: "other", label: "Features & Traits", kind: "panel", match: /./ },
];
const zoneById = (id: string) => ZONES.find((z) => z.id === id)!;
const zoneOf = (name: string) => ZONES.find((z) => z.match.test(name))!.id;
const TILES = ["str", "dex", "con", "int", "wis", "cha"];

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
const mod = (score: number) => {
  const m = Math.floor((score - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
};

/* ---------- Sheet pieces ---------- */
function AbilityTile({
  zone, items, nodes, currentNode, onPick,
}: {
  zone: Zone; items: string[]; nodes: nodeList; currentNode?: string; onPick: (nid: string) => void;
}) {
  const nid = items[items.length - 1];
  const unlocked = !!nid;
  const raw = unlocked ? nodeValue(nodes[nid]) : undefined;
  const score = typeof raw === "number" ? raw : Number(raw);
  const hasScore = unlocked && raw !== undefined && raw !== "" && !Number.isNaN(score);
  const active = unlocked && nid === currentNode;

  return (
    <button
      disabled={!unlocked}
      onClick={() => nid && onPick(nid)}
      className={`dnd-panel dnd-tile ${unlocked ? "dnd-unlock" : "dnd-locked"} ${active ? "dnd-active" : ""}`}
    >
      <span className="dnd-tile-label">{zone.label}</span>
      <span className="dnd-tile-mod">{hasScore ? mod(score) : unlocked ? "…" : "🔒"}</span>
      <span className="dnd-tile-score">{hasScore ? score : "–"}</span>
    </button>
  );
}

function ZonePanel({
  zone, items, nodes, currentNode, onPick,
}: {
  zone: Zone; items: string[]; nodes: nodeList; currentNode?: string; onPick: (nid: string) => void;
}) {
  const unlocked = items.length > 0;
  return (
    <section className={`dnd-panel dnd-zone ${unlocked ? "dnd-unlock" : "dnd-locked"}`}>
      <div className="dnd-zone-body">
        {unlocked ? (
          <ul>
            {items.map((nid) => (
              <li key={nid}>
                <button
                  onClick={() => onPick(nid)}
                  className={`dnd-row ${nid === currentNode ? "dnd-row--active" : ""}`}
                >
                  <span className="dnd-row-name">{nodes[nid].name}</span>
                  <span className={`dnd-row-val ${isFilled(nodes[nid]) ? "" : "dnd-row-val--empty"}`}>
                    {fmt(nodeValue(nodes[nid]))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dnd-sealed">🔒 Sealed</p>
        )}
      </div>
      <h3 className="dnd-zone-title">{zone.label}</h3>
    </section>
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
  const current = currentNode ? nodes[currentNode] : undefined;
  const stepIndex = currentNode ? blocks.indexOf(currentNode) : 0;

  // zone id -> node ids (in path order)
  const byZone: Record<string, string[]> = {};
  for (const nid of blocks) (byZone[zoneOf(nodes[nid].name)] ??= []).push(nid);

  const panelProps = { nodes, currentNode, onPick: setCurrentNode };
  const Z = (zid: string) => (
    <ZonePanel zone={zoneById(zid)} items={byZone[zid] ?? []} {...panelProps} />
  );
  const activeZone = current ? zoneById(zoneOf(current.name)) : undefined;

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

        .dnd-panel { position: relative; background: rgba(31, 21, 2, 0.94); border: 2px solid #b3262d;
          border-radius: 16px; box-shadow: 0 4px 14px rgba(60,20,10,.18); }
        .dnd-panel::before { content:''; position:absolute; inset:4px; border:1px solid rgba(179,38,45,.35); border-radius: 12px; pointer-events:none; }
        .dnd-unlock { animation: unlock .7s ease both; }
        .dnd-locked { border-style: dashed; filter: grayscale(.85); opacity: .55; }
        .dnd-active { animation: glow 2.2s ease-in-out infinite; }

        /* ability tiles */
        .dnd-tile { display:flex; flex-direction:column; align-items:center; padding: 10px 6px 22px; cursor:pointer; text-align:center; }
        .dnd-tile:disabled { cursor: default; }
        .dnd-tile-label { font-size: 11px; font-weight:700; letter-spacing: 2px; text-transform: uppercase; color:#8a6a5a; }
        .dnd-tile-mod { font-size: 34px; font-weight: 700; line-height: 1.3; }
        .dnd-tile-score { position:absolute; bottom:-14px; min-width:44px; padding:2px 10px; font-weight:700; font-size:17px;
          background:#fffbf3; border:2px solid #b3262d; border-radius: 999px; }

        /* zone panels */
        .dnd-zone { padding: 16px 14px 10px; }
        .dnd-zone-body { min-height: 70px; }
        .dnd-zone-title { margin-top: 10px; text-align:center; font-size: 12px; font-weight:700; letter-spacing: 2px; text-transform: uppercase; color:#ab6d0f; }
        .dnd-sealed { text-align:center; padding: 22px 0; font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color:#8a6a5a; }
        .dnd-row { display:flex; width:100%; justify-content:space-between; gap:12px; align-items:center; text-align:left;
          padding: 7px 10px; margin-bottom: 4px; border-radius: 999px; border:1px solid rgba(179,38,45,.45); background:#fff; cursor:pointer; transition: background .2s; }
        .dnd-row:hover { background:#fde9e3; }
        .dnd-row--active { background:#fbd9d0; border-color:#b3262d; }
        .dnd-row-name { font-size: 12px; font-weight:700; letter-spacing:1px; text-transform: uppercase; }
        .dnd-row-val { font-size: 15px; font-weight:700; text-align:right; overflow:hidden; text-overflow:ellipsis; }
        .dnd-row-val--empty { color:#b9a79a; }

        /* editor (dark so the existing light-on-dark setters stay readable) */
        .dnd-editor { background: linear-gradient(180deg,#24140e,#150c08); color:#f0dcae; border:2px solid #b3262d; border-radius:16px;
          box-shadow: 0 10px 30px rgba(40,10,5,.45); padding: 22px; }
        .dnd-editor-tag { font-size: 11px; letter-spacing:3px; text-transform:uppercase; color:#e0836f; }
        .dnd-editor h2 { font-family:'Cinzel',serif; font-size: 24px; color:#f6e3b0; margin: 2px 0 16px; }
        .dnd-field { margin-bottom: 16px; }
        .dnd-field-label { font-size: 12px; letter-spacing:3px; text-transform:uppercase; color:#e6c273; margin-bottom:6px; }
        .dnd-field-body { padding: 14px; font-size: 17px; background: rgba(0,0,0,.35); border:1px solid rgba(230,194,115,.3); border-radius:10px; }
        .dnd-field-body input, .dnd-field-body select { font-size: 17px !important; }
        .dnd-btn { width:100%; padding: 13px; font-weight:700; letter-spacing:3px; text-transform:uppercase; color:#fff;
          background: linear-gradient(180deg,#d23a40,#a01f26); border:1px solid #e06a6f; border-radius: 10px; cursor:pointer; transition: all .2s; }
        .dnd-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 18px rgba(179,38,45,.5); }
      `}</style>

      <div className="sheet min-h-screen w-full">
        {/* Top bar */}
        <header className="flex flex-wrap items-center gap-6 bg-[#1b1b1b] px-6 py-4 text-white">
          <h1 className="font-cinzel text-xl font-black uppercase tracking-[4px]">
            Character Creation
          </h1>
          <span className="text-sm tracking-widest text-[#c9b8a8]">
            {blocks.length} section{blocks.length > 1 ? "s" : ""} unlocked
            {current && <> · Step {stepIndex + 1}</>}
          </span>
        </header>

        <main className="mx-auto flex max-w-[1500px] flex-col gap-5 p-4 lg:p-6">
          {/* Ability scores */}
          <div className="grid grid-cols-3 gap-4 pb-3 lg:grid-cols-6">
            {TILES.map((tid) => (
              <AbilityTile key={tid} zone={zoneById(tid)} items={byZone[tid] ?? []} {...panelProps} />
            ))}
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[270px_300px_minmax(0,1fr)]">
            {/* Left column */}
            <div className="flex flex-col gap-5">
              {Z("vitals")}
              {Z("saves")}
              {Z("senses")}
              {Z("training")}
            </div>

            {/* Middle column */}
            <div className="flex flex-col gap-5">
              {Z("skills")}
              {Z("other")}
            </div>

            {/* Editor: the current step */}
            <div className="order-first lg:sticky lg:top-4 lg:order-none">
              {current && currentNode ? (
                <section className="dnd-editor">
                  <p className="dnd-editor-tag">
                    {activeZone?.label} · Step {stepIndex + 1}
                  </p>
                  <h2>{current.name}</h2>

                  {current.component_types.map((v, i) => {
                    const Component = TypeComponents[v.type];
                    return (
                      <div key={`${currentNode}-${i}-${v.name}`} className="dnd-field">
                        <div className="dnd-field-label">{v.name}</div>
                        <div className="dnd-field-body">
                          {Component ? (
                            <Component
                              component={current.comp}
                              setter={(comp: node["comp"]) =>
                                setNodes((prev) => ({
                                  ...prev,
                                  [currentNode]: { ...prev[currentNode], comp },
                                }))
                              }
                              type_interface={v}
                            />
                          ) : (
                            <p className="text-sm italic">Unsupported type: {String(v.type)}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <button
                    className="dnd-btn"
                    onClick={async () => {
                      if (current.last) {
                        const res = await submitCharacter(id, "bob", currentPath, nodes);
                        router.push(`/characters/${res.id}`);
                      } else {
                        getNextNode(id, nodes, currentNode, currentPath, setNodes, setCurrentNode, setCurrentPath);
                      }
                    }}
                  >
                    {current.last ? "Forge Character" : "Unlock next section ➤"}
                  </button>
                </section>
              ) : (
                <p className="py-20 text-center italic text-[#8a6a5a]">
                  The ancient scrolls are loading...
                </p>
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}