"use client";
import React, { createContext, useContext, useMemo } from "react";
import dynamic from "next/dynamic";
import type { WidgetProps } from "@grafloria/react";

// Position of a block
export type GrafloriaItem = {
  x?: number;
  y?: number;
  span?: number; // columns (default 4)
  rows?: number; // lines (default 2)
  w?: number; // span alias
  h?: number; // rows alias
  pinned?: boolean;
};

export type Grafloria = {
  columns?: number; // options.columns alias (default 12)
  options?: Record<string, unknown>; // given to <GrafloriaDashboard options>
  layout?: "grid" | "split";
  static?: boolean; // true by default : read-only if true
  items?: Record<string, GrafloriaItem>; // key is each block id 
};

export type Block = {
  id: string;
  logo: string; // emoji or image URL
  name: string;
  description: string;
  nodes: string[]; // UUID4 of the nodes in the block
};

/**
 * Visual theme of the sheet
 * Every value is optionnal and each missing one will fall back to the DEFAULT_THEME
 */
export type Theme = {
  colors?: {
    page?: string; // background page
    panel?: string; // modal background
    accent?: string; // borders/buttons
    text?: string; // color of the text
    highlight?: string; // labels
    paper?: string; // background of values inputs
    ink?: string; // text of values inputs
  };
  fonts?: {
    body?: string; // global font family
    heading?: string; // titles font family
    import?: string; // URL Google Fonts (https://fonts.googleapis.com/...)
  };
  background?: {
    image?: string; // http(s) URL or path /...
    overlay?: string; // CSS color over the image
    size?: string; // default cover
    position?: string; // default center
    fixed?: boolean; // default true
  };
};

export type Dashboard = { grafloria: Grafloria; blocks: Block[]; theme?: Theme };

/* ---------- Fetching dashboard ---------- */
export async function fetchDashboard(id: string): Promise<Dashboard> {
  const resp = await fetch(`/api/${id}/dashboard`);
  if (!resp.ok) throw new Error(`dashboard: HTTP ${resp.status}`);
  const json = await resp.json();
  const body = json.body ?? json;
  return { grafloria: body.grafloria ?? {}, blocks: body.blocks ?? [], theme: body.theme ?? {} };
}

// block component
function renderBlock (block : Block) {
    return (
        <div style={{ height: "100%", backgroundColor:"#c9c9c923", borderRadius:"8px", border:"2px solid #260000c0", alignContent:"center", textAlign:"center"}} >
            <div className="blockLogo" style={{ position:"absolute", top:"20%", left:"49%" }}>
                {block.logo}
            </div>
            <div className="blockTitle" style={{ fontStyle:"", fontFamily:"", fontWeight:"800", color:"#2b1000eb"}}>
                {block.name}
            </div>
            <div className="blockDescription" style={{ fontFamily:"cursive", color:"#2b1000eb" }}>
                {block.description}
            </div>
        </div>
    );
}

/* ---------- Grafloria rendering sheet ---------- */

const GrafloriaDashboard = dynamic(
  () => import("@grafloria/react").then((m) => m.GrafloriaDashboard),
  { ssr: false }
);

const BlockRenderContext = createContext<(block: Block) => React.ReactNode>(() => null);

function BlockWidget({ data }: WidgetProps<Block>) {
//   const renderBlock = useContext(BlockRenderContext);
//   return <div style={{ height: "100%", overflow: "auto" }}>{renderBlock(data)}</div>;
  return renderBlock(data);
}

// kind "block" -> React component 
const WIDGET_TYPES = { block: BlockWidget as never };

/** Block + grafloria.items[block.id]  ->  widget Grafloria { id, kind, span, rows, x?, y?, data } */
function toWidgets(grafloria: Grafloria, blocks: Block[]) {
  return blocks.map((block) => {
    const it = grafloria.items?.[block.id] ?? {};
    return {
      id: block.id,
      kind: "block",
      span: it.span ?? it.w ?? 4,
      rows: it.rows ?? it.h ?? 2,
      ...(it.x !== undefined && it.y !== undefined ? { x: it.x, y: it.y } : {}),
      ...(it.pinned !== undefined ? { pinned: it.pinned } : {}),
      data: block,
    };
  });
}

function DashboardBoard({
  grafloria, blocks, renderBlock,
}: {
  grafloria: Grafloria;
  blocks: Block[];
  renderBlock: (block: Block) => React.ReactNode;
}) {
  // Read only once on grafloria loading
  const widgets = useMemo(() => toWidgets(grafloria, blocks), [grafloria, blocks]);
  const options = useMemo(
    () => ({ columns: grafloria.columns ?? 12, gap: 16, sizing: "grow", rowHeight: 130, ...grafloria.options }),
    [grafloria]
  );

  return (
    <BlockRenderContext.Provider value={renderBlock}>
      {/* Grafloria a besoin d'un conteneur à hauteur définie */}
      <div className="gf-board" style={{ height: "calc(100vh - 64px - 3rem)", minHeight: 480 }}>
        <GrafloriaDashboard
          widgets={widgets as never}
          options={options as never}
          widgetTypes={WIDGET_TYPES}
          static={grafloria.static ?? true}
          {...(grafloria.layout ? { layout: grafloria.layout } : {})}
        />
      </div>
    </BlockRenderContext.Provider>
  );
}

/* ---------- Rendering dashboard ---------- */
export function renderDashboard(
  grafloria: Grafloria,
  blocks: Block[],
  renderBlock: (block: Block) => React.ReactNode
): React.ReactNode {
  return <DashboardBoard grafloria={grafloria} blocks={blocks} renderBlock={renderBlock} />;
}

/* ---------- theme ---------- */

export const DEFAULT_THEME = {
  colors: {
    page: "#3d2807",
    panel: "#1f1502",
    accent: "#b3262d",
    text: "#f0dcae",
    highlight: "#e6c273",
    paper: "#ffffff",
    ink: "#2a1a14",
  },
  fonts: {
    body: "'Roboto Condensed', sans-serif",
    heading: "'Cinzel', serif",
    import:
      "https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@400;700&family=Cinzel:wght@600;700;900&display=swap",
  },
  background: { size: "cover", position: "center", fixed: true },
};

const DEFAULT_GLOW =
  "radial-gradient(ellipse at 15% 10%, rgba(255,214,170,.55), transparent 55%), " +
  "radial-gradient(ellipse at 85% 85%, rgba(230,120,90,.30), transparent 55%)";

// Escaping urls
function safeUrl(u?: string): string | undefined {
  if (!u || !/^(https?:\/\/|\/)/.test(u)) return undefined;
  return encodeURI(u).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29");
}

// transforms theme section of the json
export function resolveTheme(theme: Theme = {}): { style: React.CSSProperties; fontImport: string } {
  const c = { ...DEFAULT_THEME.colors, ...theme.colors };
  const f = { ...DEFAULT_THEME.fonts, ...theme.fonts };
  const b = { ...DEFAULT_THEME.background, ...theme.background };

  const image = safeUrl(b.image);
  const layers = image
    ? [
        `linear-gradient(${b.overlay ?? "rgba(0,0,0,.45)"}, ${b.overlay ?? "rgba(0,0,0,.45)"})`,
        `url("${image}") ${b.position} / ${b.size}${b.fixed ? " fixed" : ""}`,
      ]
    : [DEFAULT_GLOW];

  const fontImport = f.import.startsWith("https://fonts.googleapis.com/")
    ? f.import.replace(/['")\\;\s]/g, "")
    : DEFAULT_THEME.fonts.import;

  const style = {
    "--c-page": c.page,
    "--c-panel": c.panel,
    "--c-accent": c.accent,
    "--c-text": c.text,
    "--c-highlight": c.highlight,
    "--c-paper": c.paper,
    "--c-ink": c.ink,
    "--font-body": f.body,
    "--font-heading": f.heading,
    "--sheet-bg": `${layers.join(", ")}, ${c.page}`,
  } as React.CSSProperties;

  return { style, fontImport };
}
