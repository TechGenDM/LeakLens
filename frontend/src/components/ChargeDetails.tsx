"use client";

import React, { useState } from "react";
import { BarChart3, CalendarPlus, Copy, Check, Loader2 } from "lucide-react";
import { ActionDraftResponse, MerchantAudit } from "@/types/audit";
import {
  cadenceLabel,
  confidence,
  costLabel,
  money,
  needsAttention,
  shortDate,
  whyBullets,
  yearlyCost,
} from "@/lib/describe";

export type DraftKind = "cancel" | "price";

export interface DraftState {
  status: "loading" | "done" | "error";
  kind: DraftKind;
  data?: ActionDraftResponse;
}

interface ChargeDetailsProps {
  merchant: MerchantAudit | null;
  draft?: DraftState;
  onDraft: (m: MerchantAudit, kind: DraftKind) => void;
  classifierLabel?: string;
}

const CONF_STYLE: Record<number, string> = {
  3: "bg-[#FCECE9] text-[#A3301F]",
  2: "bg-[#FEF3C7] text-[#8A4108]",
  1: "bg-[#EFECE4] text-[#45484E]",
};

function fallbackEmail(m: MerchantAudit, kind: DraftKind): string {
  if (kind === "price") {
    return `Hi ${m.merchant_name} support,\n\nMy bill went up to ${costLabel(m)}. I'd like to keep using the service, but at my previous price. Could you move me back to that price, or let me know about cheaper plans?\n\nThank you,\n[Your name]`;
  }
  return `Hi ${m.merchant_name} support,\n\nPlease cancel my ${m.merchant_name} subscription on the account linked to this email, effective today, and confirm in writing that no further charges will be made.\n\nThank you,\n[Your name]`;
}

export const ChargeDetails: React.FC<ChargeDetailsProps> = ({ merchant, draft, onDraft, classifierLabel }) => {
  const [copied, setCopied] = useState(false);
  const [techOpen, setTechOpen] = useState(false);

  if (!merchant) {
    return (
      <aside aria-label="Details" className="flex-[1_1_380px] min-w-0 p-6 sm:p-7 border-t lg:border-t-0 border-[#DFDBD0]">
        <p className="text-[15px] text-[#5A5D64]">Pick a charge to see why we flagged it and how to cancel it.</p>
      </aside>
    );
  }

  const flagged = needsAttention(merchant);
  const conf = confidence(merchant);
  const history = [...(merchant.tx_history || [])].reverse().slice(0, 5);
  const highlight = new Set<string>();
  if (merchant.rule_flags.includes("PRICE_HIKE")) {
    history.forEach((t) => {
      if (t.amount > merchant.historical_median * 1.05) highlight.add(t.date + t.amount);
    });
  }

  const text =
    draft?.status === "done" && draft.data
      ? draft.kind === "price"
        ? draft.data.negotiation_script
        : draft.data.cancellation_email
      : draft?.status === "error"
      ? fallbackEmail(merchant, draft.kind)
      : null;

  const copy = () => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const downloadReminder = () => {
    const ics = draft?.data?.ics_content;
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${merchant.merchant_name.toLowerCase().replace(/\s+/g, "-")}-reminder.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const hasPriceRise = merchant.rule_flags.includes("PRICE_HIKE");

  return (
    <aside
      id="charge-details"
      aria-label="Details"
      className="flex-[1_1_380px] min-w-0 p-6 sm:p-7 flex flex-col gap-5 border-t lg:border-t-0 border-[#DFDBD0] scroll-mt-4"
    >
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[11px] tracking-[0.08em] text-[#5A5D64]">DETAILS</span>
        <h2 className="font-serif text-[34px] leading-tight tracking-[-0.01em] text-[#111315]">{merchant.merchant_name}</h2>
        <span className="text-sm text-[#5A5D64]">
          <span className="font-mono font-semibold text-[#111315]">{costLabel(merchant)}</span> · {cadenceLabel(merchant)}
          {flagged && (
            <>
              {" "}
              · costs <span className="font-mono font-semibold text-[#111315]">{money(yearlyCost(merchant))}</span> a year
            </>
          )}
        </span>
      </div>

      {flagged && (
        <span className={`self-start inline-flex items-center gap-2 px-3 py-2 rounded-[4px] text-[13px] font-semibold ${CONF_STYLE[conf.level]}`}>
          <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
          Confidence: {conf.label}
        </span>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-[15px] font-bold text-[#111315]">{flagged ? "Why we flagged it" : "What we saw"}</h3>
        <ul className="list-disc pl-[18px] flex flex-col gap-1.5 text-sm leading-relaxed text-[#2C2F33]">
          {whyBullets(merchant).map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>

      {history.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-[15px] font-bold text-[#111315]">Recent charges</h3>
          <div className="border border-[#DFDBD0] rounded-[4px] divide-y divide-[#EFECE4]">
            {history.map((t, i) => (
              <div key={t.date + i} className="flex justify-between px-3 py-2 font-mono text-[13px] tabular-nums">
                <span className="text-[#5A5D64]">{shortDate(t.date)}</span>
                <span className={`font-semibold ${highlight.has(t.date + t.amount) ? "text-[#C93B2B]" : "text-[#111315]"}`}>
                  {money(t.amount, { cents: true })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {flagged && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onDraft(merchant, "cancel")}
              disabled={draft?.status === "loading"}
              className={`px-[18px] py-3 min-h-[46px] rounded-[4px] text-sm font-semibold cursor-pointer disabled:opacity-70 ${
                !draft || draft.kind === "cancel"
                  ? "bg-[#111315] text-[#FDFCF9] hover:bg-[#2A2D32]"
                  : "bg-[#FDFCF9] text-[#111315] border border-[#DFDBD0] hover:border-[#111315]/50"
              }`}
            >
              Write cancel email
            </button>
            <button
              type="button"
              onClick={() => onDraft(merchant, "price")}
              disabled={draft?.status === "loading"}
              className={`px-[18px] py-3 min-h-[46px] rounded-[4px] text-sm font-semibold cursor-pointer disabled:opacity-70 ${
                draft?.kind === "price"
                  ? "bg-[#111315] text-[#FDFCF9] hover:bg-[#2A2D32]"
                  : "bg-[#FDFCF9] text-[#111315] border border-[#DFDBD0] hover:border-[#111315]/50"
              }`}
            >
              {hasPriceRise ? "Ask for the old price" : "Ask for a lower price"}
            </button>
          </div>

          {draft?.status === "loading" && (
            <p className="flex items-center gap-2 text-sm text-[#5A5D64]" role="status">
              <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Writing your email…
            </p>
          )}

          {draft?.status === "error" && (
            <p className="text-sm text-[#8A4108] bg-[#FEF3C7] rounded-[4px] px-3 py-2" role="alert">
              We couldn&apos;t write the email right now, so here&apos;s a basic one you can use.{" "}
              <button type="button" onClick={() => onDraft(merchant, draft.kind)} className="font-semibold underline cursor-pointer">
                Try again
              </button>
            </p>
          )}

          {text && (
            <>
              <div className="border border-[#DFDBD0] bg-[#F6F4EE] rounded-[4px] p-4 text-sm leading-relaxed whitespace-pre-line text-[#2C2F33] max-h-[320px] overflow-y-auto">
                {text}
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex items-center gap-2 px-[18px] py-3 min-h-[46px] rounded-[4px] bg-[#0D6E52] text-[#FDFCF9] text-sm font-semibold hover:bg-[#09523d] cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                  {copied ? `Copied. Paste it into an email to ${merchant.merchant_name}` : "Copy email"}
                </button>
                {draft?.data?.ics_content && (
                  <button
                    type="button"
                    onClick={downloadReminder}
                    className="inline-flex items-center gap-2 px-[18px] py-3 min-h-[46px] rounded-[4px] bg-[#FDFCF9] text-[#111315] border border-[#DFDBD0] text-sm font-semibold hover:border-[#111315]/50 cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                    Add reminder to calendar
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="border-t border-[#DFDBD0] pt-3.5">
        <button
          type="button"
          onClick={() => setTechOpen((v) => !v)}
          aria-expanded={techOpen}
          className="text-[13px] font-semibold text-[#5A5D64] hover:text-[#111315] min-h-[32px] cursor-pointer"
        >
          {techOpen ? "Hide how we decided" : "How we decided ▸"}
        </button>
        {techOpen && (
          <div className="mt-2.5 bg-[#111315] text-[#DFDBD0] rounded-[4px] p-3.5 font-mono text-xs leading-relaxed break-words">
            <div>Leak score: {(merchant.tabpfn_leak_prob * 100).toFixed(1)}%</div>
            <div>Rules matched: {merchant.rule_flags.length ? merchant.rule_flags.join(", ") : "none"}</div>
            {merchant.tabpfn_features && (
              <div>
                Features: price drift {(merchant.tabpfn_features.price_drift_pct * 100).toFixed(0)}% · regularity{" "}
                {(merchant.tabpfn_features.cadence_regularity * 100).toFixed(0)}% · {merchant.tabpfn_features.charge_count_90d}{" "}
                charges in 90 days
              </div>
            )}
            <div>Bank text: {merchant.raw_description_sample || "n/a"}</div>
            {classifierLabel && <div>Model: {classifierLabel}</div>}
          </div>
        )}
      </div>
    </aside>
  );
};
