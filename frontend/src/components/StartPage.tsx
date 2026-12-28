"use client";

import { useState } from "react";
import { Dataset, flaggedAnnual, flaggedOf } from "@/lib/charges";
import { useMoney } from "@/lib/money";
import { downloadCsvTemplate } from "@/lib/files";
import { UploadIcon } from "@/components/Navbar";

export interface SampleInfo {
  key: string;
  name: string;
  description: string;
}

export const SAMPLES: SampleInfo[] = [
  {
    key: "persona_dev",
    name: "Indie developer",
    description: "Cloud bills that crept up, a double-charged tool, a forgotten domain",
  },
  {
    key: "persona_student",
    name: "Student",
    description: "Free trials that turned into paid plans, delivery passes",
  },
  {
    key: "persona_freelancer",
    name: "Freelancer",
    description: "Uneven income with a lot of monthly software",
  },
];

export type SampleStatus = Dataset | "loading" | "error" | undefined;

interface StartPageProps {
  samples: Record<string, SampleStatus>;
  sampleKey: string;
  onSelectSample: (key: string) => void;
  onOpenSample: () => void;
  onRetrySamples: () => void;
  onUpload: () => void;
  onFile: (file: File) => void;
}

const OPTION_ACTIVE =
  "w-full text-left flex items-start gap-3.5 p-4 rounded-2xl border-2 border-emerald bg-emerald-tint/65 transition-all";
const OPTION_IDLE =
  "w-full text-left flex items-start gap-3.5 p-4 rounded-2xl border border-borderline bg-white hover:border-ink/25 transition-all";

function TrustIcon({ kind }: { kind: "shield" | "lock" | "clock" }) {
  return (
    <svg className="w-4 h-4 text-emerald" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {kind === "shield" && <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />}
      {kind === "lock" && (
        <>
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </>
      )}
      {kind === "clock" && (
        <>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </>
      )}
    </svg>
  );
}

function HeroPreview({ sample, status, onInspect, onRetry }: { sample: SampleInfo; status: SampleStatus; onInspect: () => void; onRetry: () => void }) {
  const { money, rate } = useMoney();
  const ds = typeof status === "object" ? status : undefined;
  const flagged = flaggedOf(ds);
  return (
    <div className="rounded-[24px] bg-white border border-borderline shadow-preview overflow-hidden">
      <div className="px-5 py-3.5 bg-paper-subtle border-b border-borderline flex items-center justify-between gap-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.09em] text-ink-muted font-semibold">
          SAMPLE · {sample.name.toUpperCase()}
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-rust-tint border border-rust-border font-mono text-[11px] font-semibold text-rust">
          {ds ? `${flagged.length} charges flagged` : status === "error" ? "Offline" : "Checking…"}
        </span>
      </div>

      <div className="p-5">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <div className="text-[12px] font-medium text-ink-secondary">Flagged yearly spend</div>
            {ds ? (
              <div className="mt-0.5 font-serif text-[40px] leading-none text-ink tabular">
                {money(flaggedAnnual(ds))}
                <span className="font-sans not-italic text-[14px] text-ink-muted font-normal">/yr</span>
              </div>
            ) : (
              <div className="mt-1.5 h-9 w-36 rounded-lg bg-paper-deep animate-pulse" />
            )}
          </div>
          <button
            type="button"
            onClick={onInspect}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-tint border border-emerald-border text-emerald text-[12px] font-semibold hover:bg-emerald hover:text-white transition-colors"
          >
            Inspect &rarr;
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {ds
            ? flagged.slice(0, 3).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-paper-subtle border border-borderline">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink truncate">{c.vendor}</div>
                    <div className="text-[11.5px] text-rust truncate">{c.flagText}</div>
                  </div>
                  <span className="font-mono text-[12.5px] font-semibold text-ink tabular shrink-0">{rate(c)}</span>
                </div>
              ))
            : status === "error"
              ? (
                <div className="px-3 py-3 rounded-xl bg-paper-subtle border border-borderline text-[12.5px] text-ink-secondary">
                  We couldn&rsquo;t reach the LeakLens server to check this sample.{" "}
                  <button type="button" onClick={onRetry} className="font-semibold text-emerald underline decoration-emerald/40 underline-offset-2">
                    Try again
                  </button>
                </div>
              )
              : [0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-paper-subtle border border-borderline">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="h-3 w-1/2 rounded-md bg-paper-deep animate-pulse" />
                      <div className="h-2.5 w-3/4 rounded-md bg-paper-deep animate-pulse" />
                    </div>
                    <div className="h-3 w-14 rounded-md bg-paper-deep animate-pulse" />
                  </div>
                ))}
        </div>
      </div>
    </div>
  );
}

export default function StartPage(props: StartPageProps) {
  const { samples, sampleKey, onSelectSample } = props;
  const { money } = useMoney();
  const [dragging, setDragging] = useState(false);
  const active = SAMPLES.find((s) => s.key === sampleKey) ?? SAMPLES[0];

  const priceChip = (key: string) => {
    const st = samples[key];
    if (typeof st === "object") return `${money(flaggedAnnual(st))}/yr`;
    return st === "error" ? "—" : "…";
  };

  return (
    <main className="flex-1">
      {/* Hero with live audit snapshot */}
      <section className="hero-grid-bg border-b border-borderline/70">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-12 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-tint border border-emerald-border text-emerald font-mono text-[11px] font-semibold tracking-[0.09em] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                Free Subscription Checkup
              </div>

              <h1 className="mt-5 font-serif text-[46px] sm:text-[62px] leading-[1.03] tracking-[-0.02em] text-ink">
                Find the subscriptions <span className="italic text-emerald">quietly draining</span> your money.
              </h1>

              <p className="mt-5 text-[16.5px] sm:text-[18px] leading-relaxed text-ink-secondary max-w-[540px]">
                Give us a bank statement and we&rsquo;ll spot forgotten subscriptions, silent price hikes, and double charges&mdash;then help you cancel them in a minute.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[12.5px] font-medium text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <TrustIcon kind="shield" />
                  No bank login required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <TrustIcon kind="lock" />
                  Your file is never stored
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <TrustIcon kind="clock" />
                  Results in ~5 seconds
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroPreview sample={active} status={samples[active.key]} onInspect={props.onOpenSample} onRetry={props.onRetrySamples} />
            </div>
          </div>
        </div>
      </section>

      {/* Two ways to start */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center rounded-full bg-paper border border-borderline font-mono text-[11px] font-semibold text-ink-muted shadow-xs">
            OR
          </div>

          {/* Sample data */}
          <div className="rounded-[24px] bg-white border border-borderline shadow-card p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[20px] font-bold tracking-[-0.015em] text-ink">Try it with sample data</h2>
                <span className="font-mono text-[10.5px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-paper-subtle border border-borderline text-ink-muted">No upload</span>
              </div>
              <p className="mt-1.5 text-[14px] text-ink-secondary">Pick a made-up person and see what LeakLens finds instantly.</p>

              <div className="mt-5 space-y-3" role="radiogroup" aria-label="Sample personas">
                {SAMPLES.map((s) => {
                  const isActive = s.key === sampleKey;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => onSelectSample(s.key)}
                      className={isActive ? OPTION_ACTIVE : OPTION_IDLE}
                    >
                      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 bg-white ${isActive ? "border-emerald" : "border-ink/25"}`}>
                        <span className={`h-2.5 w-2.5 rounded-full ${isActive ? "bg-emerald" : "bg-transparent"}`} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[14.5px] font-semibold text-ink">{s.name}</span>
                          <span
                            className={`font-mono text-[11px] tabular px-2 py-0.5 rounded-full border border-borderline ${isActive ? "bg-white text-rust font-semibold" : "bg-paper-subtle text-ink-secondary font-medium"}`}
                          >
                            {priceChip(s.key)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[13px] text-ink-secondary">{s.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-2">
              <button
                type="button"
                onClick={props.onOpenSample}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-ink text-white text-[14px] font-semibold hover:bg-emerald hover:-translate-y-0.5 transition-all shadow-xs"
              >
                <span>See what we find</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>

          {/* Own statement */}
          <div className="rounded-[24px] bg-white border border-borderline shadow-card p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[20px] font-bold tracking-[-0.015em] text-ink">Check my own statement</h2>
                <span className="font-mono text-[10.5px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-tint border border-emerald-border text-emerald font-semibold">.CSV</span>
              </div>
              <p className="mt-1.5 text-[14px] text-ink-secondary">Export a CSV from your bank or card app and drop it here.</p>

              <div
                onClick={props.onUpload}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    props.onUpload();
                  }
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer?.files?.[0];
                  if (file) props.onFile(file);
                }}
                className={`mt-5 rounded-2xl border-2 border-dashed border-[#D3CEC2] bg-paper-subtle hover:border-emerald/60 hover:bg-emerald-tint/30 transition-all px-6 py-10 text-center cursor-pointer group ${dragging ? "dropzone-active" : ""}`}
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-borderline text-ink-secondary group-hover:text-emerald group-hover:border-emerald-border shadow-xs transition-colors">
                  <UploadIcon className="w-5 h-5" strokeWidth={2} />
                </div>
                <div className="mt-3.5 text-[14.5px] font-semibold text-ink">Drop your .csv file here</div>
                <div className="mt-1 text-[13px] text-ink-secondary">
                  or <span className="text-emerald font-semibold underline decoration-emerald/40 underline-offset-2">browse your computer</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-secondary">
                  <span>Needs 3 columns:</span>
                  <code className="px-2 py-0.5 rounded-md bg-paper-deep font-mono text-[11.5px] text-ink">date</code>
                  <code className="px-2 py-0.5 rounded-md bg-paper-deep font-mono text-[11.5px] text-ink">description</code>
                  <code className="px-2 py-0.5 rounded-md bg-paper-deep font-mono text-[11.5px] text-ink">amount</code>
                </div>
                <button
                  type="button"
                  onClick={downloadCsvTemplate}
                  className="text-[12.5px] font-semibold text-emerald hover:text-emerald-hover underline decoration-emerald/40 underline-offset-4"
                >
                  Download a template
                </button>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-borderline flex items-start gap-2.5 text-[12.5px] text-ink-secondary">
              <svg className="w-4 h-4 text-emerald shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>
                We don&rsquo;t save your file. It&rsquo;s sent over a secure connection to the LeakLens server just to run the check, then thrown away. Or try sample data first if you&rsquo;d rather not upload.
              </span>
            </div>
          </div>
        </div>

        {/* 3-step how it works strip */}
        <section id="how-it-works-strip" className="mt-12 pt-10 border-t border-borderline scroll-mt-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              ["1", "Review what we found", "We group recurring charges and flag the ones worth a second look, with a plain-English reason for each."],
              ["2", "Pick what to cancel", "Flip a switch on anything you don’t need and watch your yearly savings and 90-day cashflow update live."],
              ["3", "Cancel in a minute", "Get a ready-to-send cancellation or negotiation email and a calendar reminder before the next renewal hits."],
            ].map(([n, title, text]) => (
              <div key={n} className="rounded-2xl bg-white/80 border border-borderline p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-tint border border-emerald-border font-mono text-[12px] font-semibold text-emerald">{n}</span>
                  <h3 className="text-[15px] font-bold text-ink">{title}</h3>
                </div>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-secondary">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
