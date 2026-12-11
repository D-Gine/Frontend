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
import { compactSheet, type SheetBlock } from "./sheet_layout";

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

export type Dashboard = {
  grafloria: Grafloria;
  blocks: Block[];
  theme?: Theme;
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
  };
}

const GrafloriaDashboard = dynamic(
  () => import("@grafloria/react").then((m) => m.GrafloriaDashboard),
  { ssr: false },
);

/** The picture of the chosen class, shown at the top of the hero block. */
export const HeroArtContext = createContext<string | undefined>(undefined);

/** The buttons (forge, generate) put on the top left of the hero block. */
export const HeroActionsContext = createContext<React.ReactNode>(null);

const BlockRenderContext = createContext<(block: Block) => React.ReactNode>(
  () => null,
);

function BlockWidget({ data }: WidgetProps<SheetBlock>) {
  const render = useContext(BlockRenderContext);
  const art = useContext(HeroArtContext);
  const actions = useContext(HeroActionsContext);
  // a group: its blocks share one panel
  if (data.members) {
    return (
      <div className="gf-widget">
        <div className="sheet-panel sheet-group" data-group={data.id}>
          {data.id === "hero" && art && (
            <div className="sheet-group-art" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={art} src={art} alt="" />
            </div>
          )}
          {data.id === "hero" && actions && <div className="sheet-hero-actions">{actions}</div>}
          {data.members.map((m) => (
            <div key={m.id} className="sheet-group-cell" style={{ gridArea: m.id }}>
              {render(m)}
            </div>
          ))}
        </div>
      </div>
    );
  }
  return <div className="gf-widget">{render(data)}</div>;
}

/** Rows of the grid are this much of their configured height: less scrolling. */
const ROW_SCALE = 0.8;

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

const FIT_MIN_ROW = 9;
// below this width of window the sheet keeps taller rows and the page scrolls
const FIT_MIN_WIDTH = 1100;

function useWideWindow() {
  const [wide, setWide] = React.useState(true);
  useEffect(() => {
    const check = () => setWide(window.innerWidth >= FIT_MIN_WIDTH);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return wide;
}
const FIT_BOTTOM = 10;

// Height left for the board between its top and the bottom of the window.
function useFitRoom(on: boolean) {
  const [room, setRoom] = React.useState(0);
  useEffect(() => {
    if (!on) return;
    const measure = () => {
      const board = document.querySelector(".gf-board");
      if (!board) return;
      const top = board.getBoundingClientRect().top + window.scrollY;
      setRoom(Math.floor(window.innerHeight - top - FIT_BOTTOM));
    };
    measure();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(measure, 150);
    };
    window.addEventListener("resize", later);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", later);
    };
  }, [on]);
  return room;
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
  const fit = !!(grafloria.options as { fit?: boolean } | undefined)?.fit;
  const rowCount = useMemo(
    () => Math.max(0, ...widgets.map((w) => ((w as { y?: number }).y ?? 0) + w.rows)),
    [widgets],
  );
  // the room left under the board in the window: the rows are cut to fit in it
  const room = useFitRoom(fit);
  const options = useMemo(() => {
    const merged = {
      columns: grafloria.columns ?? 12,
      gap: 16,
      sizing: "grow",
      rowHeight: 130,
      ...grafloria.options,
    };
    delete (merged as { fit?: boolean }).fit;
    if (fit && room && rowCount > 0) {
      const gap = Number(merged.gap);
      const row = Math.floor(((room - gap * (rowCount + 1)) / rowCount) * 100) / 100;
      return { ...merged, rowHeight: Math.max(FIT_MIN_ROW, row) };
    }
    // the sheet is drawn a little tighter than the rows of the ruleset's config
    return { ...merged, rowHeight: Math.round(Number(merged.rowHeight) * ROW_SCALE) };
  }, [grafloria, fit, room, rowCount]);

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
    // the board does not take the wheel (the page scrolls), except to scroll a list that is
    // longer than its block, under the button that covers the block
    const letPageScroll = (e: WheelEvent) => {
      e.stopPropagation();
      const block = (e.target as HTMLElement | null)?.closest?.(".sheet-block");
      const list = block?.querySelector<HTMLElement>(":scope > .sheet-rows, :scope > .sheet-display");
      if (!list || list.scrollHeight <= list.clientHeight + 1) return;
      const atEnd =
        e.deltaY > 0
          ? list.scrollTop + list.clientHeight >= list.scrollHeight - 1
          : list.scrollTop <= 0;
      if (atEnd) return;
      list.scrollTop += e.deltaY;
      e.preventDefault();
    };
    board.addEventListener("wheel", letPageScroll, { capture: true, passive: false });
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
          // the grid reads its row height once: it is mounted again when the window is resized
          key={String((options as { rowHeight: number }).rowHeight)}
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

export function renderDashboard(
  grafloria: Grafloria,
  blocks: Block[],
  render: (block: Block) => React.ReactNode,
): React.ReactNode {
  return <CompactBoard grafloria={grafloria} blocks={blocks} render={render} />;
}

function CompactBoard(props: {
  grafloria: Grafloria;
  blocks: Block[];
  render: (block: Block) => React.ReactNode;
}) {
  // the sheet is cut to the window only when the window is wide enough for its columns
  const fit = useWideWindow();
  const compact = useMemo(
    () => compactSheet(props.grafloria, props.blocks, fit),
    [props.grafloria, props.blocks, fit],
  );
  return (
    <DashboardBoard
      grafloria={compact?.grafloria ?? props.grafloria}
      blocks={compact?.blocks ?? props.blocks}
      render={props.render}
    />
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
