"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Currency, useMoney } from "@/lib/money";

export type Page = "start" | "results";

export interface DatasetOption {
  key: string;
  name: string;
  /** null while that statement is still being checked. */
  flagged: number | null;
  annual: number | null;
}

interface NavbarProps {
  page: Page;
  onNavigate: (page: Page) => void;
  options: DatasetOption[];
  activeKey: string;
  activeName: string;
  onSelectDataset: (key: string) => void;
  flaggedCount: number | null;
  savingsYearly: number;
  onSavingsClick: () => void;
  onCurrency: (c: Currency) => void;
  onHowItWorks: () => void;
  onUpload: () => void;
}

export const GITHUB_URL = "https://github.com/TechGenDM/LeakLens";

export function LensMark({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.5" />
      <line x1="12" y1="3" x2="12" y2="6.5" />
      <line x1="21" y1="12" x2="17.5" y2="12" />
      <line x1="12" y1="21" x2="12" y2="17.5" />
      <line x1="3" y1="12" x2="6.5" y2="12" />
    </svg>
  );
}

export function UploadIcon({ className = "w-3.5 h-3.5", strokeWidth = 2.2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function CheckIcon({ className = "w-4 h-4", strokeWidth = 2.5 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const PILL_ACTIVE =
  "nav-pill relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-colors text-ink";
const PILL_IDLE =
  "nav-pill relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-colors text-ink-secondary hover:text-ink";
const MOBILE_ACTIVE =
  "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold bg-ink text-white transition-all";
const MOBILE_IDLE =
  "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold text-ink-secondary transition-all";
const CURR_ACTIVE = "px-2 py-1 rounded-full bg-white text-ink shadow-xs transition-all";
const CURR_IDLE = "px-2 py-1 rounded-full text-ink-secondary hover:text-ink transition-all";

export default function Navbar(props: NavbarProps) {
  const { page, onNavigate, options, activeKey, activeName, onSelectDataset, flaggedCount, savingsYearly } = props;
  const { currency, money } = useMoney();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const resultsRef = useRef<HTMLButtonElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [page]);

  const positionIndicator = useCallback(() => {
    const btn = page === "start" ? startRef.current : resultsRef.current;
    if (!btn || !trackRef.current || trackRef.current.offsetParent === null) return;
    setIndicator({ left: btn.offsetLeft - 4, width: btn.offsetWidth });
  }, [page]);

  useLayoutEffect(() => {
    positionIndicator();
  }, [positionIndicator, flaggedCount]);

  useEffect(() => {
    window.addEventListener("resize", positionIndicator);
    // Fonts can change the pill widths after first paint.
    document.fonts?.ready.then(positionIndicator).catch(() => {});
    return () => window.removeEventListener("resize", positionIndicator);
  }, [positionIndicator]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const badge = flaggedCount ?? "–";

  return (
    <>
      <header className={`glass-nav sticky top-0 z-40 w-full ${scrolled ? "scrolled" : ""}`}>
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-3">
          {/* Left: brand + dataset switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate("start")}
              className="flex items-center gap-2.5 group focus:outline-none shrink-0"
              aria-label="LeakLens Home"
            >
              <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-tint border border-emerald-border/80 text-emerald group-hover:bg-emerald group-hover:text-white transition-colors duration-200">
                <LensMark />
                <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald ring-2 ring-paper dot-pulse" />
              </span>
              <span className="font-sans font-bold text-[14.5px] tracking-[0.08em] uppercase text-ink">LeakLens</span>
            </button>

            <span className="hidden sm:block h-5 w-px bg-[#DCD7CB] shrink-0" aria-hidden="true" />

            <div className="relative hidden sm:block" ref={wrapRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 hover:bg-white border border-borderline hover:border-ink/25 text-[12.5px] font-semibold text-ink shadow-[0_1px_2px_rgba(20,25,22,0.03)] transition-all max-w-[190px]"
              >
                <span className="h-2 w-2 rounded-full bg-emerald shrink-0" />
                <span className="truncate">{activeName}</span>
                <svg
                  className="w-3.5 h-3.5 text-ink-muted shrink-0 transition-transform duration-200"
                  style={{ transform: menuOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {menuOpen && (
                <div role="listbox" className="popover-panel absolute left-0 mt-2 w-[272px] rounded-2xl bg-white border border-borderline shadow-popover p-1.5 z-50">
                  <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">Active Statement</div>
                  <div className="space-y-0.5">
                    {options.map((o) => {
                      const active = o.key === activeKey;
                      return (
                        <button
                          key={o.key}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setMenuOpen(false);
                            onSelectDataset(o.key);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors ${active ? "bg-emerald-tint/75" : "hover:bg-paper-subtle"}`}
                        >
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-ink truncate">{o.name}</div>
                            <div className="font-mono text-[11px] text-ink-secondary tabular">
                              {o.flagged === null || o.annual === null
                                ? "Checking…"
                                : `${o.flagged} flagged · ${money(o.annual)}/yr`}
                            </div>
                          </div>
                          {active && <CheckIcon className="w-4 h-4 text-emerald shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="my-1.5 border-t border-borderline" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      props.onUpload();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-[12.5px] font-semibold text-emerald hover:bg-emerald-tint/70 transition-colors"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-tint text-emerald">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                    </span>
                    <span>Upload my own CSV</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Center: sliding pill page switcher */}
          <nav aria-label="Application pages" className="hidden min-[900px]:flex items-center">
            <div ref={trackRef} className="relative inline-flex items-center p-1 rounded-full bg-paper-deep border border-black/[0.05] shadow-[inset_0_1px_2px_rgba(20,25,22,0.04)]">
              <div
                className="seg-indicator absolute top-1 bottom-1 left-1 rounded-full bg-white shadow-[0_1px_3px_rgba(20,25,22,0.10),0_1px_1px_rgba(20,25,22,0.04)] pointer-events-none"
                style={indicator ? { width: indicator.width, transform: `translateX(${indicator.left}px)` } : { width: 0 }}
              />
              <button ref={startRef} type="button" onClick={() => onNavigate("start")} className={page === "start" ? PILL_ACTIVE : PILL_IDLE}>
                <span className="font-mono text-[10.5px] opacity-55">01</span>
                <span>Start</span>
              </button>
              <button ref={resultsRef} type="button" onClick={() => onNavigate("results")} className={page === "results" ? PILL_ACTIVE : PILL_IDLE}>
                <span className="font-mono text-[10.5px] opacity-55">02</span>
                <span>Results</span>
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rust-tint border border-rust-border font-mono text-[10px] font-semibold text-rust tabular">
                  {badge}
                </span>
              </button>
            </div>
          </nav>

          {/* Right: actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={props.onSavingsClick}
              className={`savings-pill ${savingsYearly > 0 ? "savings-pill-visible" : "savings-pill-hidden"} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-tint border border-emerald-border text-emerald hover:bg-emerald hover:text-white text-[12px] font-semibold shadow-xs transition-colors`}
              title="View selected cancellations"
            >
              <CheckIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
              <span className="font-mono tabular whitespace-nowrap">Saving {money(savingsYearly)}/yr</span>
            </button>

            <div className="inline-flex items-center p-0.5 rounded-full bg-paper-deep border border-borderline text-[11.5px] font-mono font-semibold" role="group" aria-label="Currency">
              <button type="button" onClick={() => props.onCurrency("USD")} className={currency === "USD" ? CURR_ACTIVE : CURR_IDLE}>$</button>
              <button type="button" onClick={() => props.onCurrency("INR")} className={currency === "INR" ? CURR_ACTIVE : CURR_IDLE}>₹</button>
            </div>

            <button
              type="button"
              onClick={props.onHowItWorks}
              className="hidden xl:inline-flex items-center px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-ink-secondary hover:text-ink hover:bg-paper-deep/60 transition-colors"
            >
              How it works
            </button>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View LeakLens on GitHub"
              className="hidden lg:inline-flex relative group h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:text-ink hover:bg-paper-deep/70 transition-colors"
            >
              <svg className="w-[17px] h-[17px]" viewBox="0 0 24 24" fill="currentColor">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-ink text-white text-[11px] font-medium whitespace-nowrap shadow-md">
                GitHub
              </span>
            </a>

            <button
              type="button"
              onClick={props.onUpload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink text-white text-[12.5px] font-semibold hover:bg-emerald hover:-translate-y-[1px] active:translate-y-0 transition-all shadow-xs"
            >
              <UploadIcon />
              <span className="hidden sm:inline">Upload CSV</span>
              <span className="sm:hidden">Upload</span>
            </button>
          </div>
        </div>

        <div className="h-[2px] w-full bg-transparent overflow-hidden">
          <div className="h-full bg-emerald transition-[width] duration-75 ease-out" style={{ width: `${progress}%` }} />
        </div>
      </header>

      {/* Mobile floating bottom navigation (< 900px) */}
      <nav aria-label="Mobile page navigation" className="min-[900px]:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40">
        <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-paper/[0.92] backdrop-blur-xl border border-ink/10 shadow-popover">
          <button type="button" onClick={() => onNavigate("start")} className={page === "start" ? MOBILE_ACTIVE : MOBILE_IDLE}>
            <span className="font-mono text-[10px] opacity-60">01</span>Start
          </button>
          <button type="button" onClick={() => onNavigate("results")} className={page === "results" ? MOBILE_ACTIVE : MOBILE_IDLE}>
            <span className="font-mono text-[10px] opacity-60">02</span>Results
            <span className="px-1.5 rounded-full bg-rust-tint text-rust font-mono text-[10px] font-semibold">{badge}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
