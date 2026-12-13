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
