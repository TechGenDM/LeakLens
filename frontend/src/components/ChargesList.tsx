"use client";

import React from "react";
import { AlertTriangle, Check } from "lucide-react";
import { MerchantAudit } from "@/types/audit";
import { cadenceLabel, costLabel, isSubscription, needsAttention, reasonLine } from "@/lib/describe";

export type ListTab = "attention" | "everything";

interface ChargesListProps {
  tab: ListTab;
  onTab: (tab: ListTab) => void;
  flagged: MerchantAudit[];
  everything: MerchantAudit[];
  fineSubscriptions: MerchantAudit[];
  picked: Record<string, boolean>;
  selectedName: string | null;
  onSelect: (m: MerchantAudit) => void;
  onToggle: (m: MerchantAudit) => void;
  onToggleAll: (on: boolean) => void;
}

export const ChargesList: React.FC<ChargesListProps> = ({
  tab,
  onTab,
  flagged,
  everything,
  fineSubscriptions,
  picked,
  selectedName,
  onSelect,
  onToggle,
  onToggleAll,
}) => {
  const rows = tab === "attention" ? flagged : everything;
  const allPicked = flagged.length > 0 && flagged.every((m) => picked[m.merchant_name]);

  const tabs: { id: ListTab; label: string }[] = [
    { id: "attention", label: `Needs attention (${flagged.length})` },
    { id: "everything", label: `Everything (${everything.length})` },
  ];

  const fineNames = fineSubscriptions.slice(0, 4).map((m) => m.merchant_name);
  const fineMore = fineSubscriptions.length - fineNames.length;

  return (
    <section aria-label="Charges" className="flex-[999_1_560px] min-w-0 lg:border-r border-[#DFDBD0]">
      <div className="flex flex-wrap items-center gap-1.5 px-4 sm:px-6 py-3.5 border-b border-[#DFDBD0]">
        <div role="tablist" aria-label="Which charges to show" className="flex gap-1.5">
          {tabs.map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => onTab(t.id)}
                className={`px-3.5 py-2 min-h-[40px] rounded-[4px] border text-sm font-semibold cursor-pointer transition-colors ${
                  on ? "bg-[#111315] text-[#FDFCF9] border-[#111315]" : "bg-[#FDFCF9] text-[#111315] border-[#DFDBD0] hover:border-[#111315]/40"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
        {flagged.length > 1 && (
          <button
            type="button"
            onClick={() => onToggleAll(!allPicked)}
            className="ml-auto px-2 py-2 min-h-[40px] text-[13px] font-semibold text-[#0D6E52] underline underline-offset-2 cursor-pointer"
          >
            {allPicked ? "Clear selection" : `Select all ${flagged.length}`}
          </button>
        )}
      </div>

      {rows.length === 0 && (
        <p className="px-6 py-10 text-[15px] text-[#5A5D64]">
          {tab === "attention" ? "Nothing needs your attention in this statement." : "No charges found in this statement."}
        </p>
      )}

      <ul className="divide-y divide-[#DFDBD0]">
        {rows.map((m) => {
          const flaggedRow = needsAttention(m);
          const on = !!picked[m.merchant_name];
          const selected = selectedName === m.merchant_name;
          const edge = selected ? "#111315" : on ? "#0D6E52" : flaggedRow ? "#C93B2B" : "transparent";
          const bg = selected ? "bg-[#EFECE4]" : on ? "bg-[#F1F8F5]" : "bg-[#FDFCF9] hover:bg-[#F6F4EE]";
          return (
            <li
              key={m.merchant_name}
              className={`flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-4 transition-colors ${bg}`}
              style={{ boxShadow: `inset 3px 0 0 ${edge}` }}
            >
              <button
                type="button"
                onClick={() => onSelect(m)}
                aria-label={`Show details for ${m.merchant_name}`}
                aria-pressed={selected}
                className="flex-1 min-w-0 text-left flex flex-col gap-1 cursor-pointer"
              >
                <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span className={`text-base font-bold text-[#111315] ${on ? "line-through decoration-[#5A5D64]" : ""}`}>
                    {m.merchant_name}
                  </span>
                  <span className="text-[13px] text-[#5A5D64]">{cadenceLabel(m)}</span>
                </span>
                <span
                  className={`flex items-center gap-1.5 text-sm ${
                    flaggedRow ? "text-[#A3301F]" : isSubscription(m) ? "text-[#0D6E52]" : "text-[#5A5D64]"
                  }`}
                >
                  {flaggedRow ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : isSubscription(m) ? (
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : null}
                  {reasonLine(m)}
                </span>
              </button>
              <span
                className={`font-mono text-[15px] font-semibold whitespace-nowrap tabular-nums ${
                  on ? "line-through text-[#5A5D64]" : "text-[#111315]"
                }`}
              >
                {costLabel(m)}
              </span>
              {flaggedRow ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`Cancel ${m.merchant_name}`}
                  onClick={() => onToggle(m)}
                  className={`flex items-center gap-2 min-h-[44px] text-[13px] font-semibold cursor-pointer ${
                    on ? "text-[#0D6E52]" : "text-[#5A5D64]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative inline-block w-10 h-[22px] rounded-full transition-colors duration-150 ${
                      on ? "bg-[#0D6E52]" : "bg-[#B9B4A6]"
                    }`}
                  >
                    <span
                      className={`absolute top-[3px] w-4 h-4 rounded-full bg-[#FDFCF9] transition-[left] duration-150 ${
                        on ? "left-[21px]" : "left-[3px]"
                      }`}
                    />
                  </span>
                  <span className="hidden sm:inline">Cancel</span>
                </button>
              ) : (
                <span className="w-10 sm:w-[86px] shrink-0" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ul>

      {tab === "attention" && fineSubscriptions.length > 0 && (
        <button
          type="button"
          onClick={() => onTab("everything")}
          className="w-full flex items-start gap-2 px-4 sm:px-6 py-4 min-h-[52px] bg-[#F6F4EE] border-t border-[#DFDBD0] text-left text-sm text-[#5A5D64] cursor-pointer hover:text-[#111315]"
        >
          <Check className="w-3.5 h-3.5 mt-[3px] shrink-0 text-[#0D6E52]" aria-hidden="true" />
          <span>
            <b className="text-[#111315]">
              {fineSubscriptions.length} more subscription{fineSubscriptions.length === 1 ? "" : "s"} look
              {fineSubscriptions.length === 1 ? "s" : ""} fine
            </b>{" "}
            ({fineNames.join(", ")}
            {fineMore > 0 ? ` and ${fineMore} more` : ""}). <span className="underline underline-offset-2">Show everything</span>
          </span>
        </button>
      )}
    </section>
  );
};
