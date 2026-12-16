import fs from "fs";
import path from "path";
import { DATA_DIR } from "./config";

const AUDIT_FILE = path.join(DATA_DIR, "audit.log");

export function audit(event: string, details: Record<string, unknown> = {}) {
  try {
    fs.mkdirSync(path.dirname(AUDIT_FILE), { recursive: true });
    fs.appendFileSync(AUDIT_FILE, JSON.stringify({ ts: new Date().toISOString(), event, ...details }) + "\n", "utf8");
  } catch {}
}

export type AuditEntry = { ts: string; event: string; details: Record<string, unknown> };

export function readAudit(options: { limit?: number; event?: string; search?: string } = {}): AuditEntry[] {
  let lines: string[];
  try {
    lines = fs.readFileSync(AUDIT_FILE, "utf8").split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
  const search = (options.search || "").trim().toLowerCase();
  const entries: AuditEntry[] = [];
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    try {
      const row = JSON.parse(lines[index]);
      const event = String(row?.event || "");
      if (options.event && event !== options.event) continue;
      const details = { ...row };
      delete details.ts;
      delete details.event;
      if (search && !`${event} ${JSON.stringify(details)}`.toLowerCase().includes(search)) continue;
      entries.push({ ts: String(row?.ts || ""), event, details });
      if (entries.length >= Math.min(Math.max(options.limit || 100, 1), 500)) break;
    } catch {}
  }
  return entries;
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
