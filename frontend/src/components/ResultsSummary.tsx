"use client";

import React, { useEffect, useState } from "react";
import { useSpring } from "framer-motion";
import { Check } from "lucide-react";
import { money } from "@/lib/describe";

interface ResultsSummaryProps {
  sourceLabel: string;
  rows: number;
  dateRange?: { start: string; end: string };
  flaggedCount: number;
  flaggedYearly: number;
  fineCount: number;
  pickedCount: number;
  savingYearly: number;
  onShowAll: () => void;
}

function monthSpan(range?: { start: string; end: string }): string | null {
  if (!range?.start || !range?.end) return null;
  const fmt = (iso: string) => {
    const d = new Date(iso.slice(0, 10) + "T00:00:00");
    return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  };
  const a = fmt(range.start);
  const b = fmt(range.end);
  if (!a || !b) return null;
  return a === b ? a : `${a}–${b}`;
}

/** Rolls the savings figure smoothly when the user toggles charges. */
function useOdometer(target: number) {
  const spring = useSpring(target, { stiffness: 380, damping: 32, mass: 0.8 });
  const [value, setValue] = useState(target);
  useEffect(() => {
    spring.set(target);
  }, [target, spring]);
  useEffect(() => spring.on("change", (v) => setValue(Math.round(v))), [spring]);
  return value;
}

export const ResultsSummary: React.FC<ResultsSummaryProps> = ({
  sourceLabel,
  rows,
  dateRange,
  flaggedCount,
  flaggedYearly,
  fineCount,
  pickedCount,
  savingYearly,
  onShowAll,
}) => {
  const odometer = useOdometer(savingYearly);
  const span = monthSpan(dateRange);
  const meta = [sourceLabel.toUpperCase(), `${rows} TRANSACTIONS`, span].filter(Boolean).join(" · ");

  if (flaggedCount === 0) {
    return (
      <section className="bg-[#E6F4EF] border border-[#BFDCD0] p-6 sm:p-8 flex flex-col gap-3">
        <span className="font-mono text-[11px] tracking-[0.08em] text-[#0B5C45]">{meta}</span>
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 shrink-0 rounded-full bg-[#0D6E52] flex items-center justify-center">
            <Check className="w-5 h-5 text-[#FDFCF9]" aria-hidden="true" />
          </span>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#0B4F3B]">
            Good news, nothing looks suspicious.
          </h1>
        </div>
        <p className="text-[15px] text-[#0B5C45] leading-relaxed max-w-[720px]">
          We checked {rows} transactions.{" "}
          {fineCount > 0
            ? `Your ${fineCount} subscription${fineCount === 1 ? "" : "s"} charge the same amount on schedule, and nothing was billed twice.`
            : "We didn't find any repeating subscriptions."}
        </p>
        {fineCount > 0 && (
          <button
            type="button"
            onClick={onShowAll}
            className="self-start mt-1 px-[18px] py-3 min-h-[46px] rounded-[4px] bg-[#FDFCF9] border border-[#BFDCD0] text-sm font-semibold text-[#111315] cursor-pointer"
          >
            See my {fineCount} subscription{fineCount === 1 ? "" : "s"}
          </button>
        )}
      </section>
    );
  }

  return (
    <section className="bg-[#FDFCF9] border border-[#DFDBD0] flex flex-wrap">
      <div className="flex-[999_1_520px] min-w-0 p-6 sm:p-8 flex flex-col gap-2.5">
        <span className="font-mono text-[11px] tracking-[0.08em] text-[#5A5D64]">{meta}</span>
        <h1 className="font-serif text-[34px] sm:text-[44px] leading-[1.1] tracking-[-0.02em] text-[#111315]">
          We found{" "}
          <span className="text-[#C93B2B]">
            {flaggedCount} charge{flaggedCount === 1 ? "" : "s"}
          </span>{" "}
          worth a look. Together {flaggedCount === 1 ? "it costs" : "they cost"} about{" "}
          <span className="font-mono text-[28px] sm:text-[36px] font-semibold tracking-normal text-[#C93B2B] tabular-nums">
            {money(flaggedYearly)}
          </span>{" "}
          a year.
        </h1>
        <p className="text-[15px] text-[#5A5D64]">
          Switch on <b className="text-[#111315]">Cancel</b> for anything you don&apos;t need. Nothing is cancelled for real
          until you send the email.
        </p>
      </div>
      <div className="flex-[1_1_280px] p-6 sm:p-8 bg-[#E6F4EF] border-t sm:border-t-0 sm:border-l border-[#DFDBD0] flex flex-col justify-center gap-1.5">
        <span className="font-mono text-[11px] tracking-[0.08em] text-[#0D6E52] font-semibold">YOU COULD SAVE</span>
        <div className="flex items-baseline gap-1 text-[#0D6E52]" aria-live="polite">
          <span className="font-serif italic text-[34px]">$</span>
          <span className="font-mono text-[52px] font-semibold tracking-[-0.02em] tabular-nums leading-none">
            {odometer.toLocaleString("en-US")}
          </span>
          <span className="font-mono text-[13px] font-semibold">/yr</span>
        </div>
        <span className="text-sm text-[#0B5C45]">
          {pickedCount === 0
            ? "Switch on Cancel next to a charge to see what you'd save."
            : `From the ${pickedCount} charge${pickedCount === 1 ? "" : "s"} you picked. That's ${money(savingYearly / 12)} a month.`}
        </span>
      </div>
    </section>
  );
};
