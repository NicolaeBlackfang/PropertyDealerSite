import { NextResponse } from "next/server";
import { rateLimit } from "@backend/server/rateLimit";
import { resendSignupCode } from "@backend/server/users";
import { audit } from "@backend/server/audit";
import { clientRateKey } from "@backend/server/request";

export async function handleResendCodePost(req: Request) {
  const rateKey = clientRateKey(req);
  const rl = rateLimit(`auth-resend:${rateKey}`, { windowMs: 15 * 60 * 1000, max: 6 });
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, errors: { form: "Too many requests. Please try again later." } },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const result = await resendSignupCode(body?.email);
  if (!result.ok) {
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
  }

  audit("user.signup.code_resent", {});
  return NextResponse.json({ ok: true, devCode: result.devCode });
}
