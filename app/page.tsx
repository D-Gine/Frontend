
"use client";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronDown, Sparkles, BookOpen } from "lucide-react";
import { D20 } from "./components/DiceRolling";

const POINTS = [
  "Build characters step by step, with the rules guiding you",
  "Every section of your sheet unlocks as you go",
  "Keep all your heroes together in one collection",
];

export default function Home() {
  return (
    <section
      className="page-min-h relative flex items-center justify-center overflow-hidden px-6 py-16"
      style={{ background: "linear-gradient(160deg,#dfe8dc 0%,#eef2ec 50%,#e6ece4 100%) saturate(.35)" }}
    >
      <Image
      src="/images/background1.jpg"
      alt=""
      fill
      priority
      quality={85}
      sizes="100vw"
      className="object-cover"
      style={{ filter: "saturate(.5) contrast(.9) brightness(.96) sepia(.2)" }}
      aria-hidden
      />
      
      <div
      className="absolute inset-x-0 bottom-0 h-40"
      style={{ background: "linear-gradient(180deg, transparent, var(--bg)) " }}
      aria-hidden
      />

      <div className="absolute right-6 top-28 hidden lg:block xl:right-16">
        <D20 />
      </div>

      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
        <span
          className="mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold text-white"
          style={{ background: "var(--accent)" }}
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          Welcome, adventurer
        </span>

        <h1
          className="font-display text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.1]"
          style={{ color: "var(--ink)" }}
        >
          Forge your legend,{" "}
          <span style={{ color: "var(--accent)" }}>one step</span> at a time
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-relaxed" style={{ color: "var(--muted)" }}>
          Create your character through a guided journey and watch your sheet fill in as you
          make each choice. Clear for beginners, complete for veterans.
        </p>

        <ul className="mt-8 flex flex-col gap-3 text-left">
          {POINTS.map((p) => (
            <li key={p} className="flex items-center gap-3">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                style={{ background: "var(--accent)" }}
                aria-hidden
              >
                <Check className="h-4 w-4" />
              </span>
              <span style={{ color: "var(--ink)" }}>{p}</span>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/campaign"
            className="inline-flex min-h-[48px] items-center gap-2 rounded px-7 font-bold text-white shadow-md transition hover:-translate-y-0.5"
            style={{ background: "var(--accent)" }}
          >
            Start a character
          </Link>
          <Link
            href="#content"
            className="inline-flex min-h-[48px] items-center gap-2 rounded border-2 bg-white/60 px-7 font-bold transition hover:bg-white"
            style={{ borderColor: "var(--accent)", color: "var(--accent-strong)" }}
          >
            <BookOpen className="h-5 w-5" aria-hidden />
            Learn more
          </Link>
        </div>
      </div>

      <a
        href="#content"
        aria-label="Scroll to content"
        className="absolute bottom-8 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-white shadow-lg"
        style={{ color: "var(--accent-strong)" }}
      >
        <ChevronDown className="h-6 w-6" aria-hidden />
      </a>
    </section>
  );
}
