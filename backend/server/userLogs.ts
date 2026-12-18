import { FILES, readJson, updateJson } from "./store";
import { safeText } from "../../shared/text";
import { USER_LOG_RETENTION_DAYS } from "../../shared/presence";
import type { UserActivityEntry } from "../../shared/types";

type UserLogStore = Record<string, UserActivityEntry[]>;
const MAX_ENTRIES_PER_USER = 500;
const RETENTION_MS = USER_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000;

function withoutIp(details: unknown): Record<string, unknown> {
  const clean = details && typeof details === "object" && !Array.isArray(details) ? { ...(details as Record<string, unknown>) } : {};
  delete clean.ip;
  return clean;
}

function normalizeEntry(row: UserActivityEntry): UserActivityEntry {
  return {
    ts: String(row?.ts || ""),
    event: String(row?.event || ""),
    details: withoutIp(row?.details),
  };
}

function loadStore(): UserLogStore {
  const stored = readJson<UserLogStore>(FILES.userLogs, {});
  return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
}

function withinRetention(entry: UserActivityEntry, cutoff = Date.now() - RETENTION_MS) {
  const ts = Date.parse(entry?.ts || "");
  return Number.isFinite(ts) && ts >= cutoff;
}

export async function recordUserLog(userId: string, event: string, details: Record<string, unknown> = {}) {
  const id = safeText(userId, 80);
  const name = safeText(event, 80);
  if (!id || !name) return;

  const entry: UserActivityEntry = {
    ts: new Date().toISOString(),
    event: name,
    details: withoutIp(details),
  };

  await updateJson<UserLogStore>(FILES.userLogs, {}, (current) => {
    const store = current && typeof current === "object" && !Array.isArray(current) ? current : {};
    const cutoff = Date.now() - RETENTION_MS;
    const kept = (Array.isArray(store[id]) ? store[id] : [])
      .map(normalizeEntry)
      .filter((row) => withinRetention(row, cutoff));
    return { ...store, [id]: [entry, ...kept].slice(0, MAX_ENTRIES_PER_USER) };
  });
}

export function readAllUserLogs(userId: string): UserActivityEntry[] {
  const id = safeText(userId, 80);
  return (loadStore()[id] || [])
    .map(normalizeEntry)
    .filter((row) => withinRetention(row))
    .slice(0, MAX_ENTRIES_PER_USER);
}

export type UserLogPage = {
  entries: UserActivityEntry[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
};

export function readUserLogs(userId: string, options: { page?: number; pageSize?: number } = {}): UserLogPage {
  const id = safeText(userId, 80);
  const entries = (loadStore()[id] || [])
    .map(normalizeEntry)
    .filter((row) => withinRetention(row));
  const pageSize = Math.min(Math.max(options.pageSize || 25, 1), 100);
  const total = entries.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(options.page || 1, 1), pageCount);
  return {
    entries: entries.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    pageCount,
    pageSize,
  };
}
