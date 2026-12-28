"use client";

import { useEffect, useState } from "react";
import { downloadCsvTemplate } from "@/lib/files";

/** Live versions of the loading, error and empty states from the LeakLens design. */

export function StateFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex-1">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-[620px] mx-auto">{children}</div>
      </div>
    </main>
  );
}

const CARD = "rounded-[22px] bg-white border border-borderline shadow-card p-6 sm:p-7";
const PRIMARY = "px-4 py-2 rounded-xl bg-ink text-white text-[13px] font-semibold hover:bg-emerald transition-colors";
const SECONDARY = "px-4 py-2 rounded-xl bg-white border border-borderline text-ink text-[13px] font-semibold hover:bg-paper-subtle transition-colors";

export function LoadingCard({ label }: { label: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={CARD} aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-serif text-[30px] leading-tight text-ink">Reading your transactions...</h2>
        <span className="font-mono text-[11.5px] px-2 py-0.5 rounded-full bg-paper-subtle border border-borderline text-ink-secondary tabular">{seconds}s</span>
      </div>
      <div className="mt-4 h-1.5 w-full rounded-full bg-paper-deep overflow-hidden relative">
        <div className="shimmer-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-emerald" />
      </div>
      <p className="mt-4 text-[13.5px] leading-relaxed text-ink-secondary">
        {seconds < 5
          ? `Checking ${label} for forgotten subscriptions, price hikes and double charges.`
          : "Waking up the server. The free demo goes to sleep when nobody is using it, so the first check can take up to a minute. Later ones are fast."}
      </p>
      <div className="mt-6 space-y-3">
        {["w-3/4", "w-3/5", "w-2/3"].map((w) => (
          <div key={w} className="flex items-center justify-between gap-4">
            <div className={`h-3.5 ${w} rounded-md bg-paper-deep animate-pulse`} />
            <div className="h-3.5 w-16 rounded-md bg-paper-deep animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ServerErrorCard({ details, onRetry, onBack, isFile = false }: { details: string; onRetry: () => void; onBack: () => void; isFile?: boolean }) {
  const [showDetails, setShowDetails] = useState(false);
  return (
    <div className={CARD}>
      <div className="h-10 w-10 rounded-full bg-rust-tint border border-rust-border flex items-center justify-center text-rust">
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="1" y1="1" x2="23" y2="23" />
          <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
          <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
          <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
          <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <line x1="12" y1="20" x2="12.01" y2="20" />
        </svg>
      </div>
      <h2 className="mt-4 font-serif text-[30px] leading-tight text-ink">We couldn&rsquo;t reach the LeakLens server</h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-secondary">
        It may still be starting up, or it&rsquo;s down for a moment.{isFile ? " Your file wasn’t lost." : ""} Try again in a few seconds.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={onRetry} className={PRIMARY}>Try again</button>
        <button type="button" onClick={onBack} className={SECONDARY}>Back to start</button>
        <button
          type="button"
          onClick={() => setShowDetails((s) => !s)}
          className="ml-1 text-[12.5px] font-medium text-ink-secondary hover:text-ink underline underline-offset-4"
        >
          {showDetails ? "Hide technical details" : "Show technical details"}
        </button>
      </div>
      {showDetails && (
        <pre className="mt-4 p-3 rounded-xl bg-paper-subtle border border-borderline font-mono text-[11px] text-ink-secondary overflow-x-auto whitespace-pre-wrap">{details}</pre>
      )}
    </div>
  );
}

export interface FilePreview {
  headers: string[];
  firstRow: string[];
}

export function FileErrorCard({
  fileName,
  detail,
  missing,
  preview,
  onChooseFile,
}: {
  fileName: string;
  detail: string;
  missing: string | null;
  preview: FilePreview | null;
  onChooseFile: () => void;
}) {
  const heads = preview?.headers.slice(0, 4) ?? [];
  const row = preview?.firstRow.slice(0, 4) ?? [];
  return (
    <div className={CARD}>
      <h2 className="font-serif text-[30px] leading-tight text-ink">We couldn&rsquo;t read this file</h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-secondary">
        <strong className="text-ink">{fileName}</strong>{" "}
        {missing ? (
          <>
            is missing {/^[aeiou]/i.test(missing) ? "an" : "a"}{" "}
            <code className="px-1.5 py-0.5 rounded bg-rust-tint text-rust font-mono text-[12px]">{missing}</code> column.
          </>
        ) : (
          <>couldn&rsquo;t be used: {detail}</>
        )}
        {heads.length > 0 && <> Here&rsquo;s what we found in the first rows:</>}
      </p>

      {heads.length > 0 && (
        <div className="mt-4 rounded-xl border border-borderline overflow-x-auto">
          <table className="w-full text-left font-mono text-[11.5px]">
            <thead className="bg-paper-deep/65 text-ink">
              <tr>
                {heads.map((h, i) => (
                  <th key={i} className="px-3 py-2 font-semibold">{h || "(blank)"}</th>
                ))}
              </tr>
            </thead>
            {row.length > 0 && (
              <tbody className="bg-white text-ink-secondary">
                <tr className="border-t border-borderline">
                  {heads.map((_, i) => (
                    <td key={i} className="px-3 py-2">{row[i] ?? ""}</td>
                  ))}
                </tr>
              </tbody>
            )}
          </table>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="button" onClick={onChooseFile} className={PRIMARY}>Choose another file</button>
        <button
          type="button"
          onClick={downloadCsvTemplate}
          className="text-[13px] font-semibold text-emerald hover:text-emerald-hover underline decoration-emerald/40 underline-offset-4"
        >
          Download the template
        </button>
      </div>
    </div>
  );
}

export function NothingSuspiciousCard({ rows, subscriptions, onSee }: { rows: number; subscriptions: number; onSee: () => void }) {
  return (
    <div className="rounded-[22px] bg-emerald-tint border border-emerald-border shadow-card p-6 sm:p-7">
      <div className="h-10 w-10 rounded-full bg-emerald text-white flex items-center justify-center shadow-xs">
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <h2 className="mt-4 font-serif text-[32px] leading-tight text-emerald">Good news, nothing looks suspicious</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-emerald/90">
        We checked {rows} transaction{rows === 1 ? "" : "s"}.{" "}
        {subscriptions > 0
          ? subscriptions === 1
            ? "Your one subscription charges the same amount on time, and nothing was billed twice."
            : `Your ${subscriptions} subscriptions charge the same amount on time, and nothing was billed twice.`
          : "We didn’t find any subscriptions or repeating charges in this statement."}
      </p>
      {subscriptions > 0 && (
        <div className="mt-6">
          <button
            type="button"
            onClick={onSee}
            className="px-4 py-2.5 rounded-xl bg-white border border-emerald-border text-ink text-[13px] font-semibold hover:border-emerald shadow-xs transition-colors"
          >
            See my subscriptions &rarr;
          </button>
        </div>
      )}
    </div>
  );
}

export function NoSpendingCard({ fileName, onChooseFile }: { fileName: string; onChooseFile: () => void }) {
  return (
    <div className={CARD}>
      <h2 className="font-serif text-[30px] leading-tight text-ink">No spending found</h2>
      <p className="mt-2 text-[14px] text-ink">
        We couldn&rsquo;t find any spending in <strong>{fileName}</strong>. Expenses should be positive amounts, or negative amounts in a typical bank export.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="button" onClick={onChooseFile} className={PRIMARY}>Choose another file</button>
        <button
          type="button"
          onClick={downloadCsvTemplate}
          className="text-[13px] font-semibold text-emerald hover:text-emerald-hover underline decoration-emerald/40 underline-offset-4"
        >
          Download the template
        </button>
      </div>
    </div>
  );
}
