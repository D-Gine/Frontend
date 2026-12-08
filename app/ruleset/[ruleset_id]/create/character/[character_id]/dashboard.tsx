"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import dynamic from "next/dynamic";
import type { WidgetProps } from "@grafloria/react";

export type GrafloriaItem = {
  x?: number;
  y?: number;
  span?: number;
  rows?: number;
  w?: number;
  h?: number;
  pinned?: boolean;
};

export type Grafloria = {
  columns?: number;
  options?: Record<string, unknown>;
  layout?: "grid" | "split";
  static?: boolean;
  items?: Record<string, GrafloriaItem>;
};

export type Block = {
  id: string;
  logo: string;
  name: string;
  description: string;
  components: {
    static: boolean;
    id: string;
  }[];
  variant?: string;
  inputs?: Record<string, unknown>;
  // The character can be forged without filling this block.
  optional?: boolean;
  // Step of a block that depends on nothing: the front opens it from the start,
  // outside of the creation path (what the API gives for a node).
  free?: {
    // the character cannot be forged until this step is filled
    required?: boolean;
    node_id: string;
    template_id: string;
    name: string;
    description?: string;
    type: unknown;
  };
};

export type Theme = {
    colors?: {
    page?: string;
    panel?: string;
    accent?: string;
    text?: string;
    highlight?: string;
    paper?: string;
    ink?: string;
    locked?: string;
    gold?: string;
    seal?: string;
  };
  fonts?: {
    body?: string;
    heading?: string;
    import?: string;
  };
  background?: {
    image?: string;
    overlay?: string;
    size?: string;
    position?: string;
  };
};

// A named zone of the sheet: its blocks sit on a grid of 24 columns (w = columns
// taken, rows = grid rows taken) and each card is as tall as its content.
export type SheetSection = {
  id: string;
  name: string;
  blocks: { id: string; w?: number; rows?: number }[];
};

export type Dashboard = {
  grafloria: Grafloria;
  blocks: Block[];
  theme?: Theme;
  sections?: SheetSection[];
};

export async function fetchDashboard(id: string): Promise<Dashboard> {
  const resp = await fetch(`/api/${id}/dashboard`);
  if (!resp.ok) throw new Error(`dashboard: HTTP ${resp.status}`);
  const json = await resp.json();
  const body = json.body ?? json;
  console.log(body);
  return {
    grafloria: body.grafloria ?? {},
    blocks: body.blocks ?? [],
    theme: body.theme ?? {},
    sections: Array.isArray(body.sections) ? body.sections : undefined,
  };
}

const GrafloriaDashboard = dynamic(
  () => import("@grafloria/react").then((m) => m.GrafloriaDashboard),
  { ssr: false },
);

const BlockRenderContext = createContext<(block: Block) => React.ReactNode>(
  () => null,
);

function BlockWidget({ data }: WidgetProps<Block>) {
  const render = useContext(BlockRenderContext);
  return <div className="gf-widget">{render(data)}</div>;
}

const WIDGET_TYPES = { block: BlockWidget as never };

function toWidgets(grafloria: Grafloria, blocks: Block[]) {
  return blocks.map((block) => {
    const { span, w, rows, h, x, y, pinned } =
      grafloria.items?.[block.id] ?? {};
    return {
      id: block.id,
      kind: "block",
      span: span ?? w ?? 4,
      rows: rows ?? h ?? 2,
      ...(x !== undefined && y !== undefined && { x, y }),
      ...(pinned !== undefined && { pinned }),
      data: block,
    };
  });
}

function DashboardBoard({
  grafloria,
  blocks,
  render,
}: {
  grafloria: Grafloria;
  blocks: Block[];
  render: (block: Block) => React.ReactNode;
}) {
  const widgets = useMemo(
    () => toWidgets(grafloria, blocks),
    [grafloria, blocks],
  );
  const options = useMemo(
    () => ({
      columns: grafloria.columns ?? 12,
      gap: 16,
      sizing: "grow",
      rowHeight: 130,
      ...grafloria.options,
    }),
    [grafloria],
  );

  const boardHeight = useMemo(() => {
    const { rowHeight, gap, sizing } = options as {
      rowHeight: number;
      gap: number;
      sizing: string;
    };
    if (sizing !== "grow") return undefined;
    const rows = Math.max(
      0,
      ...widgets.map((w) => ((w as { y?: number }).y ?? 0) + w.rows),
    );
    return rows > 0 ? rows * (rowHeight + gap) + gap : undefined;
  }, [options, widgets]);

  const boardRef = useRef<HTMLDivElement>(null);
  const isStatic = grafloria.static ?? true;
  useEffect(() => {
    const board = boardRef.current;
    if (!board || !isStatic) return;
    const letPageScroll = (e: WheelEvent) => e.stopPropagation();
    board.addEventListener("wheel", letPageScroll, { capture: true });
    return () =>
      board.removeEventListener("wheel", letPageScroll, { capture: true });
  }, [isStatic]);

  return (
    <BlockRenderContext.Provider value={render}>
      <div
        ref={boardRef}
        className="gf-board"
        style={
          boardHeight
            ? ({ "--sheet-board-h": `${boardHeight}px` } as React.CSSProperties)
            : undefined
        }
      >
        <GrafloriaDashboard
          widgets={widgets as never}
          options={options as never}
          widgetTypes={WIDGET_TYPES}
          static={grafloria.static ?? true}
          {...(grafloria.layout && { layout: grafloria.layout })}
        />
      </div>
    </BlockRenderContext.Provider>
  );
}

function SectionBoard({
  sections,
  blocks,
  render,
}: {
  sections: SheetSection[];
  blocks: Block[];
  render: (block: Block) => React.ReactNode;
}) {
  const byId = new Map(blocks.map((b) => [b.id, b]));
  const placed = new Set(sections.flatMap((s) => s.blocks.map((b) => b.id)));
  // a block that no section lists is not lost: it goes in a last zone
  const rest = blocks.filter((b) => !placed.has(b.id));
  const all: SheetSection[] = rest.length
    ? [...sections, { id: "others", name: "Others", blocks: rest.map((b) => ({ id: b.id, w: 8 })) }]
    : sections;

  return (
    <div className="sheet-sections">
      {all.map((section) => {
        const cells = section.blocks.flatMap((ref) => {
          const block = byId.get(ref.id);
          return block ? [{ block, w: ref.w ?? 8, rows: ref.rows ?? 1 }] : [];
        });
        if (cells.length === 0) return null;
        return (
          <section key={section.id} className="sheet-section" aria-labelledby={`sheet-section-${section.id}`}>
            <h2 id={`sheet-section-${section.id}`} className="sheet-section-title">
              <span>{section.name}</span>
            </h2>
            <div className="sheet-section-grid">
              {cells.map(({ block, w, rows }) => (
                <div
                  key={block.id}
                  className="sheet-cell"
                  style={{ "--w": w, "--rows": rows } as React.CSSProperties}
                >
                  {render(block)}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function renderDashboard(
  grafloria: Grafloria,
  blocks: Block[],
  render: (block: Block) => React.ReactNode,
  sections?: SheetSection[],
): React.ReactNode {
  if (sections && sections.length > 0) {
    return <SectionBoard sections={sections} blocks={blocks} render={render} />;
  }
  return (
    <DashboardBoard grafloria={grafloria} blocks={blocks} render={render} />
  );
}

const safeCss = (v?: string) =>
  v && !/[;{}<>]|url\(|expression\(/i.test(v) ? v.trim() : undefined;

function safeUrl(u?: string): string | undefined {
  if (!u || !/^(https?:\/\/|\/)/.test(u)) return undefined;
  return encodeURI(u)
    .replace(/'/g, "%27")
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29");
}

export function themeOverrides(theme: Theme = {}): {
  style: React.CSSProperties;
  fontImport: string;
} {
  const { colors: c = {}, fonts: f = {}, background: b = {} } = theme;
  const image = safeUrl(b.image);

  const vars: Record<string, string | undefined> = {
    "--bg": safeCss(c.page),
    "--accent": safeCss(c.accent),
    "--wood-dark": safeCss(c.panel),
    "--cream": safeCss(c.text),
    "--cream-soft": safeCss(c.highlight),
    "--font-body": safeCss(f.body),
    "--font-heading": safeCss(f.heading),
    "--sheet-veil": safeCss(b.overlay),
    "--sheet-bg-size": safeCss(b.size),
    "--sheet-bg-position": safeCss(b.position),
    "--sheet-image": image && `url("${image}")`,
    "--ink": safeCss(c.ink),
    "--sheet-paper": safeCss(c.paper),
    "--sheet-locked": safeCss(c.locked),
    "--sheet-gold": safeCss(c.gold),
    "--seal": safeCss(c.seal),
  };

  const style = Object.fromEntries(
    Object.entries(vars).filter(([, value]) => value !== undefined),
  ) as React.CSSProperties;

  const fontImport = f.import?.startsWith("https://fonts.googleapis.com/")
    ? f.import.replace(/['")\\;\s]/g, "")
    : "";

  return { style, fontImport };
}
