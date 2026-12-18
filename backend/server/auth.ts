import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PASSWORD_HASH, ADMIN_PATH, NODE_ENV, SESSION_SECRET } from "./config";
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

export function readSession(): SessionPayload | null {
  const raw = cookies().get("adm")?.value;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  try {
    const expected = sign(body);
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const payload = JSON.parse(unb64url(body)) as SessionPayload;
    if (!payload?.email || !payload?.exp || payload.exp < Date.now()) return null;
    if (ADMIN_EMAIL && payload.email !== ADMIN_EMAIL) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getSession() {
  return readSession();
}

export function requireAdmin(): SessionPayload {
  const s = readSession();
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
