"use client";

import { useEffect, useState } from "react";
import { Charge } from "@/lib/charges";
import { useMoney } from "@/lib/money";
import { downloadReminder } from "@/lib/files";
import type { EmailMode } from "@/components/ResultsPage";

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
}

function Backdrop({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEscape(onClose);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}

function CloseX({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-paper-deep text-xl leading-none transition-colors"
      aria-label="Close"
    >
      &times;
    </button>
  );
}

function draftFor(mode: EmailMode, vendor: string, rate: string) {
  if (mode === "negotiate") {
    return {
      eyebrow: "Lower-Price Request",
      title: `Ask ${vendor} for a lower rate`,
      subject: `Request to review my ${vendor} plan pricing`,
      body: `Hi ${vendor} Support,\n\nI noticed my recent billing rate is ${rate}. I'm reviewing my monthly software expenses and would love to stay a customer if there is a loyalty discount, annual rate, or lower tier available.\n\nCould you let me know what options are available on my account?\n\nThanks so much,\n[Your Name]`,
    };
  }
  return {
    eyebrow: "Cancellation Draft",
    title: `Cancel ${vendor}`,
    subject: `Cancellation request — ${vendor} subscription`,
    body: `Hi ${vendor} Support,\n\nPlease cancel my ${vendor} subscription (${rate}) effective immediately and confirm that no further renewals will be billed to my card.\n\nIf there were any duplicate or recent renewal charges, I'd appreciate a prorated refund.\n\nPlease reply with a written confirmation number.\n\nThank you,\n[Your Name]`,
  };
}

export function EmailModal({
  mode,
  charges,
  onClose,
  onToast,
}: {
  mode: EmailMode;
  /** One charge, or every charge marked to cancel (then a switcher shows). */
  charges: Charge[];
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const { rate } = useMoney();
  const [index, setIndex] = useState(0);
  const charge = charges[Math.min(index, charges.length - 1)];
  const vendor = charge ? charge.vendor : "Subscription Service";
  const draft = draftFor(mode, vendor, charge ? rate(charge) : "");
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);

  const pick = (i: number) => {
    setIndex(i);
    const c = charges[i];
    const d = draftFor(mode, c.vendor, rate(c));
    setSubject(d.subject);
    setBody(d.body);
  };

  const copy = async () => {
    const text = `Subject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(text);
      onToast("Email draft copied to clipboard");
    } catch {
      onToast("Could not copy automatically — please copy from the text box");
    }
  };

  return (
    <Backdrop onClose={onClose}>
      <div className="modal-panel w-full max-w-[580px] rounded-[22px] bg-white border border-borderline shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-paper-subtle border-b border-borderline flex items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-emerald font-semibold">{draft.eyebrow}</span>
            <h3 className="font-serif text-[26px] leading-tight text-ink">{draft.title}</h3>
          </div>
          <CloseX onClose={onClose} />
        </div>

        <div className="p-6 space-y-4">
          {charges.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-ink-muted mr-1">
                Email {index + 1} of {charges.length}
              </span>
              {charges.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pick(i)}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] ${i === index ? "font-semibold bg-paper-deep text-ink" : "font-medium text-ink-secondary hover:bg-paper-subtle"}`}
                >
                  {c.vendor}
                </button>
              ))}
            </div>
          )}
          <div>
            <label htmlFor="emailSubjectInput" className="block font-mono text-[10.5px] uppercase tracking-wider text-ink-muted mb-1">Subject</label>
            <input
              id="emailSubjectInput"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-borderline bg-paper-subtle text-[13.5px] font-medium text-ink focus:outline-none focus:border-emerald"
            />
          </div>
          <div>
            <label htmlFor="emailBodyTextarea" className="block font-mono text-[10.5px] uppercase tracking-wider text-ink-muted mb-1">Message</label>
            <textarea
              id="emailBodyTextarea"
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderline bg-paper-subtle text-[13.5px] leading-relaxed text-ink focus:outline-none focus:border-emerald"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                downloadReminder(vendor);
                onToast("Calendar reminder (.ics) downloaded");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-borderline text-[12.5px] font-semibold text-ink hover:border-emerald transition-colors"
            >
              <svg className="w-4 h-4 text-emerald" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
              Download .ics reminder
            </button>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-xl text-[13px] font-semibold text-ink-secondary hover:bg-paper-subtle transition-colors">Close</button>
              <button type="button" onClick={copy} className="px-4 py-2 rounded-xl bg-ink text-white text-[13px] font-semibold hover:bg-emerald transition-colors shadow-xs">
                Copy email
              </button>
            </div>
          </div>
        </div>
      </div>
    </Backdrop>
  );
}

export function HowItWorksModal({ onClose, onOpenWorkbench }: { onClose: () => void; onOpenWorkbench: () => void }) {
  const steps: [string, string, string][] = [
    ["01", "Upload a CSV or try sample data", "Export a 3-column CSV (date, description, amount) from your bank. No login or credentials needed."],
    ["02", "Inspect flagged charges & toggle Cancel", "We highlight price hikes, double charges, and idle renewals with plain-English explanations and live yearly savings."],
    ["03", "Send a cancel email & set a reminder", "Generate ready-to-send cancellation or lower-price emails and download a .ics calendar reminder in one click."],
  ];
  return (
    <Backdrop onClose={onClose}>
      <div className="modal-panel w-full max-w-[560px] rounded-[22px] bg-white border border-borderline shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-paper-subtle border-b border-borderline flex items-center justify-between">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-emerald font-semibold">How LeakLens Works</span>
            <h3 className="font-serif text-[26px] leading-tight text-ink">Three calm steps to stop quiet leaks</h3>
          </div>
          <CloseX onClose={onClose} />
        </div>
        <div className="p-6 space-y-4">
          {steps.map(([n, title, text]) => (
            <div key={n} className="flex items-start gap-3.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-tint border border-emerald-border font-mono text-[11px] font-semibold text-emerald">{n}</span>
              <div>
                <h4 className="text-[14px] font-bold text-ink">{title}</h4>
                <p className="text-[13px] text-ink-secondary mt-0.5">{text}</p>
              </div>
            </div>
          ))}
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={onOpenWorkbench} className="px-4 py-2 rounded-xl bg-ink text-white text-[13px] font-semibold hover:bg-emerald transition-colors">
              Open live workbench &rarr;
            </button>
          </div>
        </div>
      </div>
    </Backdrop>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="status" className="fixed bottom-20 min-[900px]:bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-ink text-white text-[13px] font-medium shadow-xl">
      {message}
    </div>
  );
}
