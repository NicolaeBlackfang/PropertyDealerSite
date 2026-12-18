import { NextResponse } from "next/server";
import { rateLimit } from "@backend/server/rateLimit";
import { setUserSessionCookie, verifySignupCode } from "@backend/server/users";
import { audit } from "@backend/server/audit";
import { publicUser } from "@backend/server/users";
import { clientRateKey } from "@backend/server/request";

export async function handleVerifySignupPost(req: Request) {
  const rateKey = clientRateKey(req);
  const rl = rateLimit(`auth-verify:${rateKey}`, { windowMs: 15 * 60 * 1000, max: 20 });
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, errors: { form: "Too many attempts. Please try again later." } },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const result = await verifySignupCode({ email: body?.email, code: body?.code });
  if (!result.ok) {
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
  }

  await setUserSessionCookie(result.user);
  audit("user.signup.verified", { email: result.user.email, userId: result.user.id });
  return NextResponse.json({ ok: true, user: publicUser(result.user) });
}
