"use client";
import { ReactNode, useEffect, useRef } from "react";
import Drawflow from "drawflow";
import { createRoot, Root } from "react-dom/client";
import "drawflow/dist/drawflow.min.css";

export type CanvasNode = {
  id: string;
  x: number;
  y: number;
  inputs?: number;
  outputs?: number;
  className?: string;
  component: ReactNode;
};
export type CanvasLink = { from: string; to: string };

type Props = {
  nodes: CanvasNode[];
  links?: CanvasLink[];
  focusId?: string; // node à centrer
  nodeWidth?: number;
  mode?: "fixed" | "edit" | "view";
  className?: string;
};

export default function DrawflowCanvas({
  nodes,
  links = [],
  focusId,
  nodeWidth = 460,
  mode = "fixed",
  className = "",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null); // eslint-disable-line
  const roots = useRef<Record<string, Root>>({});
  const dfIds = useRef<Record<string, number>>({});
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;

  // 1. Init (une seule fois)
  useEffect(() => {
    if (editorRef.current || !containerRef.current) return;
    const editor = new Drawflow(containerRef.current);
    editor.reroute = false;
    editor.editor_mode = mode;
    editor.start();
    editorRef.current = editor;
  }, [mode]);

  // 2. Structure : on ne reconstruit que si les ids/positions/liens changent
  const structureKey =
    nodes
      .map((n) => `${n.id}@${n.x},${n.y}:${n.inputs ?? 0}${n.outputs ?? 0}`)
      .join("|") +
    "#" +
    links.map((l) => `${l.from}>${l.to}`).join("|");

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const old = Object.values(roots.current);
    setTimeout(() => old.forEach((r) => r.unmount()), 0);
    roots.current = {};
    dfIds.current = {};
    editor.clear();

    nodesRef.current.forEach((n) => {
      const mountId = `df-node-root-${n.id}`;
      const dfId = editor.addNode(
        n.id,
        n.inputs ?? 0,
        n.outputs ?? 0,
        n.x,
        n.y,
        n.className ?? "box",
        {},
        `<div id="${mountId}" style="width:100%"></div>`,
        false,
      );
      dfIds.current[n.id] = dfId;
      const el = document.getElementById(mountId);
      if (el) {
        const root = createRoot(el);
        root.render(n.component);
        roots.current[n.id] = root;
      }
    });

    links.forEach((l) => {
      const a = dfIds.current[l.from];
      const b = dfIds.current[l.to];
      if (a && b) editor.addConnection(a, b, "output_1", "input_1");
    });
  }, [structureKey]);

  useEffect(() => {
    nodes.forEach((n) => roots.current[n.id]?.render(n.component));
  });

  useEffect(() => {
    const editor = editorRef.current;
    const target = nodes.find((n) => n.id === focusId);
    if (!editor || !target || !containerRef.current) return;
    const w = containerRef.current.clientWidth;
    editor.canvas_x = w / 2 - (target.x + nodeWidth / 2) * editor.zoom;
    editor.canvas_y = 30 - target.y * editor.zoom;
    editor.precanvas.style.transform = `translate(${editor.canvas_x}px, ${editor.canvas_y}px) scale(${editor.zoom})`;
  }, [focusId, structureKey]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
