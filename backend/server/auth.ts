import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_PASSWORD_HASH,
  ADMIN_PATH,
  NODE_ENV,
  SESSION_SECRET,
} from "./config";
import { safeEqual } from "./ids";

type SessionPayload = { email: string; csrf: string; exp: number };

function b64url(input: string | Buffer) {
  return Buffer.from(input).toString("base64url");
}
function unb64url(input: string) {
  return Buffer.from(input, "base64url").toString("utf8");
}
function sign(value: string) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");
}

export function adminConfigured() {
  return Boolean(ADMIN_EMAIL && (ADMIN_PASSWORD || ADMIN_PASSWORD_HASH));
}

export function verifyPassword(input: string) {
  const plain = String(input || "");
  if (ADMIN_PASSWORD_HASH) {
    if (ADMIN_PASSWORD_HASH.startsWith("sha256:")) {
      const expected = ADMIN_PASSWORD_HASH.slice("sha256:".length);
      const actual = crypto.createHash("sha256").update(plain).digest("hex");
      if (safeEqual(actual, expected)) return true;
    } else if (safeEqual(plain, ADMIN_PASSWORD_HASH)) {
      return true;
    }
  }
  if (ADMIN_PASSWORD) return safeEqual(plain, ADMIN_PASSWORD);
  return false;
}

export function makeSession(email: string): string {
  const payload: SessionPayload = { email, csrf: crypto.randomBytes(24).toString("hex"), exp: Date.now() + 12 * 60 * 60 * 1000 };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

function readSignedCookie<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  try {
    if (!safeEqual(sig, sign(body))) return null;
    return JSON.parse(unb64url(body)) as T;
  } catch {
    return null;
  }
}

export async function readSession(): Promise<SessionPayload | null> {
  const payload = readSignedCookie<SessionPayload>((await cookies()).get("adm")?.value);
  if (!payload?.email || !payload?.csrf || !payload?.exp || payload.exp < Date.now()) return null;
  if (ADMIN_EMAIL && payload.email !== ADMIN_EMAIL) return null;
  return payload;
}

export async function getSession() {
  return readSession();
}

export async function requireAdmin(): Promise<SessionPayload> {
  const s = await readSession();
  if (!s) redirect(`${ADMIN_PATH}/login`);
  return s;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: NODE_ENV === "production",
    path: ADMIN_PATH,
    maxAge: 60 * 60 * 12,
  };
}

/** Rejects cross-site form posts and client-side action calls. */
export async function assertAdminOrigin() {
  const h = await headers();
  const origin = String(h.get("origin") || "").trim();
  const host = String(h.get("x-forwarded-host") || h.get("host") || "")
    .split(",")[0]
    .trim();
  if (origin) {
    let allowed = false;
    try {
      const parsed = new URL(origin);
      allowed = Boolean(host) && parsed.host === host && (parsed.protocol === "http:" || parsed.protocol === "https:");
    } catch {}
    if (!allowed) redirect(`${ADMIN_PATH}/login?error=${encodeURIComponent("Request rejected. Please try again.")}`);
  }
  const fetchSite = String(h.get("sec-fetch-site") || "").trim();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site") {
    redirect(`${ADMIN_PATH}/login?error=${encodeURIComponent("Request rejected. Please try again.")}`);
  }
}

export async function requireAdminWithCsrf(token: unknown): Promise<SessionPayload> {
  await assertAdminOrigin();
  const session = await readSession();
  if (!session) redirect(`${ADMIN_PATH}/login`);
  if (!safeEqual(String(token || ""), session.csrf)) {
    redirect(`${ADMIN_PATH}/login?error=${encodeURIComponent("Your session expired. Please sign in again.")}`);
  }
  return session;
}

export async function requireAdminCsrf(formData: FormData): Promise<SessionPayload> {
  return requireAdminWithCsrf(formData.get("csrf"));
}

export async function finishAdminLogin(email: string) {
  (await cookies()).set("adm", makeSession(email), sessionCookieOptions());
}
