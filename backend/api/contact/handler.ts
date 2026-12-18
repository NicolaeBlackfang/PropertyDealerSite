import { NextResponse } from "next/server";
import { createInquiry, loadSettings } from "@backend/server/data";
import { notifyNewInquiry } from "@backend/server/notifications";
import { audit } from "@backend/server/audit";
import { rateLimit } from "@backend/server/rateLimit";
import { getCurrentUser } from "@backend/server/users";
import { clientRateKey } from "@backend/server/request";

export async function handleContactPost(req: Request) {
  const rateKey = clientRateKey(req);
  const rl = rateLimit(`contact:${rateKey}`, { windowMs: 10 * 60 * 1000, max: 5 });
  if (!rl.ok) {
    return NextResponse.json({ ok: false, errors: { form: "Too many requests. Please try again later." } }, { status: 429, headers: { "Retry-After": "600" } });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, errors: { form: "Please sign in or create an account to send an inquiry." } },
      { status: 401 }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const settings = loadSettings();
  const result = await createInquiry(body || {}, {
    userAgent: req.headers.get("user-agent") || "",
    userId: user.id,
    accountEmail: user.email,
  });
  if ((result as any).spam) {
    audit("inquiry.spam_blocked", { userId: user.id });
    return NextResponse.json({ ok: true });
  }
  if ((result as any).errors) {
    return NextResponse.json({ ok: false, errors: (result as any).errors }, { status: 422 });
  }
  const inquiry = (result as any).inquiry;
  audit("inquiry.saved", { id: inquiry.id, propertySlug: inquiry.propertySlug, userId: user.id });
  const sent = await notifyNewInquiry(inquiry, settings);
  audit("notification.queued", { inquiry: inquiry.id, count: sent.length, channels: sent.map((n) => n.channel) });
  return NextResponse.json({ ok: true, id: inquiry.id });
}
