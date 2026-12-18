import { NextResponse } from "next/server";
import { audit } from "@backend/server/audit";
import { rateLimit } from "@backend/server/rateLimit";
import { changePassword, getCurrentUser, setUserSessionCookie } from "@backend/server/users";

export async function handleChangePasswordPost(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, errors: { form: "Please sign in to continue." } }, { status: 401 });
  }

  const rl = rateLimit(`auth-change:${user.id}`, { windowMs: 15 * 60 * 1000, max: 10 });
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

  const result = await changePassword(user.id, body || {});
  if (!result.ok) {
    audit("user.password.change_failure", { userId: user.id, email: user.email });
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
  }

  await setUserSessionCookie(result.user);
  audit("user.password.change", { userId: user.id, email: user.email });
  return NextResponse.json({ ok: true });
}
