import { NextResponse } from "next/server";
import { audit } from "@backend/server/audit";
import { rateLimit } from "@backend/server/rateLimit";
import { findUserByEmail, resetPassword } from "@backend/server/users";
import { clientRateKey } from "@backend/server/request";

export async function handleResetPasswordPost(req: Request) {
  const rateKey = clientRateKey(req);

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const email = String(body?.email || "").trim().toLowerCase().slice(0, 200);
  const byKey = rateLimit(`auth-reset-key:${rateKey}`, { windowMs: 15 * 60 * 1000, max: 12 });
  const byEmail = email ? rateLimit(`auth-reset-email:${email}`, { windowMs: 15 * 60 * 1000, max: 12 }) : { ok: true };
  if (!byKey.ok || !byEmail.ok) {
    return NextResponse.json(
      { ok: false, errors: { form: "Too many attempts. Please try again later." } },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  const result = await resetPassword(body || {});
  if (!result.ok) {
    const existing = findUserByEmail(email);
    audit("user.password_reset.failure", { email, ...(existing ? { userId: existing.id } : {}) });
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
  }

  audit("user.password_reset.success", { email: result.user.email, userId: result.user.id });
  return NextResponse.json({ ok: true });
}
