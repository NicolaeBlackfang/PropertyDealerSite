import { NextResponse } from "next/server";
import { clearUserSessionCookie, getCurrentUser } from "@backend/server/users";
import { audit } from "@backend/server/audit";
import { markOffline } from "@backend/server/presence";

export async function handleLogoutPost(_req?: Request) {
  const user = getCurrentUser();
  if (user) {
    audit("user.logout", { email: user.email, userId: user.id });
    await markOffline(user.id);
  }
  clearUserSessionCookie();
  return NextResponse.json({ ok: true });
}
