import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/server/rateLimit";
import { setUserSessionCookie, verifySignupCode } from "@/lib/server/users";
import { audit } from "@/lib/server/audit";
import { publicUser } from "@/lib/server/users";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = rateLimit(`auth-verify:${ip}`, { windowMs: 15 * 60 * 1000, max: 20 });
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

  try {
    const result = await verifySignupCode(body || {});
    if (!result.ok) {
      return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
    }

    setUserSessionCookie(result.user);
    audit("user.signup.verified", { email: result.user.email, ip });
    return NextResponse.json({ ok: true, user: publicUser(result.user) });
  } catch {
    return NextResponse.json(
      { ok: false, errors: { form: "We could not verify your account. Please try again." } },
      { status: 500 }
    );
  }
}
