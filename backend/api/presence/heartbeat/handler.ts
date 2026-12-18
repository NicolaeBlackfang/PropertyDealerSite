import { NextResponse } from "next/server";
import { getCurrentUser } from "@backend/server/users";
import { markOffline, touchPresence } from "@backend/server/presence";
import { rateLimit } from "@backend/server/rateLimit";

export async function handlePresencePost(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const rl = rateLimit(`presence:${user.id}`, { windowMs: 10 * 1000, max: 6 });
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 });

  let body: any = {};
  try {
    body = await req.json();
  } catch {}

  if (body?.offline === true) {
    await markOffline(user.id);
  } else {
    await touchPresence(user.id);
  }
  return NextResponse.json({ ok: true });
}
