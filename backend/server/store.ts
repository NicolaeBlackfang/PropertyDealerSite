import fs from "fs";
import os from "os";
import path from "path";
import { DATA_DIR } from "./config";

const BACKUP_DIR = process.env.BACKUP_DIR
  ? path.resolve(process.env.BACKUP_DIR)
  : path.join(os.tmpdir(), "property-site-backups");

export const FILES = {
  properties: path.join(DATA_DIR, "properties.json"),
  settings: path.join(DATA_DIR, "settings.json"),
  inquiries: path.join(DATA_DIR, "inquiries.json"),
  users: path.join(DATA_DIR, "users.json"),
  pendingSignups: path.join(DATA_DIR, "pending-signups.json"),
  passwordResets: path.join(DATA_DIR, "password-resets.json"),
  favorites: path.join(DATA_DIR, "favorites.json"),
  views: path.join(DATA_DIR, "views.json"),
  notifications: path.join(DATA_DIR, "notifications.json"),
  presence: path.join(DATA_DIR, "presence.json"),
  userLogs: path.join(DATA_DIR, "user-logs.json"),
  deleteRequests: path.join(DATA_DIR, "delete-requests.json"),
  savedSearches: path.join(DATA_DIR, "saved-searches.json"),
};

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

export function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function backupJson(file: string) {
  try {
    if (!fs.existsSync(file)) return;
    const backupDir = BACKUP_DIR;
    ensureDir(backupDir);
    const base = path.basename(file, ".json");
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupFile = path.join(backupDir, `${base}.${stamp}.json`);
    fs.copyFileSync(file, backupFile);
    const entries = fs.readdirSync(backupDir).filter((n) => n.startsWith(base + ".") && n.endsWith(".json")).sort();
    const excess = entries.length - 20;
    for (let i = 0; i < excess; i += 1) {
      try { fs.unlinkSync(path.join(backupDir, entries[i])); } catch {}
    }
  } catch {}
}

export function writeJson(file: string, value: unknown) {
  ensureDir(path.dirname(file));
  backupJson(file);
  writeJsonQuiet(file, value);
}

/** Atomic write without a backup, for high-frequency files such as presence. */
export function writeJsonQuiet(file: string, value: unknown) {
  ensureDir(path.dirname(file));
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), "utf8");
  fs.renameSync(tmp, file);
}

const writeQueues = new Map<string, Promise<void>>();
async function withFileLock<T>(file: string, fn: () => Promise<T> | T): Promise<T> {
  const prev = writeQueues.get(file) || Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => { release = resolve; });
  writeQueues.set(file, prev.then(() => current));
  await prev.catch(() => {});
  try {
    return await fn();
  } finally {
    release();
    if (writeQueues.get(file) === current) writeQueues.delete(file);
  }
}

export async function updateJson<T>(file: string, fallback: T, updater: (current: T) => Promise<T> | T): Promise<T> {
  return withFileLock(file, async () => {
    const current = readJson<T>(file, fallback);
    const next = await updater(current);
    writeJson(file, next);
    return next;
  });
}

export async function updateJsonQuiet<T>(file: string, fallback: T, updater: (current: T) => Promise<T> | T): Promise<T> {
  return withFileLock(file, async () => {
    const current = readJson<T>(file, fallback);
    const next = await updater(current);
    writeJsonQuiet(file, next);
    return next;
  });
}
