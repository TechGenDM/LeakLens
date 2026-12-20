"use client";

import React from "react";
import { Upload, Check } from "lucide-react";
import { SAMPLES } from "./samples";
import { money } from "@/lib/describe";

interface AppHeaderProps {
  /** Current data source: a sample id, "upload", or null on the welcome screen. */
  source: string | null;
  uploadName?: string | null;
  savingYearly: number;
  busy: boolean;
  onHome: () => void;
  onPickSample: (id: string) => void;
  onUploadClick: () => void;
  onHowItWorks: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  source,
  uploadName,
  savingYearly,
  busy,
  onHome,
  onPickSample,
  onUploadClick,
  onHowItWorks,
}) => {
  return (
    <header className="w-full bg-[#FDFCF9] border-b border-[#DFDBD0]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onHome}
            className="flex items-center gap-2 cursor-pointer rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E52]"
            aria-label="LeakLens home"
          >
            <span className="w-2 h-2 rounded-full bg-[#0D6E52] inline-block" />
            <span className="font-mono text-sm font-bold tracking-tight text-[#111315]">LEAKLENS</span>
          </button>

          {source && (
            <label className="hidden sm:flex items-center gap-2 pl-4 border-l border-[#DFDBD0] text-[13px] text-[#5A5D64]">
              Showing
              <select
                value={source}
                disabled={busy}
                onChange={(e) => onPickSample(e.target.value)}
                className="text-[13px] font-semibold text-[#111315] bg-[#EFECE4] border border-[#DFDBD0] rounded-[4px] px-2 py-1.5 cursor-pointer disabled:opacity-60 max-w-[240px]"
                aria-label="Data source"
              >
                {SAMPLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    Sample: {s.name}
                  </option>
                ))}
                {source === "upload" && <option value="upload">Your file{uploadName ? `: ${uploadName}` : ""}</option>}
              </select>
            </label>
          )}
        </div>

        <nav className="flex items-center gap-2 sm:gap-4 text-sm">
          {savingYearly > 0 && (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] bg-[#E6F4EF] border border-[#0D6E52]/25 text-[#0B5C45] font-mono text-xs font-semibold tabular-nums"
              aria-live="polite"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Saving {money(savingYearly)}/yr
            </span>
          )}
          <button
            type="button"
            onClick={onHowItWorks}
            className="hidden sm:inline px-2 py-1.5 font-medium text-[#5A5D64] hover:text-[#111315] cursor-pointer"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={onUploadClick}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-[#111315] text-[#FDFCF9] text-[13px] font-semibold hover:bg-[#2A2D32] disabled:opacity-60 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Upload statement</span>
            <span className="sm:hidden">Upload</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
