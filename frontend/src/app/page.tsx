"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { StepIndicator } from "@/components/StepIndicator";
import { ResultsSummary } from "@/components/ResultsSummary";
import { ChargesList, ListTab } from "@/components/ChargesList";
import { ChargeDetails, DraftKind, DraftState } from "@/components/ChargeDetails";
import { BalanceChart } from "@/components/BalanceChart";
import { LoadingCard, ServerErrorCard, FileErrorCard } from "@/components/StatusCards";
import { ArchitectureModal } from "@/components/ArchitectureModal";
import { sampleName } from "@/components/samples";
import { ApiError, draftAction, runAuditByFile, runAuditByPersona, wakeServer } from "@/lib/api";
import { isSubscription, needsAttention, rank, yearlyCost } from "@/lib/describe";
import { AuditResponse, MerchantAudit } from "@/types/audit";

type View = "welcome" | "loading" | "results" | "error";

interface ViewError {
  kind: "server" | "file";
  message: string;
  technical?: string;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export default function Home() {
  const [view, setView] = useState<View>("welcome");
  const [source, setSource] = useState<string | null>(null);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [error, setError] = useState<ViewError | null>(null);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [tab, setTab] = useState<ListTab>("attention");
  const [chartOpen, setChartOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({});
  const [howOpen, setHowOpen] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const lastFile = useRef<File | null>(null);
  const requestId = useRef(0);

  // Start waking a sleeping free-tier server while the visitor reads the welcome screen.
  useEffect(() => {
    wakeServer();
  }, []);

  const showResults = useCallback((data: AuditResponse) => {
    setAudit(data);
    setPicked({});
    setDrafts({});
    setChartOpen(false);
    const flagged = data.merchants.filter(needsAttention);
    setTab(flagged.length ? "attention" : "everything");
    setSelectedName((flagged[0] ?? data.merchants[0])?.merchant_name ?? null);
    setView("results");
  }, []);

  const handleFailure = useCallback((err: unknown, isUpload: boolean) => {
    console.error(err);
    if (err instanceof ApiError && err.kind === "file") {
      setError({ kind: "file", message: err.detail || "The file couldn't be read.", technical: err.detail });
    } else if (err instanceof ApiError && err.kind === "server" && isUpload && err.status && err.status < 500) {
      setError({ kind: "file", message: err.detail || "The file couldn't be read." });
    } else {
      const technical =
        err instanceof ApiError
          ? [err.message, err.status ? `HTTP ${err.status}` : null, err.detail].filter(Boolean).join("\n")
          : String(err);
      setError({ kind: "server", message: "unreachable", technical });
    }
    setView("error");
  }, []);

  const loadSample = useCallback(
    async (id: string) => {
      const mine = ++requestId.current;
      setSource(id);
      setUploadName(null);
      setError(null);
      setView("loading");
      window.scrollTo({ top: 0 });
      try {
        const data = await runAuditByPersona(id);
        if (mine === requestId.current) showResults(data);
      } catch (err) {
        if (mine === requestId.current) handleFailure(err, false);
      }
    },
    [showResults, handleFailure]
  );

  const loadFile = useCallback(
    async (file: File) => {
      const mine = ++requestId.current;
      lastFile.current = file;
      setSource("upload");
      setUploadName(file.name);
      setError(null);
      window.scrollTo({ top: 0 });

      const looksLikeCsv = /\.csv$/i.test(file.name) || file.type === "text/csv";
      if (!looksLikeCsv) {
        setError({ kind: "file", message: "That file isn't a CSV. Export your statement as a .csv file and try again." });
        setView("error");
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setError({ kind: "file", message: "This file is too big. Try a statement covering 3 to 6 months (under 5 MB)." });
        setView("error");
        return;
      }

      setView("loading");
      try {
        const data = await runAuditByFile(file);
        if (mine === requestId.current) showResults(data);
      } catch (err) {
        if (mine === requestId.current) handleFailure(err, true);
      }
    },
    [showResults, handleFailure]
  );

  const retry = () => {
    if (source === "upload" && lastFile.current) loadFile(lastFile.current);
    else if (source) loadSample(source);
  };

  const goHome = () => {
    requestId.current++;
    setView("welcome");
    setSource(null);
    setAudit(null);
    setError(null);
    setPicked({});
    window.scrollTo({ top: 0 });
  };

  const browse = () => fileInput.current?.click();

  // ---- Derived results data -------------------------------------------------
  const merchants = useMemo(() => audit?.merchants ?? [], [audit]);
  const flagged = useMemo(
    () => merchants.filter(needsAttention).sort((a, b) => yearlyCost(b) - yearlyCost(a)),
    [merchants]
  );
  const everything = useMemo(
    () => [...merchants].sort((a, b) => rank(a) - rank(b) || yearlyCost(b) - yearlyCost(a)),
    [merchants]
  );
  const fineSubscriptions = useMemo(
    () => merchants.filter((m) => isSubscription(m) && !m.is_leak),
    [merchants]
  );
  const flaggedYearly = flagged.reduce((sum, m) => sum + yearlyCost(m), 0);
  const pickedList = flagged.filter((m) => picked[m.merchant_name]);
  const savingYearly = pickedList.reduce((sum, m) => sum + yearlyCost(m), 0);
  const selected = merchants.find((m) => m.merchant_name === selectedName) ?? null;
  const anyEmail = Object.values(drafts).some((d) => d.status !== "loading");
  const step: 1 | 2 | 3 = anyEmail ? 3 : pickedList.length ? 2 : 1;

  const toggle = (m: MerchantAudit) => {
    const nothingPickedYet = !Object.values(picked).some(Boolean);
    const turningOn = !picked[m.merchant_name];
    setPicked((prev) => ({ ...prev, [m.merchant_name]: !prev[m.merchant_name] }));
    // Open the chart the first time something is picked so the effect is visible.
    if (nothingPickedYet && turningOn) setChartOpen(true);
  };

  const toggleAll = (on: boolean) => {
    const next: Record<string, boolean> = {};
    flagged.forEach((m) => (next[m.merchant_name] = on));
    setPicked(next);
    if (on) setChartOpen(true);
  };

  const select = (m: MerchantAudit) => {
    setSelectedName(m.merchant_name);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() =>
        document.getElementById("charge-details")?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          block: "start",
        })
      );
    }
  };

  const requestDraft = async (m: MerchantAudit, kind: DraftKind) => {
    const existing = drafts[m.merchant_name];
    if (existing?.status === "done" && existing.data) {
      setDrafts((d) => ({ ...d, [m.merchant_name]: { ...existing, kind } }));
      return;
    }
    setDrafts((d) => ({ ...d, [m.merchant_name]: { status: "loading", kind } }));
    try {
      const data = await draftAction({
        merchant_name: m.merchant_name,
        monthly_cost: m.monthly_cost,
        merchant_category: m.merchant_category,
        price_change_pct: m.price_change_pct,
        historical_median: m.historical_median,
        rule_flags: m.rule_flags,
        raw_description_sample: m.raw_description_sample,
        next_predicted_date: m.next_predicted_date,
        tx_history: m.tx_history,
      });
      setDrafts((d) => ({ ...d, [m.merchant_name]: { status: "done", kind: d[m.merchant_name]?.kind ?? kind, data } }));
    } catch (err) {
      console.error(err);
      setDrafts((d) => ({ ...d, [m.merchant_name]: { status: "error", kind } }));
    }
  };

  const sourceLabel = source === "upload" ? "Your file" : `Sample: ${sampleName(source ?? "") ?? "data"}`;

  return (
    <div className="min-h-screen bg-[#F6F4EE] flex flex-col font-sans text-[#111315]">
      <AppHeader
        source={view === "welcome" ? null : source}
        uploadName={uploadName}
        savingYearly={view === "results" ? savingYearly : 0}
        busy={view === "loading"}
        onHome={goHome}
        onPickSample={(id) => id !== "upload" && loadSample(id)}
        onUploadClick={browse}
        onHowItWorks={() => setHowOpen(true)}
      />

      <input
        ref={fileInput}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadFile(file);
          e.target.value = "";
        }}
      />

      {view === "welcome" && <WelcomeScreen onTrySample={loadSample} onFile={loadFile} onBrowse={browse} />}

      {view !== "welcome" && (
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 pb-12">
          {view === "loading" && (
            <div className="pt-6">
              <LoadingCard label={source === "upload" ? `Your file · ${uploadName ?? ""}` : sourceLabel} />
            </div>
          )}

          {view === "error" && error?.kind === "server" && (
            <div className="pt-6">
              <ServerErrorCard onRetry={retry} onBack={goHome} technical={error.technical} />
            </div>
          )}

          {view === "error" && error?.kind === "file" && (
            <div className="pt-6">
              <FileErrorCard fileName={uploadName} message={error.message} onChooseAnother={browse} onBack={goHome} />
            </div>
          )}

          {view === "results" && audit && (
            <>
              <StepIndicator step={flagged.length ? step : 1} />
              <ResultsSummary
                sourceLabel={sourceLabel}
                rows={audit.rows_processed}
                dateRange={audit.summary?.date_range}
                flaggedCount={flagged.length}
                flaggedYearly={flaggedYearly}
                fineCount={fineSubscriptions.length}
                pickedCount={pickedList.length}
                savingYearly={savingYearly}
                onShowAll={() => setTab("everything")}
              />
              <div className="flex flex-wrap bg-[#FDFCF9] border border-t-0 border-[#DFDBD0]">
                <ChargesList
                  tab={tab}
                  onTab={setTab}
                  flagged={flagged}
                  everything={everything}
                  fineSubscriptions={fineSubscriptions}
                  picked={picked}
                  selectedName={selectedName}
                  onSelect={select}
                  onToggle={toggle}
                  onToggleAll={toggleAll}
                />
                <ChargeDetails
                  key={selected?.merchant_name ?? "none"}
                  merchant={selected}
                  draft={selected ? drafts[selected.merchant_name] : undefined}
                  onDraft={requestDraft}
                  classifierLabel={audit.models?.classifier}
                />
              </div>
              {audit.forecast_90d?.length > 0 && (
                <BalanceChart
                  forecast={audit.forecast_90d}
                  monthlySaving={savingYearly / 12}
                  pickedCount={pickedList.length}
                  open={chartOpen}
                  onToggle={() => setChartOpen((v) => !v)}
                />
              )}
            </>
          )}
        </main>
      )}

      <ArchitectureModal
        isOpen={howOpen}
        onClose={() => setHowOpen(false)}
        rowsAnalyzed={audit?.rows_processed || 0}
        inferenceMs={audit?.inference_ms || 0}
        executionMode={audit?.execution_mode || "Not run yet"}
        currentPersona={source ?? "none"}
        classifierLabel={audit?.models?.classifier}
      />
    </div>
  );
}
