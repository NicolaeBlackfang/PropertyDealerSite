import { NextResponse } from "next/server";
import { clearUserSessionCookie, getCurrentUser } from "@backend/server/users";
import { audit } from "@backend/server/audit";
import { markOffline } from "@backend/server/presence";

export async function handleLogoutPost(_req?: Request) {
  const user = await getCurrentUser();
  if (user) {
    audit("user.logout", { email: user.email, userId: user.id });
    await markOffline(user.id);
  }
  await clearUserSessionCookie();
  return NextResponse.json({ ok: true });
}
