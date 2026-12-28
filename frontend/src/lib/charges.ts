import { AuditResponse, MerchantAudit } from "@/types/audit";
import {
  cadenceLabel,
  confidence,
  isSubscription,
  isYearly,
  needsAttention,
  reasonLine,
  shortDate,
  whyBullets,
  yearlyCost,
} from "@/lib/describe";

/** One row in the results list, shaped like the charges in the LeakLens HTML design. */
export type Category = "hike" | "duplicate" | "unused" | "healthy";

export interface RecentCharge {
  date: string;
  amount: number;
  alert: boolean;
}

export interface Charge {
  id: string;
  vendor: string;
  cadence: string;
  monthly: number;
  annual: number;
  flagged: boolean;
  category: Category;
  confidence: "High" | "Medium" | "Low" | "Normal";
  flagText: string;
  reasons: string[];
  recent: RecentCharge[];
  howDecided: string;
  merchant: MerchantAudit;
}

export interface Dataset {
  key: string;
  name: string;
  isSample: boolean;
  eyebrow: string;
  rows: number;
  charges: Charge[];
  audit: AuditResponse;
}

const MONTHS_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function monthTag(iso: string | undefined): string | null {
  if (!iso || iso.length < 7) return null;
  const idx = parseInt(iso.slice(5, 7), 10) - 1;
  return MONTHS_SHORT[idx] ?? null;
}

function categoryOf(m: MerchantAudit): Category {
  if (!needsAttention(m)) return "healthy";
  if (m.rule_flags.includes("PRICE_HIKE")) return "hike";
  if (m.rule_flags.includes("DUPLICATE_SAME_MONTH")) return "duplicate";
  return "unused";
}

function recentCharges(m: MerchantAudit, flagged: boolean): RecentCharge[] {
  const history = [...(m.tx_history || [])].reverse().slice(0, 4);
  const monthCounts: Record<string, number> = {};
  for (const tx of m.tx_history || []) {
    const k = tx.date.slice(0, 7);
    monthCounts[k] = (monthCounts[k] || 0) + 1;
  }
  return history.map((tx, i) => {
    let alert = false;
    if (flagged) {
      if (m.rule_flags.includes("PRICE_HIKE") && m.historical_median > 0) {
        alert = tx.amount > m.historical_median * 1.05;
      } else if (m.rule_flags.includes("DUPLICATE_SAME_MONTH")) {
        alert = (monthCounts[tx.date.slice(0, 7)] || 0) > 1;
      } else {
        alert = i === 0;
      }
    }
    return { date: shortDate(tx.date), amount: tx.amount, alert };
  });
}

const RULE_WORDS: Record<string, string> = {
  PRICE_HIKE: "the latest charge is well above what it used to cost",
  DUPLICATE_SAME_MONTH: "it was billed more than once in the same month",
  TRIAL_CONVERSION: "a small trial charge was followed by the full price",
  IDLE_INFRA_CREEP: "the same flat amount repeats every month with no change",
  ANNUAL_SURPRISE_RENEWAL: "a large charge that repeats once a year",
};

function howDecided(m: MerchantAudit, audit: AuditResponse): string {
  const pct = Math.round(m.tabpfn_leak_prob * 100);
  const model = audit.models?.classifier ?? "the classifier";
  const n = m.tx_count;
  const rules = m.rule_flags.filter((f) => RULE_WORDS[f]).map((f) => RULE_WORDS[f]);
  const base = `We grouped ${n} charge${n === 1 ? "" : "s"} from this merchant.`;
  if (!isSubscription(m)) {
    return `${base} The amounts and timing look like everyday spending rather than a subscription, so we left it out of the checkup.`;
  }
  if (!needsAttention(m)) {
    return `${base} They repeat on a steady schedule at the same price, and the model (${model}) gave a ${pct}% chance that this is a leak, so it looks fine.`;
  }
  const why = rules.length ? ` Our rules matched because ${rules.join(", and ")}.` : "";
  return `${base}${why} The model (${model}) gave a ${pct}% chance that this is worth a look.`;
}

export function toCharge(m: MerchantAudit, audit: AuditResponse): Charge {
  const flagged = needsAttention(m);
  return {
    id: m.merchant_name,
    vendor: m.merchant_clean || m.merchant_name,
    cadence: cadenceLabel(m),
    monthly: m.monthly_cost,
    annual: yearlyCost(m),
    flagged,
    category: categoryOf(m),
    confidence: flagged ? confidence(m).label : "Normal",
    flagText: flagged ? reasonLine(m) : "Consistent recurring charge",
    reasons: whyBullets(m),
    recent: recentCharges(m, flagged),
    howDecided: howDecided(m, audit),
    merchant: m,
  };
}

/**
 * Builds the dataset the results page shows. "Everything" lists the subscriptions we
 * found (flagged first); everyday spending like groceries is left out, because the
 * page is about charges you can cancel.
 */
export function toDataset(
  audit: AuditResponse,
  opts: { key: string; name: string; isSample: boolean }
): Dataset {
  const subs = audit.merchants.filter(isSubscription);
  const charges = subs
    .map((m) => toCharge(m, audit))
    .sort((a, b) => Number(b.flagged) - Number(a.flagged) || b.annual - a.annual);
  const from = monthTag(audit.summary?.date_range?.start);
  const to = monthTag(audit.summary?.date_range?.end);
  const range = from && to ? (from === to ? ` · ${from}` : ` · ${from}–${to}`) : "";
  const label = opts.isSample ? "SAMPLE DATA" : "UPLOADED CSV";
  return {
    ...opts,
    eyebrow: `${label} · ${audit.rows_processed} TRANSACTIONS${range}`,
    rows: audit.rows_processed,
    charges,
    audit,
  };
}

export function flaggedOf(ds: Dataset | undefined): Charge[] {
  return ds ? ds.charges.filter((c) => c.flagged) : [];
}

export function flaggedAnnual(ds: Dataset | undefined): number {
  return Math.round(flaggedOf(ds).reduce((s, c) => s + c.annual, 0));
}

export { isYearly };
