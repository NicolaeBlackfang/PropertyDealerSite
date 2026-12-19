import { NextResponse } from "next/server";
import { getCurrentUser, getUserById } from "@backend/server/users";
import { createSavedSearch, deleteSavedSearch, listSavedSearches } from "@backend/server/savedSearches";
import { safeText } from "@shared/text";

export async function handleSavedSearchesGet() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });
  return NextResponse.json({ ok: true, items: listSavedSearches(user.id) });
}

export async function handleSavedSearchPost(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in to save a search." }, { status: 401 });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }

  const fullUser = getUserById(user.id);
  if (!fullUser?.email) return NextResponse.json({ ok: false, error: "Account not found." }, { status: 401 });

  const result = await createSavedSearch(user.id, body || {});
  if ("error" in result) return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, item: result });
}

export async function handleSavedSearchDelete(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
  const id = safeText(body?.id, 80);
  if (!id) return NextResponse.json({ ok: false, error: "Missing search id." }, { status: 400 });
  const removed = await deleteSavedSearch(user.id, id);
  return NextResponse.json({ ok: true, removed });
}
