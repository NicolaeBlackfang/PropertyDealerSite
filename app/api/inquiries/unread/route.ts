import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/server/users";
import { countUnreadForCustomer } from "@/lib/server/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, count: 0 });
  return NextResponse.json({ ok: true, count: countUnreadForCustomer(user.id, user.email) });
}
