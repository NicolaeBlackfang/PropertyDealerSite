import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/server/rateLimit";
import { loginUser, publicUser, setUserSessionCookie } from "@/lib/server/users";
import { audit } from "@/lib/server/audit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = rateLimit(`auth-login:${ip}`, { windowMs: 15 * 60 * 1000, max: 12 });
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
    audit("user.login.failure", { ip, email });
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 401 });
  }

  setUserSessionCookie(result.user);
  audit("user.login.success", { ip, email: result.user.email });
  return NextResponse.json({ ok: true, user: publicUser(result.user) });
}
