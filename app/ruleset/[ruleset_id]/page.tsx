import React from "react";
import { get_ruleset_by_id, ruleset } from "./get_ruleset_by_id";
import ButtonCreate from "@/app/components/ButtonCreate";
import { API_URL } from "@/constants/api_url";
import { redirect } from "next/navigation";

export default async function RuleSetPage({
  params,
}: {
  params: Promise<{ ruleset_id: string }>;
}) {
  const { ruleset_id } = await params;
  const ruleset: ruleset | undefined = await get_ruleset_by_id(ruleset_id);

  if (!ruleset) {
    return (
      <main
        id="main-content"
        className="font-crimson page-min-h flex items-center justify-center px-6"
      >
        <div className="mx-auto max-w-md rounded-sm border border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-16 text-center text-[color:var(--muted)]">
          <div className="mb-4 text-5xl opacity-60" aria-hidden>
            📜
          </div>
          <p className="font-cinzel mb-2 text-base tracking-[2px] text-[color:var(--ink)]">
            Ruleset not found
          </p>
          <p className="font-crimson text-sm italic">
            The ancient scrolls reveal nothing...
          </p>
        </div>
      </main>
    );
  }

  async function createCharacter() {
    "use server";

    const res = await fetch(`${API_URL}/api/${ruleset_id}/character/create`, {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({
        name: "",
        description: "",
      }),
    });

    if (!res.ok) {
      throw new Error("Failed to create character");
    }

    const { character_id } = await res.json();
    redirect(`/ruleset/${ruleset_id}/create/character/${character_id}`);
  }

  return (
    <main
      id="main-content"
      className="font-crimson page-min-h relative overflow-hidden"
    >
      {/* Giant rune watermark */}
      <div
        className="animate-runeglow pointer-events-none fixed left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2 select-none font-serif text-[600px] leading-none text-[rgba(107,74,43,0.06)]"
        aria-hidden
      >
        ⚔
      </div>

      {/* ── Content ── */}
      <div className="relative z-10 mx-auto max-w-[1200px] px-6 pb-20 pt-10">
        {/* Header */}
        <div className="animate-fadein mb-12 text-center">
          {/* Ornament row */}
          <div
            className="mb-3 flex items-center justify-center gap-4"
            aria-hidden
          >
            <div className="h-px flex-1 bg-linear-to-r from-transparent to-[rgba(107,74,43,0.55)]" />
            <span className="animate-float text-[28px] text-[color:var(--wood)]">
              ⚜
            </span>
            <div className="h-px flex-1 bg-linear-to-l from-transparent to-[rgba(107,74,43,0.55)]" />
          </div>

          <h1 className="font-cinzel mb-2 text-[clamp(28px,5vw,48px)] font-black uppercase tracking-[4px] text-[color:var(--accent-strong)]">
            {ruleset.name}
          </h1>

          {/* Sub-ornament */}
          <div
            className="mt-3 flex items-center justify-center gap-4"
            aria-hidden
          >
            <div className="h-px w-20 bg-gradient-to-r from-transparent to-[rgba(107,74,43,0.45)]" />
            <span className="text-xs text-[color:var(--wood)]">✦</span>
            <div className="h-px w-20 bg-gradient-to-l from-transparent to-[rgba(107,74,43,0.45)]" />
          </div>
        </div>

        <form
          action={createCharacter}
          className="group relative mx-auto flex max-w-xl flex-col gap-2 rounded-sm border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_2px_10px_rgba(35,26,23,0.10)] transition-all duration-300"
        >
          {/* Corner ornaments */}
          <span className="pointer-events-none absolute left-2 top-2 h-2 w-2 border-l border-t border-[rgba(107,74,43,0.6)]" />
          <span className="pointer-events-none absolute right-2 top-2 h-2 w-2 border-r border-t border-[rgba(107,74,43,0.6)]" />
          <span className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 border-b border-l border-[rgba(107,74,43,0.6)]" />
          <span className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 border-b border-r border-[rgba(107,74,43,0.6)]" />

          <ButtonCreate type="submit" textInput="Create your character" />
        </form>
      </div>
    </main>
  );
}
