import { NextResponse } from "next/server";
import { getCurrentUser } from "@backend/server/users";

export async function handleMeGet() {
  const user = getCurrentUser();
  return NextResponse.json({ ok: true, user });
}
