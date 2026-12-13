import { NextResponse } from "next/server";
import { clearUserSessionCookie, getCurrentUser } from "@/lib/server/users";
import { audit } from "@/lib/server/audit";

export const runtime = "nodejs";

export async function POST() {
  const user = getCurrentUser();
  clearUserSessionCookie();
  if (user) audit("user.logout", { email: user.email });
  return NextResponse.json({ ok: true });
}
