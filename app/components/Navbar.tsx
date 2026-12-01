"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Menu, X, Search, User, Type, Contrast } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { DGineLogo } from "./Logo";
import SearchBarHidden from "./SearchBarHidden";

const navLinks = [
  { label: "Hero", href: "/" },
  { label: "Catalog", href: "/ruleset"},
  { label: "My Collection", href: "#" },
  { label: "Campaign", href: "/campaign" },
  { label: "About", href: "#" },
];

const pref = {
  get: (k: string) => {
    try { return localStorage.getItem(k) === "1"; } catch { return false; }
  },
  set: (k: string, on: boolean) => {
    try { localStorage.setItem(k, on ? "1" : "0"); } catch {}
  },
};

export function NavbarDGine() {
  const reduce = useReducedMotion();
  const pathname = usePathname();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const t = pref.get("dg-large-text");
    const c = pref.get("dg-high-contrast");
    setLargeText(t);
    setHighContrast(c);
    document.documentElement.dataset.textXl = String(t);
    document.documentElement.dataset.contrast = c ? "high" : "normal";
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowSearch(true);
      }
      if (e.key === "Escape") {
        setShowSearch(false);
        setIsMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => setIsMenuOpen(false), [pathname]);

  function toggleLargeText() {
    const next = !largeText;
    setLargeText(next);
    pref.set("dg-large-text", next);
    document.documentElement.dataset.textXl = String(next);
  }
  function toggleContrast() {
    const next = !highContrast;
    setHighContrast(next);
    pref.set("dg-high-contrast", next);
    document.documentElement.dataset.contrast = next ? "high" : "normal";
  }

  const currentIndex = navLinks.findIndex(
    (l) => l.href !== "#" && (l.href === "/" ? pathname === "/" : pathname.startsWith(l.href)),
  );

  function handleNavLogin() {
    // TODO: open login
  }

  const solid = true;
  return (
    <>
      <style>{`
        .dg-link { display:inline-flex; align-items:center; min-height:44px; padding:0 12px; border-radius:10px;
          font-weight:700; color:var(--ink); border-bottom:3px solid transparent; transition:background .15s, color .15s; }
        .dg-link:hover { background:var(--accent-soft); }
        .dg-link[aria-current="page"] { color:var(--accent-strong); border-bottom-color:var(--accent); border-radius:10px 10px 0 0; }

        .dg-icon-btn { display:inline-flex; align-items:center; justify-content:center; width:44px; height:44px;
          border-radius:999px; color:var(--accent-strong); transition:background .15s; }
        .dg-icon-btn:hover { background:var(--accent-soft); }
        .dg-icon-btn--soft { background:var(--accent-soft); }
        .dg-icon-btn[aria-pressed="true"] { background:var(--accent); color:#fff; }

        .dg-cta { display:inline-flex; align-items:center; min-height:44px; padding:0 22px; border-radius:6px; font-weight:700;
          color:#fff; background:var(--accent); box-shadow:0 2px 6px rgba(30,50,35,.25); transition:background .15s, transform .15s; }
        .dg-cta:hover { background:var(--accent-strong); transform:translateY(-1px); }

        .dg-skip { position:absolute; left:12px; top:-60px; z-index:100; padding:10px 16px; background:var(--accent-strong);
          color:#fff; border-radius:8px; font-weight:700; }
        .dg-skip:focus { top:12px; }
        .dg-search-wrap { background:#fff; color:var(--ink); border:1px solid var(--border); border-radius:999px; }
        .dg-search-wrap input { color:var(--ink); }
        .dg-link:hover { background: var(--nav-hover); }
        .dg-icon-btn:hover { background: var(--nav-hover); }
        .dg-icon-btn--soft { background: var(--nav-hover); }
      `}</style>

      <a href="#main-content" className="dg-skip">Skip to content</a>

      <motion.header
        initial={reduce ? false : { y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="sticky top-0 z-50"
        style={{
          background: "linear-gradient(180deg, var(--nav-from), var(--nav-to))",
          borderBottom: "3px solid var(--nav-edge)",
          boxShadow: "0 6px 18px rgba(35,26,23,.22)",
        }}
      >
        <nav aria-label="Main" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-[calc(var(--nav-h)-1px)] items-center justify-between gap-4">
            <Link href="/" aria-label="DGine, home" className="shrink-0 rounded-lg">
              <DGineLogo />
            </Link>

            <ul className="hidden items-center gap-1 md:flex">
              {navLinks.map((link, i) => (
                <li key={link.label}>
                  <Link href={link.href} className="dg-link" aria-current={i === currentIndex ? "page" : undefined}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="hidden items-center gap-1 md:flex">
              {showSearch ? (
                <motion.div
                  initial={reduce ? false : { width: 48, opacity: 0 }}
                  animate={{ width: 260, opacity: 1 }}
                  transition={{ duration: 0.2 }}
                  className="dg-search-wrap"
                >
                  <SearchBarHidden
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    setShowSearch={setShowSearch}
                  />
                </motion.div>
              ) : (
                <button className="dg-icon-btn dg-icon-btn--soft" onClick={() => setShowSearch(true)} aria-label="Search (Ctrl+K)">
                  <Search className="h-5 w-5" aria-hidden />
                </button>
              )}
              <button className="dg-icon-btn" aria-label="Account" onClick={handleNavLogin}>
                <User className="h-5 w-5" aria-hidden />
              </button>

              <button className="dg-icon-btn" aria-pressed={largeText} aria-label="Larger text" title="Larger text" onClick={toggleLargeText}>
                <Type className="h-5 w-5" aria-hidden />
              </button>
              <button className="dg-icon-btn" aria-pressed={highContrast} aria-label="High contrast" title="High contrast" onClick={toggleContrast}>
                <Contrast className="h-5 w-5" aria-hidden />
              </button>

              <Link href="/register" className="dg-cta ml-2">Join</Link>
            </div>

            <div className="flex items-center gap-1 md:hidden">
              <button
                className="dg-icon-btn"
                onClick={() => setIsMenuOpen((o) => !o)}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-menu"
                aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              >
                {isMenuOpen ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {isMenuOpen && (
              <motion.div
                id="mobile-menu"
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="overflow-hidden border-t md:hidden"
                style={{ borderColor: "var(--border)" }}
              >
                <ul className="flex flex-col gap-1 py-3">
                  {navLinks.map((link, i) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        onClick={() => setIsMenuOpen(false)}
                        className="dg-link w-full"
                        aria-current={i === currentIndex ? "page" : undefined}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="pb-3">
                  <label htmlFor="mobile-search" className="sr-only">Search</label>
                  <div className="dg-search-wrap relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2" style={{ color: "var(--muted)" }} aria-hidden />
                    <input
                      id="mobile-search"
                      type="search"
                      placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-11 w-full rounded-full bg-transparent pl-10 pr-4 text-base outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1 border-t py-3" style={{ borderColor: "var(--border)" }}>
                  <button className="dg-icon-btn" aria-label="Account" onClick={handleNavLogin}>
                    <User className="h-5 w-5" aria-hidden />
                  </button>
                  <button className="dg-icon-btn" aria-pressed={largeText} aria-label="Larger text" onClick={toggleLargeText}>
                    <Type className="h-5 w-5" aria-hidden />
                  </button>
                  <button className="dg-icon-btn" aria-pressed={highContrast} aria-label="High contrast" onClick={toggleContrast}>
                    <Contrast className="h-5 w-5" aria-hidden />
                  </button>
                  <Link href="/register" className="dg-cta ml-auto">Join</Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </motion.header>
    </>
  );
}