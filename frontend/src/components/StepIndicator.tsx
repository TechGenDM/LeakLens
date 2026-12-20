"use client";

import React from "react";
import { Check } from "lucide-react";

const STEPS = ["Review what we found", "Pick what to cancel", "Cancel it"];

export const StepIndicator: React.FC<{ step: 1 | 2 | 3 }> = ({ step }) => (
  <ol aria-label="Progress" className="flex flex-wrap gap-x-7 gap-y-2 py-4 text-[13px]">
    {STEPS.map((label, i) => {
      const n = i + 1;
      const done = n < step;
      const current = n === step;
      const active = done || current;
      return (
        <li
          key={label}
          aria-current={current ? "step" : undefined}
          className={`flex items-center gap-2 ${active ? "text-[#0D6E52]" : "text-[#5A5D64]"} ${current ? "font-bold" : "font-medium"}`}
        >
          <span
            className={`w-[22px] h-[22px] rounded-full inline-flex items-center justify-center font-mono text-[11px] border ${
              active ? "bg-[#0D6E52] text-[#FDFCF9] border-[#0D6E52]" : "border-[#5A5D64] text-[#5A5D64]"
            }`}
          >
            {done ? <Check className="w-3 h-3" aria-hidden="true" /> : n}
          </span>
          {label}
        </li>
      );
    })}
  </ol>
);
