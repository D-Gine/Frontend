import React from "react";

/* ---------- Types : contrat JSON ---------- */

export type GrafloriaItem = { x: number; y: number; w: number; h: number };

export type Grafloria = {
  columns?: number;
  items?: Record<string, GrafloriaItem>;
};

export type Block = {
  id: string;
  logo: string; // emoji
  name: string;
  description: string;
  nodes: string[]; // UUID4 des nodes contenus dans ce bloc
};

export type Dashboard = { grafloria: Grafloria; blocks: Block[] };

/* ---------- Chargement ---------- */

export async function fetchDashboard(id: string): Promise<Dashboard> {
  const resp = await fetch(`/api/${id}/dashboard`);
  if (!resp.ok) throw new Error(`dashboard: HTTP ${resp.status}`);
  const json = await resp.json();
  const body = json.body ?? json;
  return { grafloria: body.grafloria ?? {}, blocks: body.blocks ?? [] };
}


/**
 * UNIQUE point d'entrée du rendu du dashboard.
 * Pour brancher la vraie lib Grafloria, remplace uniquement le corps de cette fonction :
 * `renderBlock` te donne le contenu de chaque bloc, `grafloria` la config de layout.
 *
 * Implémentation actuelle : grille CSS 12 colonnes pilotée par `grafloria.items`.
 * Sans layout fourni, les blocs se placent automatiquement.
 */
export function renderDashboard(
  grafloria: Grafloria,
  blocks: Block[],
  renderBlock: (block: Block) => React.ReactNode
): React.ReactNode {
  const columns = grafloria.columns ?? 12;
  return (
    <div className="gf-grid" style={{ ["--gf-cols" as string]: columns }}>
      {blocks.map((block) => {
        const pos = grafloria.items?.[block.id];
        const style = pos
          ? ({
              ["--gf-col" as string]: `${pos.x + 1} / span ${pos.w}`,
              ["--gf-row" as string]: `${pos.y + 1} / span ${pos.h}`,
            } as React.CSSProperties)
          : undefined;
        return (
          <div key={block.id} className={`gf-item ${pos ? "gf-item--placed" : ""}`} style={style}>
            {renderBlock(block)}
          </div>
        );
      })}
    </div>
  );
}