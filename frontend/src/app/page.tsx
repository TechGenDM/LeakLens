"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Navbar, { DatasetOption, Page } from "@/components/Navbar";
import StartPage, { SAMPLES, SampleStatus } from "@/components/StartPage";
import ResultsPage, { CategoryFilter, EmailMode, ListTab } from "@/components/ResultsPage";
import { EmailModal, HowItWorksModal, Toast } from "@/components/Modals";
import {
  FilePreview,
  FileErrorCard,
  LoadingCard,
  NoSpendingCard,
  NothingSuspiciousCard,
  ServerErrorCard,
  StateFrame,
} from "@/components/StateCards";
import { ApiError, runAuditByFile, runAuditByPersona } from "@/lib/api";
import { Charge, Dataset, flaggedAnnual, flaggedOf, toDataset } from "@/lib/charges";
import { Currency, CurrencyContext, formatMoney } from "@/lib/money";
import { peekCsv } from "@/lib/files";

const UPLOADED = "uploaded";
const MAX_FILE_BYTES = 5 * 1024 * 1024;

type UploadStatus =
  | { state: "loading"; file: File; attempt: number }
  | { state: "server-error"; file: File; details: string }
  | { state: "file-error"; file: File; detail: string; missing: string | null; preview: FilePreview | null }
  | { state: "no-spending"; file: File }
  | { state: "ready"; file: File; ds: Dataset };

function technicalDetails(path: string, err: unknown): string {
  if (err instanceof ApiError) {
    const status = err.status ? `${err.status}` : err.kind === "timeout" ? "timed out" : "no response";
    return `POST ${path} → ${status}\n${err.detail || err.message}`;
  }
  return `POST ${path} → ${err instanceof Error ? err.message : String(err)}`;
}

function missingColumn(detail: string): string | null {
  const m = detail.match(/Could not find an? (\w+) column/i);
  return m ? m[1].toLowerCase() : null;
}

export default function Home() {
  const [page, setPage] = useState<Page>("start");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [samples, setSamples] = useState<Record<string, SampleStatus>>({});
  const [sampleErrors, setSampleErrors] = useState<Record<string, string>>({});
  const [sampleKey, setSampleKey] = useState(SAMPLES[0].key);
  const [activeKey, setActiveKey] = useState(SAMPLES[0].key);
  const [upload, setUpload] = useState<UploadStatus | null>(null);

  // Per-statement choices; reset whenever a different statement is opened.
  const [cancelled, setCancelled] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<ListTab>("flagged");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [step3Completed, setStep3Completed] = useState(false);
  const [showHealthy, setShowHealthy] = useState(false);
  const [chartOpen, setChartOpen] = useState(false);

  const [email, setEmail] = useState<{ mode: EmailMode; charges: Charge[]; n: number } | null>(null);
  const [howOpen, setHowOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadRequest = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const loadSample = useCallback((key: string) => {
    const meta = SAMPLES.find((s) => s.key === key);
    if (!meta) return;
    setSamples((prev) => ({ ...prev, [key]: "loading" }));
    runAuditByPersona(key)
      .then((audit) => {
        const ds = toDataset(audit, { key, name: meta.name, isSample: true });
        setSamples((prev) => ({ ...prev, [key]: ds }));
      })
      .catch((err) => {
        setSampleErrors((prev) => ({ ...prev, [key]: technicalDetails(`/api/audit?persona_id=${key}`, err) }));
        setSamples((prev) => ({ ...prev, [key]: "error" }));
      });
  }, []);

  const retryFailedSamples = useCallback(() => {
    SAMPLES.forEach((s) => {
      if (samples[s.key] === "error") loadSample(s.key);
    });
  }, [samples, loadSample]);

  // Check the three samples up front: fills the hero card and price chips, and wakes a sleeping server.
  useEffect(() => {
    SAMPLES.forEach((s) => loadSample(s.key));
  }, [loadSample]);

  const activeDs: Dataset | undefined = useMemo(() => {
    if (activeKey === UPLOADED) return upload?.state === "ready" ? upload.ds : undefined;
    const st = samples[activeKey];
    return typeof st === "object" ? st : undefined;
  }, [activeKey, upload, samples]);

  const resetChoices = useCallback(() => {
    setCancelled(new Set());
    setSelectedId(null);
    setTab("flagged");
    setCategory("all");
    setStep3Completed(false);
    setShowHealthy(false);
  }, []);

  // Until the user picks a row, the first flagged charge is the one shown in Details.
  const currentId = useMemo(() => {
    if (!activeDs) return null;
    if (selectedId && activeDs.charges.some((c) => c.id === selectedId)) return selectedId;
    const first = activeDs.charges.find((c) => c.flagged) ?? activeDs.charges[0];
    return first ? first.id : null;
  }, [activeDs, selectedId]);

  const navigate = useCallback((p: Page) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openDataset = useCallback(
    (key: string) => {
      if (key !== activeKey) resetChoices();
      setActiveKey(key);
      if (key !== UPLOADED) {
        setSampleKey(key);
        if (samples[key] === "error" || samples[key] === undefined) loadSample(key);
      }
    },
    [activeKey, resetChoices, samples, loadSample]
  );

  const runUpload = useCallback(
    async (file: File) => {
      const id = ++uploadRequest.current;
      setUpload({ state: "loading", file, attempt: id });
      try {
        const audit = await runAuditByFile(file);
        if (id !== uploadRequest.current) return;
        if (!audit.rows_processed || !audit.summary?.total_expense_volume) {
          setUpload({ state: "no-spending", file });
          return;
        }
        const ds = toDataset(audit, { key: UPLOADED, name: file.name, isSample: false });
        setUpload({ state: "ready", file, ds });
        showToast(`Checked ${file.name}`);
      } catch (err) {
        if (id !== uploadRequest.current) return;
        if (err instanceof ApiError && err.kind === "file") {
          const detail = err.detail || "The file isn't in a format we can read.";
          const preview = await peekCsv(file);
          if (id !== uploadRequest.current) return;
          setUpload({ state: "file-error", file, detail, missing: missingColumn(detail), preview });
        } else {
          setUpload({ state: "server-error", file, details: technicalDetails("/api/audit", err) });
        }
      }
    },
    [showToast]
  );

  const onFile = useCallback(
    async (file: File) => {
      resetChoices();
      setActiveKey(UPLOADED);
      navigate("results");
      const isCsv = /\.csv$/i.test(file.name) || file.type === "text/csv";
      if (!isCsv || file.size > MAX_FILE_BYTES) {
        uploadRequest.current++;
        setUpload({
          state: "file-error",
          file,
          detail: !isCsv
            ? "it isn't a .csv file. Export your statement as CSV from your bank or card app."
            : "it's larger than 5 MB. Try exporting a shorter date range.",
          missing: null,
          preview: null,
        });
        return;
      }
      runUpload(file);
    },
    [resetChoices, navigate, runUpload]
  );

  const triggerUpload = useCallback(() => {
    if (fileInput.current) {
      fileInput.current.value = "";
      fileInput.current.click();
    }
  }, []);

  const toggleCancel = (id: string) => {
    setCancelled((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setSelectedId(id);
  };

  const setFlagged = (on: boolean) => {
    const flagged = flaggedOf(activeDs);
    setCancelled((prev) => {
      const next = new Set(prev);
      flagged.forEach((c) => (on ? next.add(c.id) : next.delete(c.id)));
      return next;
    });
  };

  const openEmail = (mode: EmailMode, bundle = false) => {
    if (!activeDs) return;
    let charges: Charge[];
    if (bundle) {
      charges = activeDs.charges.filter((c) => cancelled.has(c.id));
      const selIdx = charges.findIndex((c) => c.id === currentId);
      if (selIdx > 0) charges = [charges[selIdx], ...charges.filter((_, i) => i !== selIdx)];
    } else {
      const sel = activeDs.charges.find((c) => c.id === currentId) ?? activeDs.charges[0];
      charges = sel ? [sel] : [];
    }
    if (!charges.length) return;
    setEmail((prev) => ({ mode, charges, n: (prev?.n ?? 0) + 1 }));
    setStep3Completed(true);
  };

  const onCurrency = (c: Currency) => {
    setCurrency(c);
    showToast(`Currency switched to ${c === "INR" ? "INR (₹)" : "USD ($)"}`);
  };

  const onHowItWorks = () => {
    if (page === "start") {
      document.getElementById("how-it-works-strip")?.scrollIntoView({ behavior: "smooth" });
    } else {
      setHowOpen(true);
    }
  };

  const options: DatasetOption[] = SAMPLES.map((s) => {
    const st = samples[s.key];
    const ds = typeof st === "object" ? st : undefined;
    return { key: s.key, name: s.name, flagged: ds ? flaggedOf(ds).length : null, annual: ds ? flaggedAnnual(ds) : null };
  });
  if (upload?.state === "ready") {
    options.push({ key: UPLOADED, name: upload.ds.name, flagged: flaggedOf(upload.ds).length, annual: flaggedAnnual(upload.ds) });
  }

  const activeName =
    activeKey === UPLOADED ? upload?.file.name ?? "My statement" : SAMPLES.find((s) => s.key === activeKey)?.name ?? "";
  const savingsYearly = activeDs
    ? Math.round(activeDs.charges.filter((c) => cancelled.has(c.id)).reduce((s, c) => s + c.annual, 0))
    : 0;

  const renderResults = () => {
    if (activeKey === UPLOADED) {
      if (!upload || upload.state === "loading") {
        return (
          <StateFrame>
            <LoadingCard key={`upload-${upload?.attempt ?? 0}`} label={upload ? upload.file.name : "your file"} />
          </StateFrame>
        );
      }
      if (upload.state === "server-error") {
        return (
          <StateFrame>
            <ServerErrorCard isFile details={upload.details} onRetry={() => runUpload(upload.file)} onBack={() => navigate("start")} />
          </StateFrame>
        );
      }
      if (upload.state === "file-error") {
        return (
          <StateFrame>
            <FileErrorCard
              fileName={upload.file.name}
              detail={upload.detail}
              missing={upload.missing}
              preview={upload.preview}
              onChooseFile={triggerUpload}
            />
          </StateFrame>
        );
      }
      if (upload.state === "no-spending") {
        return (
          <StateFrame>
            <NoSpendingCard fileName={upload.file.name} onChooseFile={triggerUpload} />
          </StateFrame>
        );
      }
    } else {
      const st = samples[activeKey];
      const meta = SAMPLES.find((s) => s.key === activeKey);
      if (st === "error") {
        return (
          <StateFrame>
            <ServerErrorCard
              details={sampleErrors[activeKey] ?? ""}
              onRetry={() => loadSample(activeKey)}
              onBack={() => navigate("start")}
            />
          </StateFrame>
        );
      }
      if (typeof st !== "object") {
        return (
          <StateFrame>
            <LoadingCard key={`sample-${activeKey}`} label={`the ${meta?.name.toLowerCase() ?? "sample"} statement`} />
          </StateFrame>
        );
      }
    }
    if (!activeDs) return null;
    if (flaggedOf(activeDs).length === 0 && !showHealthy) {
      return (
        <StateFrame>
          <NothingSuspiciousCard
            rows={activeDs.rows}
            subscriptions={activeDs.charges.length}
            onSee={() => {
              setShowHealthy(true);
              setTab("all");
            }}
          />
        </StateFrame>
      );
    }
    return (
      <ResultsPage
        ds={activeDs}
        cancelled={cancelled}
        onToggle={toggleCancel}
        onSetFlagged={setFlagged}
        selectedId={currentId}
        onSelect={setSelectedId}
        tab={tab}
        onTab={(t) => {
          setTab(t);
          setCategory("all");
        }}
        category={category}
        onCategory={setCategory}
        chartOpen={chartOpen}
        onToggleChart={() => setChartOpen((o) => !o)}
        onEmail={openEmail}
        step3Completed={step3Completed}
      />
    );
  };

  return (
    <CurrencyContext.Provider value={currency}>
      <Navbar
        page={page}
        onNavigate={(p) => {
          if (p === "results" && activeKey !== UPLOADED && samples[activeKey] === "error") loadSample(activeKey);
          navigate(p);
        }}
        options={options}
        activeKey={activeKey}
        activeName={activeName}
        onSelectDataset={openDataset}
        flaggedCount={activeDs ? flaggedOf(activeDs).length : null}
        savingsYearly={savingsYearly}
        onSavingsClick={() => {
          navigate("results");
          setTab("flagged");
          setCategory("all");
        }}
        onCurrency={onCurrency}
        onHowItWorks={onHowItWorks}
        onUpload={triggerUpload}
      />

      <input
        ref={fileInput}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
        }}
      />

      {page === "start" ? (
        <StartPage
          samples={samples}
          sampleKey={sampleKey}
          onSelectSample={openDataset}
          onOpenSample={() => {
            openDataset(sampleKey);
            navigate("results");
          }}
          onRetrySamples={retryFailedSamples}
          onUpload={triggerUpload}
          onFile={onFile}
        />
      ) : (
        renderResults()
      )}

      {email && (
        <EmailModal key={email.n} mode={email.mode} charges={email.charges} onClose={() => setEmail(null)} onToast={showToast} />
      )}
      {howOpen && (
        <HowItWorksModal
          onClose={() => setHowOpen(false)}
          onOpenWorkbench={() => {
            setHowOpen(false);
            navigate("results");
          }}
        />
      )}
      <Toast message={toast} />
      <span className="sr-only" aria-live="polite">
        {savingsYearly > 0 ? `Saving ${formatMoney(savingsYearly, currency)} a year` : ""}
      </span>
    </CurrencyContext.Provider>
  );
}
