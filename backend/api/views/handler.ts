import { NextResponse } from "next/server";
import { loadProperties } from "@backend/server/data";
import { recordPropertyView } from "@backend/server/views";
import { rateLimit } from "@backend/server/rateLimit";
import { safeText } from "@shared/text";
import { clientRateKey } from "@backend/server/request";

export async function handleViewPost(req: Request) {
  const rateKey = clientRateKey(req);
  const limit = rateLimit(`view:${rateKey}`, { windowMs: 60 * 1000, max: 30 });
  if (!limit.ok) return NextResponse.json({ ok: false }, { status: 429 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const slug = safeText(body?.slug, 120);
  if (!slug || !loadProperties().some((property) => property.slug === slug)) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  const counts = await recordPropertyView(slug);
  return NextResponse.json({ ok: true, count: counts[slug] || 1 });
}
