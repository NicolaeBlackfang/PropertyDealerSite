import { NextResponse } from "next/server";
import { audit } from "@backend/server/audit";
import { rateLimit } from "@backend/server/rateLimit";
import { findUserByEmail, startPasswordReset } from "@backend/server/users";
import { clientRateKey } from "@backend/server/request";

export async function handleForgotPasswordPost(req: Request) {
  const rateKey = clientRateKey(req);

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const email = String(body?.email || "").trim().toLowerCase().slice(0, 200);
  const byKey = rateLimit(`auth-forgot-key:${rateKey}`, { windowMs: 15 * 60 * 1000, max: 8 });
  const byEmail = email ? rateLimit(`auth-forgot-email:${email}`, { windowMs: 60 * 60 * 1000, max: 5 }) : { ok: true };
  if (!byKey.ok || !byEmail.ok) {
    return NextResponse.json(
      { ok: false, errors: { form: "Too many requests. Please try again later." } },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  const result = await startPasswordReset(body?.email);
  if (!result.ok) {
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
  }

  const existing = findUserByEmail(email);
  audit("user.password_reset.requested", { email, ...(existing ? { userId: existing.id } : {}) });
  return NextResponse.json({
    ok: true,
    step: "verify",
    devCode: result.devCode,
    message: "If that email is registered, a 6-digit reset code is ready.",
  });
}
