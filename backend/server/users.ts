import crypto from "crypto";
import { cookies } from "next/headers";
import { NODE_ENV, SESSION_SECRET } from "./config";
import { hasConsent, safeText } from "../../shared/text";
import { safeEqual, uid } from "./ids";
import type { PendingPasswordReset, PendingSignup, PublicUser, User, UserSession } from "../../shared/types";
import { FILES, readJson, updateJson } from "./store";

const USER_COOKIE = "usr";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 30 * 1000;
const RESET_CODE_TTL_MS = 10 * 60 * 1000;
const MAX_RESET_CODE_ATTEMPTS = 5;
const RESET_RESEND_COOLDOWN_MS = 30 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BD_PHONE_RE = /^(\+?880|0)?1[3-9]\d{8}$/;

type Errors = Record<string, string>;
type SignupResult = { ok: true; devCode?: string } | { ok: false; errors: Errors };

function normalizeEmail(value: unknown) {
  return safeText(value, 200).toLowerCase();
}

function normalizePhone(value: unknown) {
  return safeText(value, 40).replace(/[\s-]/g, "");
}

function exposeDevCode(code: string) {
  // Local development has no SMTP configured. Return the code to the caller only;
  // never write it to stdout, audit.log, or notification records.
  if (NODE_ENV === "production") return undefined;
  return code;
}

export function loadUsers(): User[] {
  const list = readJson<User[]>(FILES.users, []);
  return Array.isArray(list) ? list : [];
}

function loadPending(): PendingSignup[] {
  const list = readJson<PendingSignup[]>(FILES.pendingSignups, []);
  return Array.isArray(list) ? list : [];
}

function loadPendingResets(): PendingPasswordReset[] {
  const list = readJson<PendingPasswordReset[]>(FILES.passwordResets, []);
  return Array.isArray(list) ? list : [];
}

function sessionVersion(user: User) {
  const value = user.passwordChangedAt ? Date.parse(user.passwordChangedAt) : 0;
  return Number.isFinite(value) ? value : 0;
}

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPasswordHash(password: string, stored: string) {
  const [scheme, salt, hash] = String(stored || "").split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const actual = crypto.scryptSync(password, salt, 64).toString("hex");
  return safeEqual(actual, hash);
}

function hashCode(email: string, code: string) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(`${email}:${code}`).digest("hex");
}

function newCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function publicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    ...(user.phone ? { phone: user.phone } : {}),
    createdAt: user.createdAt,
  };
}

export function findUserByEmail(email: string) {
  const normalized = normalizeEmail(email);
  return loadUsers().find((u) => normalizeEmail(u.email) === normalized) || null;
}

export function getUserById(id: string) {
  return loadUsers().find((u) => u.id === id) || null;
}

function b64url(input: string | Buffer) {
  return Buffer.from(input).toString("base64url");
}

function unb64url(input: string) {
  return Buffer.from(input, "base64url").toString("utf8");
}

function sign(value: string) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");
}

export function makeUserSession(user: User): string {
  const payload: UserSession = {
    sub: user.id,
    email: user.email,
    csrf: crypto.randomBytes(24).toString("hex"),
    exp: Date.now() + SESSION_TTL_MS,
    ver: sessionVersion(user),
  };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

export async function readUserSession(): Promise<UserSession | null> {
  const raw = (await cookies()).get(USER_COOKIE)?.value;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  try {
    const expected = sign(body);
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expected);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
    const payload = JSON.parse(unb64url(body)) as UserSession;
    if (!payload?.sub || !payload?.email || !payload?.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const session = await readUserSession();
  if (!session) return null;
  const user = getUserById(session.sub);
  if (!user || normalizeEmail(user.email) !== normalizeEmail(session.email)) return null;
  if ((session.ver ?? 0) !== sessionVersion(user)) return null;
  return publicUser(user);
}

export function userCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export async function setUserSessionCookie(user: User) {
  (await cookies()).set(USER_COOKIE, makeUserSession(user), userCookieOptions());
}

export async function clearUserSessionCookie() {
  (await cookies()).set(USER_COOKIE, "", { ...userCookieOptions(), maxAge: 0 });
}

function validateNewPassword(password: unknown, confirmPassword?: unknown): Errors {
  const errors: Errors = {};
  const value = String(password || "");
  const confirmation = confirmPassword === undefined ? value : String(confirmPassword || "");
  if (value.length < 8) errors.password = "Use at least 8 characters.";
  else if (value.length > 200) errors.password = "Password is too long.";
  else if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) errors.password = "Include at least one letter and one number.";
  if (value !== confirmation) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

function validateSignup(input: {
  name: unknown;
  email: unknown;
  phone: unknown;
  password: unknown;
  confirmPassword?: unknown;
  consent?: unknown;
}) {
  const errors: Errors = {};
  const name = safeText(input.name, 80);
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);
  const password = String(input.password || "");

  if (name.length < 2) errors.name = "Please enter your full name.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (phone && !BD_PHONE_RE.test(phone)) errors.phone = "Enter a valid Bangladeshi mobile number.";
  Object.assign(errors, validateNewPassword(password, input.confirmPassword));
  const privacyConsentAt = hasConsent(input.consent) ? new Date().toISOString() : "";
  if (!privacyConsentAt) errors.consent = "Please accept the privacy policy and terms.";

  return { errors, name, email, phone, password, privacyConsentAt };
}

export async function startSignup(body: any): Promise<SignupResult> {
  const { errors, name, email, phone, password, privacyConsentAt } = validateSignup(body || {});
  if (Object.keys(errors).length) return { ok: false, errors };

  if (findUserByEmail(email)) {
    return { ok: false, errors: { email: "An account with this email already exists. Sign in instead." } };
  }

  const pending = loadPending();
  const existingPending = pending.find((p) => normalizeEmail(p.email) === email);
  if (existingPending && Date.now() - existingPending.lastSentAt < RESEND_COOLDOWN_MS) {
    return { ok: false, errors: { form: "A code was just sent. Please wait a moment before trying again." } };
  }

  const code = newCode();
  const now = Date.now();
  const record: PendingSignup = {
    email,
    name,
    ...(phone ? { phone } : {}),
    passwordHash: hashPassword(password),
    codeHash: hashCode(email, code),
    expiresAt: now + CODE_TTL_MS,
    attempts: 0,
    createdAt: new Date(now).toISOString(),
    lastSentAt: now,
    privacyConsentAt,
  };

  await updateJson<PendingSignup[]>(FILES.pendingSignups, [], (current) => [
    ...(Array.isArray(current) ? current.filter((p) => normalizeEmail(p.email) !== email && p.expiresAt > now) : []),
    record,
  ]);

  return { ok: true, devCode: exposeDevCode(code) };
}

export async function resendSignupCode(rawEmail: unknown): Promise<SignupResult> {
  const email = normalizeEmail(rawEmail);
  if (!EMAIL_RE.test(email)) return { ok: false, errors: { email: "Enter a valid email address." } };
  if (findUserByEmail(email)) {
    return { ok: false, errors: { email: "This email is already registered. Sign in instead." } };
  }

  const pending = loadPending();
  const existing = pending.find((p) => normalizeEmail(p.email) === email);
  if (!existing) {
    return { ok: false, errors: { form: "Start the signup again to receive a new code." } };
  }
  if (Date.now() - existing.lastSentAt < RESEND_COOLDOWN_MS) {
    return { ok: false, errors: { form: "Please wait a few seconds before requesting another code." } };
  }

  const code = newCode();
  const now = Date.now();
  await updateJson<PendingSignup[]>(FILES.pendingSignups, [], (current) =>
    (Array.isArray(current) ? current : []).map((p) =>
      normalizeEmail(p.email) === email
        ? { ...p, codeHash: hashCode(email, code), expiresAt: now + CODE_TTL_MS, attempts: 0, lastSentAt: now }
        : p
    )
  );

  return { ok: true, devCode: exposeDevCode(code) };
}

export async function verifySignupCode(body: any): Promise<{ ok: true; user: User } | { ok: false; errors: Errors }> {
  const email = normalizeEmail(body?.email);
  const code = safeText(body?.code, 12).replace(/\D/g, "");
  if (!EMAIL_RE.test(email)) return { ok: false, errors: { email: "Enter a valid email address." } };
  if (code.length !== 6) return { ok: false, errors: { code: "Enter the 6-digit code from your email." } };

  const pending = loadPending();
  const record = pending.find((p) => normalizeEmail(p.email) === email);
  if (!record) return { ok: false, errors: { form: "This signup has expired. Please start again." } };
  if (record.expiresAt < Date.now()) {
    await updateJson<PendingSignup[]>(FILES.pendingSignups, [], (current) =>
      (Array.isArray(current) ? current : []).filter((p) => normalizeEmail(p.email) !== email)
    );
    return { ok: false, errors: { form: "The code has expired. Start again to get a new one." } };
  }
  if (record.attempts >= MAX_CODE_ATTEMPTS) {
    return { ok: false, errors: { form: "Too many incorrect codes. Start the signup again." } };
  }

  const valid = safeEqual(hashCode(email, code), record.codeHash);
  if (!valid) {
    await updateJson<PendingSignup[]>(FILES.pendingSignups, [], (current) =>
      (Array.isArray(current) ? current : []).map((p) =>
        normalizeEmail(p.email) === email ? { ...p, attempts: p.attempts + 1 } : p
      )
    );
    const remaining = Math.max(0, MAX_CODE_ATTEMPTS - (record.attempts + 1));
    return { ok: false, errors: { code: `That code is not correct. ${remaining} attempt${remaining === 1 ? "" : "s"} left.` } };
  }

  const now = new Date().toISOString();
  const user: User = {
    id: uid("usr"),
    name: record.name,
    email: record.email,
    ...(record.phone ? { phone: record.phone } : {}),
    passwordHash: record.passwordHash,
    createdAt: now,
    verifiedAt: now,
    lastLoginAt: now,
    ...(record.privacyConsentAt ? { privacyConsentAt: record.privacyConsentAt } : {}),
  };

  if (findUserByEmail(email)) {
    await updateJson<PendingSignup[]>(FILES.pendingSignups, [], (current) =>
      (Array.isArray(current) ? current : []).filter((p) => normalizeEmail(p.email) !== email)
    );
    return { ok: false, errors: { email: "An account with this email already exists. Sign in instead." } };
  }

  try {
    await updateJson<User[]>(FILES.users, [], (current) => {
      const list = Array.isArray(current) ? current : [];
      if (list.some((u) => normalizeEmail(u.email) === email)) throw new Error("Account already exists");
      return [...list, user];
    });
  } catch {
    return { ok: false, errors: { form: "We could not create your account. Please try again." } };
  }

  await updateJson<PendingSignup[]>(FILES.pendingSignups, [], (current) =>
    (Array.isArray(current) ? current : []).filter((p) => normalizeEmail(p.email) !== email)
  );

  return { ok: true, user };
}

export async function startPasswordReset(rawEmail: unknown): Promise<{ ok: true; devCode?: string } | { ok: false; errors: Errors }> {
  const email = normalizeEmail(rawEmail);
  if (!EMAIL_RE.test(email)) return { ok: false, errors: { email: "Enter a valid email address." } };

  const user = findUserByEmail(email);
  if (!user) return { ok: true };

  const now = Date.now();
  const existing = loadPendingResets().find((p) => normalizeEmail(p.email) === email);
  if (existing && now - existing.lastSentAt < RESET_RESEND_COOLDOWN_MS) return { ok: true };

  const code = newCode();
  const record: PendingPasswordReset = {
    email,
    userId: user.id,
    codeHash: hashCode(email, code),
    expiresAt: now + RESET_CODE_TTL_MS,
    attempts: 0,
    createdAt: new Date(now).toISOString(),
    lastSentAt: now,
  };
  await updateJson<PendingPasswordReset[]>(FILES.passwordResets, [], (current) => [
    ...(Array.isArray(current) ? current.filter((p) => normalizeEmail(p.email) !== email && p.expiresAt > now) : []),
    record,
  ]);
  return { ok: true, devCode: exposeDevCode(code) };
}

export async function resendPasswordResetCode(rawEmail: unknown): Promise<{ ok: true; devCode?: string } | { ok: false; errors: Errors }> {
  const email = normalizeEmail(rawEmail);
  if (!EMAIL_RE.test(email)) return { ok: false, errors: { email: "Enter a valid email address." } };
  if (!findUserByEmail(email)) return { ok: true };

  const existing = loadPendingResets().find((p) => normalizeEmail(p.email) === email);
  if (!existing) return { ok: true };
  const now = Date.now();
  if (now - existing.lastSentAt < RESET_RESEND_COOLDOWN_MS) return { ok: true };

  const code = newCode();
  await updateJson<PendingPasswordReset[]>(FILES.passwordResets, [], (current) =>
    (Array.isArray(current) ? current : []).map((p) =>
      normalizeEmail(p.email) === email
        ? { ...p, codeHash: hashCode(email, code), expiresAt: now + RESET_CODE_TTL_MS, attempts: 0, lastSentAt: now }
        : p
    )
  );
  return { ok: true, devCode: exposeDevCode(code) };
}

export async function resetPassword(body: any): Promise<{ ok: true; user: User } | { ok: false; errors: Errors }> {
  const email = normalizeEmail(body?.email);
  const code = safeText(body?.code, 12).replace(/\D/g, "");
  const password = String(body?.password || "");
  const errors: Errors = {};
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (code.length !== 6) errors.code = "Enter the 6-digit reset code.";
  Object.assign(errors, validateNewPassword(password, body?.confirmPassword));
  if (Object.keys(errors).length) return { ok: false, errors };

  const pending = loadPendingResets().find((p) => normalizeEmail(p.email) === email);
  if (!pending) return { ok: false, errors: { form: "This reset request is no longer valid. Start again." } };

  const now = Date.now();
  if (pending.expiresAt < now) {
    await updateJson<PendingPasswordReset[]>(FILES.passwordResets, [], (current) =>
      (Array.isArray(current) ? current : []).filter((p) => normalizeEmail(p.email) !== email)
    );
    return { ok: false, errors: { form: "The reset code has expired. Start again to get a new one." } };
  }
  if (pending.attempts >= MAX_RESET_CODE_ATTEMPTS) {
    return { ok: false, errors: { form: "Too many incorrect codes. Start the reset again." } };
  }
  if (!safeEqual(hashCode(email, code), pending.codeHash)) {
    await updateJson<PendingPasswordReset[]>(FILES.passwordResets, [], (current) =>
      (Array.isArray(current) ? current : []).map((p) => (normalizeEmail(p.email) === email ? { ...p, attempts: p.attempts + 1 } : p))
    );
    const remaining = Math.max(0, MAX_RESET_CODE_ATTEMPTS - (pending.attempts + 1));
    return { ok: false, errors: { code: `That code is not correct. ${remaining} attempt${remaining === 1 ? "" : "s"} left.` } };
  }

  const existing = getUserById(pending.userId);
  if (!existing || normalizeEmail(existing.email) !== email) {
    await updateJson<PendingPasswordReset[]>(FILES.passwordResets, [], (current) =>
      (Array.isArray(current) ? current : []).filter((p) => normalizeEmail(p.email) !== email)
    );
    return { ok: false, errors: { form: "This account no longer exists. Please contact support." } };
  }

  const passwordChangedAt = new Date().toISOString();
  let users: User[];
  try {
    users = await updateJson<User[]>(FILES.users, [], (current) => {
      const list = Array.isArray(current) ? current : [];
      if (!list.some((u) => u.id === existing.id)) throw new Error("Account not found");
      return list.map((u) =>
        u.id === existing.id ? { ...u, passwordHash: hashPassword(password), passwordChangedAt } : u
      );
    });
  } catch {
    return { ok: false, errors: { form: "We could not update your password. Please try again." } };
  }

  await updateJson<PendingPasswordReset[]>(FILES.passwordResets, [], (current) =>
    (Array.isArray(current) ? current : []).filter((p) => normalizeEmail(p.email) !== email)
  );
  const updated = users.find((u) => u.id === existing.id);
  if (!updated) return { ok: false, errors: { form: "We could not update your password. Please try again." } };
  return { ok: true, user: updated };
}

export async function changePassword(userId: unknown, body: any): Promise<{ ok: true; user: User } | { ok: false; errors: Errors }> {
  const id = safeText(userId, 80);
  const user = getUserById(id);
  if (!user) return { ok: false, errors: { form: "Please sign in again to continue." } };

  const currentPassword = String(body?.currentPassword || "");
  if (!verifyPasswordHash(currentPassword, user.passwordHash)) {
    return { ok: false, errors: { currentPassword: "Your current password is not correct." } };
  }

  const password = String(body?.newPassword || "");
  const errors = validateNewPassword(password, body?.confirmPassword);
  if (Object.keys(errors).length) return { ok: false, errors };

  const passwordChangedAt = new Date().toISOString();
  let users: User[];
  try {
    users = await updateJson<User[]>(FILES.users, [], (current) => {
      const list = Array.isArray(current) ? current : [];
      return list.map((u) => (u.id === user.id ? { ...u, passwordHash: hashPassword(password), passwordChangedAt } : u));
    });
  } catch {
    return { ok: false, errors: { form: "We could not update your password. Please try again." } };
  }

  const updated = users.find((u) => u.id === user.id);
  if (!updated) return { ok: false, errors: { form: "We could not update your password. Please try again." } };
  return { ok: true, user: updated };
}

export async function loginUser(body: any): Promise<{ ok: true; user: User } | { ok: false; errors: Errors }> {
  const email = normalizeEmail(body?.email);
  const password = String(body?.password || "");
  if (!EMAIL_RE.test(email) || !password) {
    return { ok: false, errors: { form: "Enter your email and password." } };
  }

  const user = findUserByEmail(email);
  if (!user || !verifyPasswordHash(password, user.passwordHash)) {
    return { ok: false, errors: { form: "Invalid email or password." } };
  }

  const now = new Date().toISOString();
  await updateJson<User[]>(FILES.users, [], (current) =>
    (Array.isArray(current) ? current : []).map((u) => (u.id === user.id ? { ...u, lastLoginAt: now } : u))
  );

  return { ok: true, user: { ...user, lastLoginAt: now } };
}
