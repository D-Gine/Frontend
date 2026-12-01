import React from "react";
import Link from "next/link";
import { get_rulesets } from "./get_ruleset";

export default async function RuleSetPage() {
  const { rulesets } = await get_rulesets();

  return (
    <main id="main-content" className="font-crimson page-min-h relative overflow-hidden">
      <div
        className="animate-runeglow pointer-events-none fixed left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2 select-none font-serif text-[600px] leading-none text-[rgba(107,74,43,0.06)]"
        aria-hidden
      >
        ⚔
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-6 pb-20 pt-10">
        <div className="animate-fadein mb-12 text-center">
          <div className="mb-3 flex items-center justify-center gap-4" aria-hidden>
            <div className="h-px flex-1 bg-linear-to-r from-transparent to-[rgba(107,74,43,0.55)]" />
            <span className="animate-float text-[28px] text-[color:var(--wood)]">
              ⚜
            </span>
            <div className="h-px flex-1 bg-linear-to-l from-transparent to-[rgba(107,74,43,0.55)]" />
          </div>

          <h1 className="font-cinzel mb-2 text-[clamp(28px,5vw,48px)] font-black uppercase tracking-[4px] text-[color:var(--accent-strong)]">
            Ruleset
          </h1>

          <p className="font-crimson text-base tracking-widest text-[color:var(--muted)]">
            Select your ruleset to play your own campaign
          </p>

          <div className="mt-3 flex items-center justify-center gap-4" aria-hidden>
            <div className="h-px w-20 bg-gradient-to-r from-transparent to-[rgba(107,74,43,0.45)]" />
            <span className="text-xs text-[color:var(--wood)]">✦</span>
            <div className="h-px w-20 bg-gradient-to-l from-transparent to-[rgba(107,74,43,0.45)]" />
          </div>
        </div>

        {rulesets.length ? (
          <ul
            className="grid gap-4"
            style={{
              gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            }}
          >
            {rulesets.map((ruleset) => (
              <li key={ruleset.id} className="list-none">
                <Link
                  href={`/ruleset/${ruleset.id}`}
                  className="group relative flex flex-col gap-2 rounded-sm border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_2px_10px_rgba(35,26,23,0.10)] transition-all duration-300 hover:-translate-y-1 hover:border-[color:var(--accent)] hover:shadow-[0_12px_32px_rgba(35,26,23,0.20)]"
                >
                  <span className="pointer-events-none absolute left-2 top-2 h-2 w-2 border-l border-t border-[rgba(107,74,43,0.6)]" />
                  <span className="pointer-events-none absolute right-2 top-2 h-2 w-2 border-r border-t border-[rgba(107,74,43,0.6)]" />
                  <span className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 border-b border-l border-[rgba(107,74,43,0.6)]" />
                  <span className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 border-b border-r border-[rgba(107,74,43,0.6)]" />

                  <h2 className="font-cinzel text-base font-bold uppercase tracking-widest text-[color:var(--accent-strong)] transition-colors group-hover:text-[color:var(--accent)]">
                    {ruleset.name}
                  </h2>

                  <div className="h-px w-full bg-gradient-to-r from-[rgba(107,74,43,0.5)] via-[rgba(107,74,43,0.2)] to-transparent" />

                  <span className="font-cinzel mt-1 self-end text-xs uppercase tracking-[2px] text-[color:var(--muted)] transition-colors group-hover:text-[color:var(--accent-strong)]">
                    Open scroll →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto max-w-md rounded-sm border border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-16 text-center text-[color:var(--muted)]">
            <div className="mb-4 text-5xl opacity-60" aria-hidden>
              📜
            </div>
            <p className="font-cinzel mb-2 text-base tracking-[2px] text-[color:var(--ink)]">
              No ruleset found
            </p>
            <p className="font-crimson text-sm italic">
              The ancient scrolls reveal nothing...
            </p>
          </div>
        )}
      </div>
    </main>
  );
}