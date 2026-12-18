import { NextResponse } from "next/server";
import { getCurrentUser } from "@backend/server/users";
import { appendInquiryMessage, markInquiryRead } from "@backend/server/messages";
import { notifyCustomerReply } from "@backend/server/notifications";
import { loadSettings } from "@backend/server/data";
import { audit } from "@backend/server/audit";
import { rateLimit } from "@backend/server/rateLimit";
import { safeText } from "@shared/text";

const forbidden = () => NextResponse.json({ ok: false, error: "You cannot access this conversation." }, { status: 403 });
const notFound = () => NextResponse.json({ ok: false, error: "Conversation not found." }, { status: 404 });

export async function handleInquiryPost(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Please sign in to continue." }, { status: 401 });
  }

  const inquiryId = safeText(params.id, 80);
  if (!inquiryId) return notFound();

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  if (body?.action === "read") {
    const result = await markInquiryRead(inquiryId, "customer", { userId: user.id, email: user.email });
    if (!result.ok) return result.code === "forbidden" ? forbidden() : notFound();
    return NextResponse.json({ ok: true });
  }

  if (body?.action !== "reply") {
    return NextResponse.json({ ok: false, error: "Invalid action." }, { status: 400 });
  }

  const rl = rateLimit(`inquiry-reply:${user.id}`, { windowMs: 60 * 1000, max: 20 });
  if (!rl.ok) {
    return NextResponse.json({ ok: false, error: "You are sending messages too quickly. Please wait a moment." }, { status: 429 });
  }

  const text = safeText(body?.body, 4000);
  if (!text) {
    return NextResponse.json({ ok: false, error: "Write a message before sending." }, { status: 422 });
  }

  const result = await appendInquiryMessage(inquiryId, { role: "customer", userId: user.id, email: user.email, authorName: user.name }, text);
  if (!result.ok) {
    const code = "code" in result ? result.code : undefined;
    if (code === "archived") {
      return NextResponse.json(
        { ok: false, error: "This inquiry was closed by the property team. It is read-only until it is removed from your account." },
        { status: 409 },
      );
    }
    return code === "forbidden" ? forbidden() : notFound();
  }

  audit("inquiry.message", { id: inquiryId, userId: user.id });
  const sent = await notifyCustomerReply(result.inquiry, loadSettings(), text);
  audit("notification.queued", { inquiry: inquiryId, count: sent.length, channels: sent.map((n) => n.channel) });
  return NextResponse.json({ ok: true, message: result.message, status: result.inquiry.status });
}
