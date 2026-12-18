import { NextResponse } from "next/server";
import { getCurrentUser } from "@backend/server/users";
import { getFavorites, setFavorite } from "@backend/server/favorites";
import { loadProperties } from "@backend/server/data";
import { safeText } from "@shared/text";

export async function handleFavoritesGet() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const slugs = getFavorites(user.id);
  return NextResponse.json({ ok: true, slugs, count: slugs.length });
}

export async function handleFavoritesPost(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in or create an account to save properties." }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const slug = safeText(body?.slug, 120);
  if (!slug || !loadProperties().some((property) => property.slug === slug)) {
    return NextResponse.json({ ok: false, error: "Property not found." }, { status: 404 });
  }

  const favorite = body?.favorite === undefined ? !getFavorites(user.id).includes(slug) : Boolean(body.favorite);
  const result = await setFavorite(user.id, slug, favorite);
  return NextResponse.json({ ok: true, ...result });
}
