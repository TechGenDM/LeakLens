"use client";

import { Category, Charge, Dataset } from "@/lib/charges";
import { useMoney } from "@/lib/money";

export type ListTab = "flagged" | "all";
export type CategoryFilter = "all" | Exclude<Category, "healthy">;
export type EmailMode = "cancel" | "negotiate";

interface ResultsPageProps {
  ds: Dataset;
  cancelled: Set<string>;
  onToggle: (id: string) => void;
  onSetFlagged: (on: boolean) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  tab: ListTab;
  onTab: (tab: ListTab) => void;
  category: CategoryFilter;
  onCategory: (c: CategoryFilter) => void;
  chartOpen: boolean;
  onToggleChart: () => void;
  onEmail: (mode: EmailMode, bundle?: boolean) => void;
  step3Completed: boolean;
}

const TAB_ACTIVE = "px-3.5 py-1.5 rounded-xl bg-ink text-white text-[12.5px] font-semibold transition-all";
const TAB_IDLE =
  "px-3.5 py-1.5 rounded-xl bg-white border border-borderline text-ink-secondary hover:text-ink text-[12.5px] font-semibold transition-all";
const CHIP_ACTIVE = "px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-paper-deep text-ink";
const CHIP_IDLE = "px-2.5 py-1 rounded-full text-[11.5px] font-medium text-ink-secondary hover:bg-paper-subtle";

const CATEGORY_CHIPS: [CategoryFilter, string][] = [
  ["all", "All"],
  ["hike", "Price hikes"],
  ["duplicate", "Double charges"],
  ["unused", "Unused / renewal"],
];

const CAT_NAMES: Record<string, string> = {
  hike: "price hikes",
  duplicate: "double charges",
  unused: "unused renewals",
};

function StepRail({ picked, done }: { picked: boolean; done: boolean }) {
  const on = "inline-flex items-center gap-2 font-semibold text-emerald";
  const off = "inline-flex items-center gap-2 font-medium text-ink-secondary";
  const dotOn = "flex h-6 w-6 items-center justify-center rounded-full bg-emerald text-white font-mono text-[11px]";
  const dotOff = "flex h-6 w-6 items-center justify-center rounded-full border border-ink/25 text-ink-secondary font-mono text-[11px]";
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 mb-6 text-[13px]">
      <div className={on}>
        <span className={dotOn}>1</span>
        <span>Review what we found</span>
      </div>
      <span className="hidden sm:inline-block h-px w-8 bg-borderline" />
      <div className={picked ? on : off}>
        <span className={picked ? dotOn : dotOff}>2</span>
        <span>Pick what to cancel</span>
      </div>
      <span className="hidden sm:inline-block h-px w-8 bg-borderline" />
      <div className={done ? on : off}>
        <span className={done ? dotOn : dotOff}>3</span>
        <span>Cancel it</span>
      </div>
    </div>
  );
}

function ChargeRow({ c, selected, cancel, onSelect, onToggle }: { c: Charge; selected: boolean; cancel: boolean; onSelect: () => void; onToggle: () => void }) {
  const { money, rate } = useMoney();
  return (
    <div
      onClick={onSelect}
      className={`relative px-5 sm:px-6 py-4 flex items-center justify-between gap-4 cursor-pointer transition-colors ${selected ? "bg-paper-deep/55" : "hover:bg-paper-subtle"}`}
    >
      {selected ? (
        <span className="absolute left-0 top-0 bottom-0 w-1 bg-ink" />
      ) : c.flagged ? (
        <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-rust/55" />
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-[14.5px] font-semibold text-ink ${cancel ? "line-through opacity-60" : ""}`}>{c.vendor}</span>
          <span className="text-[12px] text-ink-muted">{c.cadence}</span>
          {cancel && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-tint border border-emerald-border font-mono text-[10.5px] font-semibold text-emerald tabular">
              Saving {money(Math.round(c.annual))}/yr
            </span>
          )}
        </div>
        <div className={`mt-1 flex items-center gap-1.5 text-[12.5px] ${c.flagged ? "text-rust" : "text-emerald"}`}>
          <span>{c.flagged ? "⚠" : "✓"}</span>
          <span className="truncate">{c.flagText}</span>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <span className="font-mono text-[13.5px] font-semibold text-ink tabular">{rate(c)}</span>
        <div
          className="flex items-center gap-2"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
        >
          <button type="button" role="switch" aria-checked={cancel} data-checked={cancel} aria-label={`Cancel ${c.vendor}`} className="switch-track">
            <span className="switch-thumb" />
          </button>
          <span className={`text-[12px] font-medium w-12 ${cancel ? "text-emerald font-semibold" : "text-ink-muted"}`}>Cancel</span>
        </div>
      </div>
    </div>
  );
}

function DetailsInspector({ c, onEmail }: { c: Charge | undefined; onEmail: (mode: EmailMode) => void }) {
  const { money, rate } = useMoney();
  if (!c) return <p className="text-[13.5px] text-ink-secondary">Select a charge to inspect details.</p>;
  const confClass =
    c.confidence === "High"
      ? "bg-rust-tint border-rust-border text-rust"
      : c.confidence === "Medium"
        ? "bg-amber-tag-tint border-amber-tag-border text-amber-tag"
        : "bg-emerald-tint border-emerald-border text-emerald";
  return (
    <>
      <div className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-muted">Details</div>
      <h2 className="mt-1 font-serif text-[32px] leading-tight text-ink">{c.vendor}</h2>
      <div className="mt-1 text-[13px] text-ink-secondary tabular">
        <strong className="font-mono text-ink">{rate(c)}</strong> · {c.cadence} · costs{" "}
        <strong className="font-mono text-ink">{money(Math.round(c.annual))}</strong> a year
      </div>

      <div className={`mt-3.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11.5px] font-semibold ${confClass}`}>
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M18 20V10" /><path d="M12 20V4" /><path d="M6 20v-6" /></svg>
        Confidence: {c.confidence}
      </div>

      <div className="mt-5">
        <h3 className="text-[13px] font-bold text-ink">{c.flagged ? "Why we flagged it" : "Why it looks fine"}</h3>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-ink-secondary list-disc pl-4">
          {c.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>

      {c.recent.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[13px] font-bold text-ink">Recent charges</h3>
          <div className="mt-2 rounded-xl border border-borderline bg-white divide-y divide-borderline overflow-hidden">
            {c.recent.map((r, i) => (
              <div key={`${r.date}-${i}`} className="px-3.5 py-2 flex items-center justify-between text-[12.5px] font-mono tabular">
                <span className="text-ink-secondary">{r.date}</span>
                <span className={r.alert ? "text-rust font-semibold" : "text-ink font-medium"}>{money(r.amount, 2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => onEmail("cancel")}
          className="flex-1 min-w-[140px] px-4 py-2.5 rounded-xl bg-ink text-white text-[13px] font-semibold hover:bg-emerald transition-colors shadow-xs"
        >
          Write cancel email
        </button>
        <button
          type="button"
          onClick={() => onEmail("negotiate")}
          className="flex-1 min-w-[140px] px-4 py-2.5 rounded-xl bg-white border border-borderline text-ink text-[13px] font-semibold hover:border-ink/40 transition-colors"
        >
          Ask for a lower price
        </button>
      </div>

      <details className="mt-5 group">
        <summary className="cursor-pointer text-[12.5px] font-semibold text-ink-secondary hover:text-ink list-none flex items-center gap-1.5">
          <span>How we decided</span>
          <span className="text-[10px] transition-transform group-open:rotate-90">&#9656;</span>
        </summary>
        <p className="mt-2 p-3 rounded-xl bg-white border border-borderline text-[12px] leading-relaxed text-ink-secondary">{c.howDecided}</p>
      </details>
    </>
  );
}

function BalanceChart({ ds, cancelled }: { ds: Dataset; cancelled: Set<string> }) {
  const { money } = useMoney();
  const flagged = ds.charges.filter((c) => c.flagged);
  const totalMonthly = flagged.reduce((s, c) => s + c.annual / 12, 0);
  const cancelledMonthly = ds.charges.filter((c) => cancelled.has(c.id)).reduce((s, c) => s + c.annual / 12, 0);
  const remainingMonthly = Math.max(0, totalMonthly - cancelledMonthly);
  const maxDrain = Math.max(100, Math.round(totalMonthly * 3));

  const w = 720;
  const h = 210;
  const padL = 72;
  const padR = 28;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const xAt = (i: number) => padL + (plotW * i) / 3;
  const yAt = (v: number) => padT + plotH * (1 - v / maxDrain);
  const months = [0, 1, 2, 3];
  const keepPts = months.map((m) => `${xAt(m)},${yAt(totalMonthly * m)}`).join(" ");
  const savePts = months.map((m) => `${xAt(m)},${yAt(remainingMonthly * m)}`).join(" ");
  const areaPts = [
    ...months.map((m) => `${xAt(m)},${yAt(totalMonthly * m)}`),
    ...[...months].reverse().map((m) => `${xAt(m)},${yAt(remainingMonthly * m)}`),
  ].join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[480px]" role="img" aria-label="90-day subscription cost projection">
      {[0, 0.5, 1].map((f) => {
        const y = padT + plotH * (1 - f);
        return (
          <g key={f}>
            <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#E6E2D8" strokeWidth="1" />
            <text x={padL - 10} y={y + 4} textAnchor="end" fontFamily="var(--font-mono)" fontSize="11" fill="#7B857E">
              {money(Math.round(maxDrain * f))}
            </text>
          </g>
        );
      })}
      {["Today", "Day 30", "Day 60", "Day 90"].map((lbl, i) => (
        <text key={lbl} x={xAt(i)} y={h - 10} textAnchor="middle" fontFamily="var(--font-mono)" fontSize="11" fill="#7B857E">
          {lbl}
        </text>
      ))}
      <polygon points={areaPts} fill="#0E6B4D" fillOpacity="0.11" />
      <polyline points={keepPts} fill="none" stroke="#C4452B" strokeWidth="2.5" strokeDasharray="5 4" />
      <polyline points={savePts} fill="none" stroke="#0E6B4D" strokeWidth="3" />
      <circle cx={xAt(3)} cy={yAt(totalMonthly * 3)} r="4.5" fill="#C4452B" />
      <circle cx={xAt(3)} cy={yAt(remainingMonthly * 3)} r="5" fill="#0E6B4D" />
    </svg>
  );
}

export default function ResultsPage(props: ResultsPageProps) {
  const { ds, cancelled, tab, category, selectedId } = props;
  const { money } = useMoney();

  const flagged = ds.charges.filter((c) => c.flagged);
  const healthy = ds.charges.filter((c) => !c.flagged);
  const totalFlaggedAnnual = Math.round(flagged.reduce((s, c) => s + c.annual, 0));
  const cancelledCharges = ds.charges.filter((c) => cancelled.has(c.id));
  const yearlySaved = Math.round(cancelledCharges.reduce((s, c) => s + c.annual, 0));
  const monthlySaved = Math.round(yearlySaved / 12);
  const saved90 = Math.round(cancelledCharges.reduce((s, c) => s + c.annual / 12, 0) * 3);
  const allFlaggedSelected = flagged.length > 0 && flagged.every((c) => cancelled.has(c.id));

  let visible = tab === "flagged" ? flagged : ds.charges;
  if (category !== "all") visible = visible.filter((c) => c.category === category);

  const selected = ds.charges.find((c) => c.id === selectedId) ?? ds.charges[0];

  return (
    <main className="flex-1">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <StepRail picked={cancelled.size > 0} done={props.step3Completed} />

        <div className="rounded-[24px] bg-white border border-borderline shadow-card overflow-hidden">
          {/* Summary + savings vault */}
          <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-borderline">
            <div className="lg:col-span-8 p-6 sm:p-8">
              <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted font-medium">{ds.eyebrow}</div>
              <h1 className="mt-2 font-serif text-[32px] sm:text-[42px] leading-[1.1] text-ink">
                {flagged.length > 0 ? (
                  <>
                    We found <span className="text-rust">{flagged.length} charge{flagged.length === 1 ? "" : "s"}</span> worth a look. Together {flagged.length === 1 ? "it costs" : "they cost"} about{" "}
                    <span className="font-mono text-[26px] sm:text-[32px] font-semibold text-rust tabular">{money(totalFlaggedAnnual)}</span> a year.
                  </>
                ) : (
                  <>
                    Nothing looks suspicious. We found <span className="text-emerald">{ds.charges.length} subscription{ds.charges.length === 1 ? "" : "s"}</span> charging normally.
                  </>
                )}
              </h1>
              <p className="mt-2.5 text-[13.5px] text-ink-secondary">
                Switch on <strong className="text-ink">Cancel</strong> for anything you don&rsquo;t need. Nothing is cancelled for real until you send the email.
              </p>
            </div>

            <div className="lg:col-span-4 bg-emerald-tint/85 border-t lg:border-t-0 lg:border-l border-emerald-border/70 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-emerald font-semibold">You could save</div>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="font-mono text-[38px] sm:text-[44px] font-bold tracking-tight text-emerald leading-none tabular">{money(yearlySaved)}</span>
                  <span className="font-mono text-[14px] text-emerald/80">/yr</span>
                </div>
                {yearlySaved > 0 && (
                  <div className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/90 border border-emerald-border font-mono text-[11.5px] font-semibold text-emerald tabular">
                    {money(monthlySaved)}/mo saved
                  </div>
                )}
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-emerald/90">
                  {yearlySaved > 0
                    ? `${cancelledCharges.length} charge${cancelledCharges.length > 1 ? "s" : ""} marked to cancel.`
                    : "Switch on Cancel next to a charge to see what you’d save."}
                </p>
              </div>
              {yearlySaved > 0 && (
                <button
                  type="button"
                  onClick={() => props.onEmail("cancel", true)}
                  className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald text-white text-[13px] font-semibold hover:bg-emerald-hover transition-colors shadow-xs"
                >
                  <span>Write cancellation email{cancelledCharges.length > 1 ? "s" : ""}</span>
                  <span>&rarr;</span>
                </button>
              )}
            </div>
          </div>

          {/* List + details */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-borderline flex flex-col">
              <div className="px-5 sm:px-6 py-4 border-b border-borderline bg-paper-subtle/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => props.onTab("flagged")} className={tab === "flagged" ? TAB_ACTIVE : TAB_IDLE}>
                    Needs attention ({flagged.length})
                  </button>
                  <button type="button" onClick={() => props.onTab("all")} className={tab === "all" ? TAB_ACTIVE : TAB_IDLE}>
                    Everything ({ds.charges.length})
                  </button>
                </div>
                {flagged.length > 0 && (
                  <button
                    type="button"
                    onClick={() => props.onSetFlagged(!allFlaggedSelected)}
                    className="text-[12.5px] font-semibold text-emerald hover:text-emerald-hover underline decoration-emerald/40 underline-offset-4"
                  >
                    {allFlaggedSelected ? "Clear selection" : `Select all ${flagged.length}`}
                  </button>
                )}
              </div>

              <div className="px-5 sm:px-6 py-2.5 border-b border-borderline flex flex-wrap items-center gap-1.5 bg-white">
                {CATEGORY_CHIPS.map(([key, label]) => (
                  <button key={key} type="button" onClick={() => props.onCategory(key)} className={category === key ? CHIP_ACTIVE : CHIP_IDLE}>
                    {label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-borderline flex-1">
                {visible.length === 0 ? (
                  <div className="p-8 text-center">
                    <div className="font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">No matches</div>
                    <p className="mt-1.5 text-[14.5px] font-medium text-ink">No {CAT_NAMES[category] ?? "charges"} found in this view.</p>
                    <button
                      type="button"
                      onClick={() => (category !== "all" ? props.onCategory("all") : props.onTab("all"))}
                      className="mt-3 text-[12.5px] font-semibold text-emerald hover:underline"
                    >
                      Show all charges
                    </button>
                  </div>
                ) : (
                  visible.map((c) => (
                    <ChargeRow
                      key={c.id}
                      c={c}
                      selected={c.id === selected?.id}
                      cancel={cancelled.has(c.id)}
                      onSelect={() => props.onSelect(c.id)}
                      onToggle={() => props.onToggle(c.id)}
                    />
                  ))
                )}
              </div>

              {tab === "flagged" && healthy.length > 0 && (
                <div className="px-5 sm:px-6 py-3.5 bg-paper-subtle/75 border-t border-borderline flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-secondary">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-emerald font-bold">✓</span>
                    <span className="truncate">
                      <strong className="text-ink">
                        {healthy.length} more charge{healthy.length === 1 ? " looks" : "s look"} fine
                      </strong>{" "}
                      ({healthy.map((h) => h.vendor).slice(0, 6).join(", ")}).
                    </span>
                  </div>
                  <button type="button" onClick={() => props.onTab("all")} className="text-emerald font-semibold hover:underline shrink-0">
                    Show them
                  </button>
                </div>
              )}
            </div>

            <aside className="lg:col-span-5 p-6 sm:p-7 bg-paper-subtle/40">
              <div className="lg:sticky lg:top-24">
                <DetailsInspector c={selected} onEmail={(mode) => props.onEmail(mode)} />
              </div>
            </aside>
          </div>
        </div>

        {/* 90-day projection */}
        <div className="mt-5 rounded-[22px] bg-white border border-borderline shadow-card overflow-hidden">
          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15.5px] font-bold text-ink">Your balance over the next 90 days</h2>
              <p className="text-[13px] text-ink-secondary">See how your cumulative subscription spend changes if you cancel selected items.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-tint border border-emerald-border font-mono text-[11.5px] font-semibold text-emerald tabular">
                90-day savings: {money(saved90)}
              </span>
              <button
                type="button"
                onClick={props.onToggleChart}
                className="px-3.5 py-1.5 rounded-xl bg-paper-subtle border border-borderline text-[12.5px] font-semibold text-emerald hover:border-emerald-border transition-colors"
              >
                {props.chartOpen ? "Hide chart" : "Show chart"}
              </button>
            </div>
          </div>

          {props.chartOpen && (
            <div className="px-6 pb-6 pt-2 border-t border-borderline bg-paper-subtle/40">
              <div className="flex flex-wrap items-center gap-5 mb-3 text-[12px] font-medium text-ink-secondary">
                <span className="inline-flex items-center gap-2">
                  <span className="h-0.5 w-5 bg-rust inline-block" />
                  Keep everything (cumulative spend)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-0.5 w-5 bg-emerald inline-block" />
                  With your cancellations
                </span>
              </div>
              <div className="w-full overflow-x-auto">
                <BalanceChart ds={ds} cancelled={cancelled} />
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
