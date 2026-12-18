import { NextResponse } from "next/server";
import { getCurrentUser } from "@backend/server/users";
import { countUnreadForCustomer } from "@backend/server/messages";

export async function handleUnreadGet() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, count: 0 });
  const count = await countUnreadForCustomer(user.id, user.email);
  return NextResponse.json({ ok: true, count });
}
