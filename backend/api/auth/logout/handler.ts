import { NextResponse } from "next/server";
import { clearUserSessionCookie, getCurrentUser } from "@backend/server/users";
import { audit } from "@backend/server/audit";

export async function handleLogoutPost() {
  const user = getCurrentUser();
  if (user) audit("user.logout", { email: user.email });
  clearUserSessionCookie();
  return NextResponse.json({ ok: true });
}
