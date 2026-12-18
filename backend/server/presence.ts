import { FILES, readJson, updateJsonQuiet } from "./store";
import { safeText } from "../../shared/text";
import { ONLINE_WINDOW_MS } from "../../shared/presence";
import type { PresenceRecord } from "../../shared/types";

type PresenceStore = Record<string, PresenceRecord>;
const PRESENCE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const WRITE_THROTTLE_MS = 15 * 1000;

function clean(store: PresenceStore): PresenceStore {
  const now = Date.now();
  const next: PresenceStore = {};
  for (const [id, record] of Object.entries(store)) {
    const seen = Date.parse(record?.lastSeenAt || "");
    if (!record || !id || !Number.isFinite(seen) || now - seen > PRESENCE_MAX_AGE_MS) continue;
    next[id] = { userId: id, lastSeenAt: record.lastSeenAt };
  }
  return next;
}

export function listPresence(): PresenceStore {
  const stored = readJson<PresenceStore>(FILES.presence, {});
  return stored && typeof stored === "object" && !Array.isArray(stored) ? clean(stored) : {};
}

export function getPresence(userId: string): PresenceRecord | undefined {
  return listPresence()[safeText(userId, 80)];
}

export function isOnline(record?: PresenceRecord | null) {
  if (!record) return false;
  const seen = Date.parse(record.lastSeenAt);
  return Number.isFinite(seen) && Date.now() - seen <= ONLINE_WINDOW_MS;
}

export async function touchPresence(userId: string) {
  const id = safeText(userId, 80);
  if (!id) return;
  await updateJsonQuiet<PresenceStore>(FILES.presence, {}, (current) => {
    const now = Date.now();
    const existing = current?.[id];
    const seen = existing ? Date.parse(existing.lastSeenAt) : 0;
    // Avoid rewriting the file on every poll; 15s granularity is enough for a 2-minute window.
    if (existing && Number.isFinite(seen) && now - seen < WRITE_THROTTLE_MS) return current;
    const next = clean(current && typeof current === "object" && !Array.isArray(current) ? current : {});
    next[id] = { userId: id, lastSeenAt: new Date(now).toISOString() };
    return next;
  });
}

export async function markOffline(userId: string) {
  const id = safeText(userId, 80);
  if (!id) return;
  await updateJsonQuiet<PresenceStore>(FILES.presence, {}, (current) => {
    const next = clean(current && typeof current === "object" && !Array.isArray(current) ? current : {});
    delete next[id];
    return next;
  });
}
