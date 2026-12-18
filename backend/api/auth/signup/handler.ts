import { NextResponse } from "next/server";
import { rateLimit } from "@backend/server/rateLimit";
import { startSignup } from "@backend/server/users";
import { audit } from "@backend/server/audit";
import { clientRateKey } from "@backend/server/request";

export async function handleSignupPost(req: Request) {
  const rateKey = clientRateKey(req);
  const rl = rateLimit(`auth-signup:${rateKey}`, { windowMs: 60 * 60 * 1000, max: 10 });
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, errors: { form: "Too many signup attempts. Please try again later." } },
      { status: 429, headers: { "Retry-After": "600" } }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const result = await startSignup(body || {});
  if (!result.ok) {
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
  }

  audit("user.signup.code_sent", {});
  return NextResponse.json({ ok: true, step: "verify", devCode: result.devCode });
}
