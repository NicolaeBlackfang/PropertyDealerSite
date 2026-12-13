import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/server/rateLimit";
import { startSignup } from "@/lib/server/users";
import { audit } from "@/lib/server/audit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = rateLimit(`auth-signup:${ip}`, { windowMs: 60 * 60 * 1000, max: 10 });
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

  audit("user.signup.code_sent", { ip });
  return NextResponse.json({ ok: true, step: "verify", devCode: result.devCode });
}
