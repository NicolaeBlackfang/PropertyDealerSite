import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/server/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = getCurrentUser();
  return NextResponse.json({ ok: true, user }, { headers: { "Cache-Control": "no-store" } });
}
