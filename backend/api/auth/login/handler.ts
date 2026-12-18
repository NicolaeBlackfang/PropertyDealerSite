import { NextResponse } from "next/server";
import { rateLimit } from "@backend/server/rateLimit";
import { findUserByEmail, loginUser, publicUser, setUserSessionCookie } from "@backend/server/users";
import { audit } from "@backend/server/audit";
import { clientRateKey } from "@backend/server/request";

export async function handleLoginPost(req: Request) {
  const rateKey = clientRateKey(req);
  const rl = rateLimit(`auth-login:${rateKey}`, { windowMs: 15 * 60 * 1000, max: 12 });
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, errors: { form: "Too many sign-in attempts. Please try again later." } },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const result = await loginUser(body || {});
  if (!result.ok) {
    const email = String(body?.email || "").toLowerCase().slice(0, 200);
    const existing = findUserByEmail(email);
    audit("user.login.failure", { email, ...(existing ? { userId: existing.id } : {}) });
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 401 });
  }

  await setUserSessionCookie(result.user);
  audit("user.login.success", { email: result.user.email, userId: result.user.id });
  return NextResponse.json({ ok: true, user: publicUser(result.user) });
}
