"use client";

import React, { useEffect, useState } from "react";
import { WifiOff, FileWarning, Download } from "lucide-react";

const card = "bg-[#FDFCF9] border border-[#DFDBD0] p-6 sm:p-8 flex flex-col gap-4";
const primaryBtn =
  "inline-flex items-center justify-center px-[18px] py-3 min-h-[46px] rounded-[4px] bg-[#111315] text-[#FDFCF9] text-sm font-semibold hover:bg-[#2A2D32] cursor-pointer";
const secondaryBtn =
  "inline-flex items-center justify-center px-[18px] py-3 min-h-[46px] rounded-[4px] bg-[#FDFCF9] text-[#111315] border border-[#DFDBD0] text-sm font-semibold hover:border-[#111315]/50 cursor-pointer";

/** Shown while an audit runs. After a few seconds it explains the free-tier wake-up delay. */
export const LoadingCard: React.FC<{ label: string }> = ({ label }) => {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className={card} role="status" aria-live="polite">
      <span className="font-mono text-[11px] tracking-[0.08em] text-[#5A5D64] uppercase">{label}</span>
      <h2 className="font-serif text-[30px] leading-tight text-[#111315]">Reading your transactions…</h2>
      <div className="h-1.5 bg-[#EFECE4] rounded-full overflow-hidden" aria-hidden="true">
        <div className="h-full w-1/3 bg-[#0D6E52] rounded-full animate-[leaklens-slide_1.6s_ease-in-out_infinite] motion-reduce:animate-none" />
      </div>
      <p className="text-[15px] text-[#5A5D64] leading-relaxed min-h-[48px]">
        {slow
          ? "Waking up the server. The free demo goes to sleep when nobody is using it, so the first check can take up to a minute. Later ones are fast."
          : "Grouping repeat charges and looking for price rises, double charges and forgotten subscriptions."}
      </p>
      <div className="flex flex-col gap-2.5 mt-1" aria-hidden="true">
        {[100, 72, 84, 64].map((w, i) => (
          <div key={i} className="flex gap-4 items-center">
            <div className="h-3.5 bg-[#EFECE4] rounded-[3px]" style={{ width: `${w * 0.7}%` }} />
            <div className="h-3.5 w-20 bg-[#EFECE4] rounded-[3px] ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
};

interface ErrorCardProps {
  onRetry: () => void;
  onBack: () => void;
  technical?: string;
}

/** The server never answered: asleep, down, or the network dropped. */
export const ServerErrorCard: React.FC<ErrorCardProps> = ({ onRetry, onBack, technical }) => {
  const [showTech, setShowTech] = useState(false);
  return (
    <div className={card} role="alert">
      <span className="w-11 h-11 rounded-full bg-[#FCECE9] flex items-center justify-center">
        <WifiOff className="w-5 h-5 text-[#C93B2B]" aria-hidden="true" />
      </span>
      <h2 className="font-serif text-[30px] leading-tight text-[#111315]">We couldn&apos;t reach the LeakLens server</h2>
      <p className="text-[15px] text-[#5A5D64] leading-relaxed max-w-[620px]">
        It may still be starting up, or it&apos;s down for a moment. Nothing was lost. Try again in a few seconds.
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={onRetry} className={primaryBtn}>
          Try again
        </button>
        <button type="button" onClick={onBack} className={secondaryBtn}>
          Back to start
        </button>
        {technical && (
          <button
            type="button"
            onClick={() => setShowTech((v) => !v)}
            aria-expanded={showTech}
            className="text-[13px] text-[#5A5D64] underline underline-offset-2 px-1 cursor-pointer"
          >
            {showTech ? "Hide technical details" : "Show technical details"}
          </button>
        )}
      </div>
      {showTech && technical && (
        <pre className="font-mono text-xs bg-[#111315] text-[#DFDBD0] rounded-[4px] p-3 whitespace-pre-wrap break-words">
          {technical}
        </pre>
      )}
    </div>
  );
};

interface FileErrorCardProps {
  fileName?: string | null;
  message: string;
  onChooseAnother: () => void;
  onBack: () => void;
}

/** The file arrived but couldn't be used. */
export const FileErrorCard: React.FC<FileErrorCardProps> = ({ fileName, message, onChooseAnother, onBack }) => (
  <div className={card} role="alert">
    <span className="w-11 h-11 rounded-full bg-[#FEF3C7] flex items-center justify-center">
      <FileWarning className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
    </span>
    <h2 className="font-serif text-[30px] leading-tight text-[#111315]">We couldn&apos;t read this file</h2>
    <p className="text-[15px] text-[#5A5D64] leading-relaxed max-w-[680px]">
      {fileName && <b className="text-[#111315] font-semibold">{fileName}: </b>}
      {message}
    </p>
    <p className="text-[13px] text-[#5A5D64] leading-relaxed max-w-[680px]">
      Your file needs a date, a description and an amount for each transaction. Separate debit and credit columns work
      too.
    </p>
    <div className="flex flex-wrap items-center gap-2.5">
      <button type="button" onClick={onChooseAnother} className={primaryBtn}>
        Choose another file
      </button>
      <a
        href="/leaklens-template.csv"
        download
        className="inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-[#0D6E52] underline underline-offset-2"
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        Download the template
      </a>
      <button type="button" onClick={onBack} className="text-[13px] text-[#5A5D64] underline underline-offset-2 px-2 cursor-pointer">
        Back to start
      </button>
    </div>
  </div>
);
