import { MerchantAudit } from "@/types/audit";

/**
 * Plain-English helpers that turn the backend's audit fields into words a
 * first-time user understands. Technical details stay available in the
 * "How we decided" panel; everything here is what the main screen shows.
 */

export function money(value: number, opts: { cents?: boolean } = {}): string {
  const cents = opts.cents ?? false;
  return (
    "$" +
    value.toLocaleString("en-US", {
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: cents ? 2 : 0,
    })
  );
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function shortDate(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function isSubscription(m: MerchantAudit): boolean {
  return m.merchant_category === "subscription_or_saas";
}

/** Charges the user should look at: flagged leaks that are subscriptions. */
export function needsAttention(m: MerchantAudit): boolean {
  return m.is_leak && isSubscription(m);
}

export function isYearly(m: MerchantAudit): boolean {
  return m.rule_flags.includes("ANNUAL_SURPRISE_RENEWAL");
}

/** What the charge costs per year, using the real yearly price for annual renewals. */
export function yearlyCost(m: MerchantAudit): number {
  if (isYearly(m) && m.historical_median > 0) return m.historical_median;
  return m.monthly_cost * 12;
}

export function costLabel(m: MerchantAudit): string {
  if (isYearly(m) && m.historical_median > 0) return `${money(m.historical_median, { cents: true })}/yr`;
  return `${money(m.monthly_cost, { cents: true })}/mo`;
}

export function cadenceLabel(m: MerchantAudit): string {
  if (isYearly(m)) return "Yearly";
  const d = m.cadence_days;
  if (!d || d <= 0) return m.tx_count <= 1 ? "One-off" : "Irregular";
  if (d <= 10) return "Several times a month";
  if (d <= 18) return "Every couple of weeks";
  if (d <= 40) return "Monthly";
  if (d <= 100) return "Every few months";
  return "Yearly";
}

function monthWithDoubleCharge(m: MerchantAudit): string | null {
  const counts: Record<string, number> = {};
  for (const tx of m.tx_history || []) {
    const key = tx.date.slice(0, 7);
    counts[key] = (counts[key] || 0) + 1;
  }
  const hit = Object.entries(counts).find(([, n]) => n > 1);
  if (!hit) return null;
  const monthIdx = parseInt(hit[0].slice(5, 7), 10) - 1;
  return MONTHS[monthIdx] ?? null;
}

function lastCharge(m: MerchantAudit) {
  const h = m.tx_history || [];
  return h.length ? h[h.length - 1] : null;
}

/** One short line that explains the row. */
export function reasonLine(m: MerchantAudit): string {
  const f = m.rule_flags;
  if (!isSubscription(m)) return "Everyday spending, not a subscription";
  if (!m.is_leak) return "Looks fine";
  if (f.includes("PRICE_HIKE") && m.historical_median > 0) {
    return `Price went up from ${money(m.historical_median, { cents: true })} to ${money(m.monthly_cost, { cents: true })}`;
  }
  if (f.includes("DUPLICATE_SAME_MONTH")) {
    const month = monthWithDoubleCharge(m);
    return month ? `Charged twice in ${month}` : "Charged twice in the same month";
  }
  if (f.includes("TRIAL_CONVERSION")) return "Free trial turned into a paid plan";
  if (f.includes("ANNUAL_SURPRISE_RENEWAL")) {
    const last = lastCharge(m);
    return last ? `Renews every year, last charged ${shortDate(last.date)}` : "Renews every year";
  }
  if (f.includes("IDLE_INFRA_CREEP")) return `Same ${money(m.monthly_cost)} every month, may be unused`;
  return "Looks like a subscription you may have forgotten";
}

/** Two or three bullets for the details panel. */
export function whyBullets(m: MerchantAudit): string[] {
  const f = m.rule_flags;
  const out: string[] = [];
  const history = m.tx_history || [];
  if (!isSubscription(m)) {
    return [
      `${m.tx_count} purchase${m.tx_count === 1 ? "" : "s"} adding up to ${money(m.total_spent_90d, { cents: true })} in this statement.`,
      "This looks like everyday spending, so we don't suggest cancelling it.",
    ];
  }
  if (!m.is_leak) {
    return [
      `Charged ${money(m.monthly_cost, { cents: true })} on a steady schedule with no price change.`,
      "Nothing unusual, so we left it alone.",
    ];
  }
  if (f.includes("PRICE_HIKE")) {
    const pct = Math.round(m.price_change_pct * 100);
    out.push(
      `It used to cost about ${money(m.historical_median, { cents: true })}. The latest charge was ${money(m.monthly_cost, { cents: true })} (${pct > 0 ? "+" : ""}${pct}%).`
    );
    out.push("Check whether you changed plans. If not, this may be an automatic price rise you can push back on.");
  }
  if (f.includes("DUPLICATE_SAME_MONTH")) {
    const month = monthWithDoubleCharge(m);
    out.push(`You were charged more than once${month ? ` in ${month}` : " in one billing month"}.`);
    out.push("This is often the same service on two accounts, or a billing mistake you can ask to have refunded.");
  }
  if (f.includes("TRIAL_CONVERSION")) {
    out.push("A small trial charge was followed by the full price.");
    out.push("If you only meant to try it, cancel before the next charge.");
  }
  if (f.includes("ANNUAL_SURPRISE_RENEWAL")) {
    out.push(`A yearly charge of ${money(m.historical_median || yearlyCost(m), { cents: true })}.`);
    out.push("Keep it if you still use it. Otherwise turn off auto-renew before the next one.");
  }
  if (f.includes("IDLE_INFRA_CREEP")) {
    out.push(`The same ${money(m.monthly_cost, { cents: true })} every month with no change at all.`);
    out.push("Plans like this are easy to forget after a project ends. Check you still use it.");
  }
  if (!out.length) {
    out.push(`A repeating charge of about ${money(m.monthly_cost, { cents: true })} that looks like a subscription.`);
    out.push("Check that you still use it.");
  }
  if (history.length && out.length < 3 && !f.includes("ANNUAL_SURPRISE_RENEWAL")) {
    out.push(`${history.length} charge${history.length === 1 ? "" : "s"} in this statement, ${money(m.total_spent_90d, { cents: true })} in total.`);
  }
  return out;
}

export type Confidence = { label: "High" | "Medium" | "Low"; level: 3 | 2 | 1 };

export function confidence(m: MerchantAudit): Confidence {
  const p = m.tabpfn_leak_prob;
  if (p >= 0.8) return { label: "High", level: 3 };
  if (p >= 0.5) return { label: "Medium", level: 2 };
  return { label: "Low", level: 1 };
}

/** Sort order for the "Everything" list: flagged first, then subscriptions, then the rest. */
export function rank(m: MerchantAudit): number {
  if (needsAttention(m)) return 0;
  if (isSubscription(m)) return 1;
  return 2;
}
