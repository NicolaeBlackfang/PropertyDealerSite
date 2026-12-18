import { NextResponse } from "next/server";
import { audit } from "@backend/server/audit";
import { rateLimit } from "@backend/server/rateLimit";
import { findUserByEmail, resendPasswordResetCode } from "@backend/server/users";
import { clientRateKey } from "@backend/server/request";

export async function handleResendResetCodePost(req: Request) {
  const rateKey = clientRateKey(req);

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const email = String(body?.email || "").trim().toLowerCase().slice(0, 200);
  const byKey = rateLimit(`auth-reset-resend-key:${rateKey}`, { windowMs: 15 * 60 * 1000, max: 8 });
  const byEmail = email ? rateLimit(`auth-reset-resend-email:${email}`, { windowMs: 60 * 60 * 1000, max: 5 }) : { ok: true };
  if (!byKey.ok || !byEmail.ok) {
    return NextResponse.json(
      { ok: false, errors: { form: "Too many requests. Please try again later." } },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  const result = await resendPasswordResetCode(body?.email);
  if (!result.ok) {
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
  }

  const existing = findUserByEmail(email);
  audit("user.password_reset.code_resent", { email, ...(existing ? { userId: existing.id } : {}) });
  return NextResponse.json({ ok: true, devCode: result.devCode });
}
