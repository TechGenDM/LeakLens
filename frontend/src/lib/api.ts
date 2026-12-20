import { AuditResponse, PersonaMetadata, ActionDraftRequest, ActionDraftResponse } from "@/types/audit";

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://leaklens-api-akh1.onrender.com"
).replace(/\/+$/, "");

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_URL}${cleanPath}`;
}

/**
 * Errors the UI knows how to explain in plain words.
 * - "unreachable": the request never got an answer (server asleep, down, offline).
 * - "timeout": we gave up waiting.
 * - "file": the server read the request but couldn't use the uploaded file.
 * - "server": anything else the server reported.
 */
export type ApiErrorKind = "unreachable" | "timeout" | "file" | "server";

export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;
  detail?: string;

  constructor(kind: ApiErrorKind, message: string, opts: { status?: number; detail?: string } = {}) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = opts.status;
    this.detail = opts.detail;
  }
}

// Render's free tier can take close to a minute to wake up.
const AUDIT_TIMEOUT_MS = 90_000;

async function readDetail(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const body = JSON.parse(text);
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) return body.detail.map((d: { msg?: string }) => d.msg).join("; ");
    if (typeof body.error === "string") return body.error;
  } catch {
    /* not JSON */
  }
  return text.slice(0, 500);
}

async function request(path: string, init: RequestInit, timeoutMs: number, isUpload = false): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(getApiUrl(path), { ...init, signal: controller.signal, cache: "no-store" });
  } catch (err) {
    if (controller.signal.aborted) {
      throw new ApiError("timeout", "The server took too long to answer.");
    }
    throw new ApiError("unreachable", err instanceof Error ? err.message : "Network request failed");
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const detail = await readDetail(res);
    const kind: ApiErrorKind = isUpload && res.status >= 400 && res.status < 500 ? "file" : "server";
    throw new ApiError(kind, `Request failed (${res.status})`, { status: res.status, detail });
  }
  return res;
}

/** Fire-and-forget ping so a sleeping free-tier server starts waking up early. */
export function wakeServer(): void {
  fetch(getApiUrl("/api/health"), { cache: "no-store" }).catch(() => {});
}

export async function fetchPersonas(): Promise<PersonaMetadata[]> {
  try {
    const res = await request("/api/personas", {}, 30_000);
    const data = await res.json();
    return data.personas;
  } catch (err) {
    console.error("Error fetching personas:", err);
    return [];
  }
}

export async function runAuditByPersona(personaId: string): Promise<AuditResponse> {
  const res = await request(
    `/api/audit?persona_id=${encodeURIComponent(personaId)}`,
    { method: "POST" },
    AUDIT_TIMEOUT_MS
  );
  return res.json();
}

export async function runAuditByFile(file: File): Promise<AuditResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await request("/api/audit", { method: "POST", body: formData }, AUDIT_TIMEOUT_MS, true);
  return res.json();
}

export async function draftAction(payload: ActionDraftRequest): Promise<ActionDraftResponse> {
  const res = await request(
    "/api/draft-action",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    60_000
  );
  return res.json();
}
