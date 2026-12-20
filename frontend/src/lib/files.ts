/** Small browser helpers: downloads and a CSV line parser for the file-error preview. */

export function downloadText(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsvTemplate() {
  const sample = [
    "date,description,amount",
    "2026-09-27,Render hosting,29.00",
    "2026-08-28,Render hosting,19.00",
    "2026-09-14,GitHub Copilot Pro,10.00",
    "2026-09-14,GitHub Copilot Pro,10.00",
    "2026-10-03,OpenAI API,94.80",
    "2026-09-03,OpenAI API,18.50",
    "2026-09-19,Pinecone,70.00",
    "2026-10-04,Spotify,11.99",
  ].join("\n");
  downloadText("leaklens-sample-statement.csv", sample, "text/csv;charset=utf-8");
}

export function downloadReminder(vendor: string) {
  const remind = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const dt = `${remind.getUTCFullYear()}${pad(remind.getUTCMonth() + 1)}${pad(remind.getUTCDate())}T090000Z`;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LeakLens//Subscription Reminder//EN",
    "BEGIN:VEVENT",
    `UID:${stamp}-${vendor.toLowerCase().replace(/[^a-z0-9]+/g, "-")}@leaklens`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dt}`,
    `SUMMARY:Confirm ${vendor} cancellation`,
    `DESCRIPTION:Check that ${vendor} stopped billing before the next cycle.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  downloadText(
    `leaklens-cancel-${vendor.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`,
    ics,
    "text/calendar;charset=utf-8"
  );
}

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (const ch of line) {
    if (ch === '"') inQ = !inQ;
    else if (ch === "," && !inQ) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Reads the header and first data row of a CSV, for the "wrong columns" card. */
export async function peekCsv(file: File): Promise<{ headers: string[]; firstRow: string[] } | null> {
  try {
    const text = await file.slice(0, 64 * 1024).text();
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (!lines.length) return null;
    return { headers: parseCsvLine(lines[0]), firstRow: lines[1] ? parseCsvLine(lines[1]) : [] };
  } catch {
    return null;
  }
}
