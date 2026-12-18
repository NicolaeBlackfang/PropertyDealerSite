import fs from "fs";
import path from "path";
import { DATA_DIR } from "./config";
import { recordUserLog } from "./userLogs";

const AUDIT_FILE = path.join(DATA_DIR, "audit.log");
const AUDIT_RETENTION_DAYS = 30;
const AUDIT_MAX_LINES = 2000;
const PRUNE_INTERVAL_MS = 60 * 60 * 1000;
let lastPruneAt = 0;

const SENSITIVE_KEY = /(pass(word|wd)|pwd|code|token|secret|cookie|authorization|signature|csrf|devcode|resetcode|verificationcode)/i;

function redact(value: unknown, key = ""): unknown {
  if (key && SENSITIVE_KEY.test(key)) return "[redacted]";
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      output[childKey] = redact(childValue, childKey);
    }
    return output;
  }
  return value;
}

export function redactDetails(details: Record<string, unknown>): Record<string, unknown> {
  return redact(details) as Record<string, unknown>;
}

function dropIp(details: Record<string, unknown>): Record<string, unknown> {
  const clean = { ...details };
  delete clean.ip;
  return clean;
}

function normalizeAuditLine(line: string, cutoff: number): string | null {
  try {
    const row = JSON.parse(line);
    if (!row || typeof row !== "object" || Array.isArray(row)) return line;
    const ts = String(row.ts || "");
    const parsedTs = Date.parse(ts);
    if (Number.isFinite(parsedTs) && parsedTs < cutoff) return null;
    const details = { ...row };
    delete details.ts;
    delete details.event;
    return JSON.stringify({ ts, event: String(row.event || ""), ...redactDetails(dropIp(details)) });
  } catch {
    return line;
  }
}

function pruneAuditFile() {
  const now = Date.now();
  if (now - lastPruneAt < PRUNE_INTERVAL_MS) return;
  lastPruneAt = now;
  try {
    const lines = fs.readFileSync(AUDIT_FILE, "utf8").split(/\r?\n/).filter(Boolean);
    const cutoff = now - AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const kept = lines
      .map((line) => normalizeAuditLine(line, cutoff))
      .filter((line): line is string => line !== null)
      .slice(-AUDIT_MAX_LINES);
    if (kept.length !== lines.length || kept.some((line, index) => line !== lines[index])) {
      fs.writeFileSync(AUDIT_FILE, kept.length ? `${kept.join("\n")}\n` : "", "utf8");
    }
  } catch {}
}

export function audit(event: string, details: Record<string, unknown> = {}) {
  try {
    fs.mkdirSync(path.dirname(AUDIT_FILE), { recursive: true });
    const safeDetails = dropIp(redactDetails(details)) as Record<string, unknown>;
    const row = { ts: new Date().toISOString(), event, ...safeDetails };
    fs.appendFileSync(AUDIT_FILE, JSON.stringify(row) + "\n", "utf8");
    // User-facing activity logs are a separate, 15-day store. Only user events
    // with a known user ID are copied; secrets are already redacted above.
    if (event.startsWith("user.") && safeDetails.userId) {
      void recordUserLog(String(safeDetails.userId), event, safeDetails).catch(() => {});
    }
    pruneAuditFile();
  } catch {}
}

export type AuditEntry = { ts: string; event: string; details: Record<string, unknown> };
export type AuditPageResult = {
  entries: AuditEntry[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
};

function collectAudit(event: string, search: string): AuditEntry[] {
  let lines: string[];
  try {
    lines = fs.readFileSync(AUDIT_FILE, "utf8").split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
  const needle = search.trim().toLowerCase();
  const entries: AuditEntry[] = [];
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    try {
      const row = JSON.parse(lines[index]);
      const rowEvent = String(row?.event || "");
      if (event && rowEvent !== event) continue;
      const rawDetails = { ...row };
      delete rawDetails.ts;
      delete rawDetails.event;
      const details = redactDetails(dropIp(rawDetails));
      if (needle && !`${rowEvent} ${JSON.stringify(details)}`.toLowerCase().includes(needle)) continue;
      entries.push({ ts: String(row?.ts || ""), event: rowEvent, details });
    } catch {}
  }
  return entries;
}

export function readAudit(options: { limit?: number; event?: string; search?: string } = {}): AuditEntry[] {
  pruneAuditFile();
  const limit = Math.min(Math.max(options.limit || 100, 1), 500);
  return collectAudit(String(options.event || ""), String(options.search || "")).slice(0, limit);
}

export function readAuditPage(
  options: { page?: number; pageSize?: number; event?: string; search?: string } = {},
): AuditPageResult {
  pruneAuditFile();
  const pageSize = Math.min(Math.max(options.pageSize || 25, 1), 100);
  const all = collectAudit(String(options.event || ""), String(options.search || ""));
  const total = all.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(options.page || 1, 1), pageCount);
  return {
    entries: all.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    pageCount,
    pageSize,
  };
}

export function auditEvents(): string[] {
  let lines: string[];
  try {
    lines = fs.readFileSync(AUDIT_FILE, "utf8").split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
  const events = new Set<string>();
  for (const line of lines) {
    try {
      const event = JSON.parse(line)?.event;
      if (event) events.add(String(event));
    } catch {}
  }
  return Array.from(events).sort();
}
