import type { Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

export type ConsoleError = {
  type: string;
  text: string;
  location?: string;
};

/**
 * Collects browser console errors and page errors. Intended to be attached before
 * navigation. Filters obvious non-actionable noise (empty messages/favicon).
 */
export function collectConsoleErrors(page: Page): ConsoleError[] {
  const errors: ConsoleError[] = [];

  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text().trim();
    if (shouldIgnoreConsoleError(text)) return;
    const location = msg.location();
    errors.push({
      type: msg.type(),
      text,
      location: location?.url ? `${location.url}:${location.lineNumber}:${location.columnNumber}` : undefined,
    });
  });

  page.on("pageerror", (error) => {
    const text = String(error?.message || error).trim();
    if (shouldIgnoreConsoleError(text)) return;
    errors.push({ type: "pageerror", text });
  });

  return errors;
}

function shouldIgnoreConsoleError(text: string): boolean {
  if (!text) return true;
  // Favicon requests can surface as console errors in some browsers; not app behavior.
  if (/favicon\.ico/i.test(text) && /failed to load resource/i.test(text)) return true;
  return false;
}

export type AdminCredentials = { email: string; password: string };

/**
 * Returns admin credentials for authenticated smoke tests.
 * Prefers process.env. Falls back to frontend/.env for local runs.
 * Password hash-only setups are skipped because the UI login needs a password.
 */
export function getAdminCredentials(): AdminCredentials | null {
  const env = readEnvFallback();
  const email = (process.env.ADMIN_EMAIL || env.ADMIN_EMAIL || "").trim();
  const password = (process.env.ADMIN_PASSWORD || env.ADMIN_PASSWORD || "").trim();

  if (!email || !password) return null;
  return { email, password };
}

function readEnvFallback(): Record<string, string> {
  // Playwright config also loads .env, but tests/helpers may be used directly.
  const envPath = path.resolve(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, "utf8");
  const values: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

export function formatConsoleErrors(errors: ConsoleError[]): string {
  return errors
    .map((error) => `[${error.type}] ${error.text}${error.location ? ` (${error.location})` : ""}`)
    .join("\n");
}
