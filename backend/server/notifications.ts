import { FILES, readJson, updateJson } from "./store";
import { NOTIFICATION_WEBHOOK_URL, NODE_ENV } from "./config";
import { uid } from "./ids";
import { safeText } from "../../shared/text";
import { whatsappLink } from "../../shared/format";
import type { Inquiry, Notification, NotificationChannel, Property, SavedSearch, Settings } from "../../shared/types";

function loadNotifications(): Notification[] {
  const list = readJson<Notification[]>(FILES.notifications, []);
  return Array.isArray(list) ? list.slice(-300) : [];
}

export function listNotifications(limit = 50): Notification[] {
  return loadNotifications().slice(-Math.max(1, Math.min(limit, 300))).reverse();
}

export async function deleteNotification(id: string): Promise<boolean> {
  const target = safeText(id, 80);
  if (!target) return false;
  let removed = false;
  await updateJson<Notification[]>(FILES.notifications, [], (current) => {
    const list = Array.isArray(current) ? current : [];
    return list.filter((item) => {
      if (item.id === target) {
        removed = true;
        return false;
      }
      return true;
    });
  });
  return removed;
}

export async function clearNotifications(): Promise<number> {
  let count = 0;
  await updateJson<Notification[]>(FILES.notifications, [], (current) => {
    const list = Array.isArray(current) ? current : [];
    count = list.length;
    return [];
  });
  return count;
}

async function deliver(record: Notification) {
  if (!NOTIFICATION_WEBHOOK_URL) return { status: "queued" as const };
  try {
    const response = await fetch(NOTIFICATION_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
      signal: AbortSignal.timeout(4000),
    });
    return response.ok ? ({ status: "sent" as const }) : ({ status: "failed" as const, error: `Webhook returned ${response.status}` });
  } catch (error) {
    return { status: "failed" as const, error: error instanceof Error ? error.message.slice(0, 200) : "Delivery failed" };
  }
}

async function queue(input: {
  type: string;
  channel: NotificationChannel;
  to: string;
  subject: string;
  body: string;
  meta?: Record<string, string>;
}) {
  const record: Notification = {
    id: uid("ntf"),
    type: input.type,
    channel: input.channel,
    to: safeText(input.to, 300),
    subject: safeText(input.subject, 200),
    body: safeText(input.body, 4000),
    createdAt: new Date().toISOString(),
    status: "queued",
    ...(input.meta ? { meta: input.meta } : {}),
  };

  const delivery = await deliver(record);
  record.status = delivery.status;
  if ("error" in delivery && delivery.error) record.error = delivery.error;

  await updateJson<Notification[]>(FILES.notifications, [], (current) => [
    ...(Array.isArray(current) ? current : []),
    record,
  ].slice(-300));

  if (NODE_ENV !== "production") {
    console.info(`[notify:${record.channel}] ${record.subject} → ${record.to || "team"}`);
  }
  return record;
}

function inquiryLink(settings: Settings, inquiry: Inquiry) {
  const base = settings.siteUrl || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/admin/inquiries?open=${encodeURIComponent(inquiry.id)}`;
}

export async function notifyNewInquiry(inquiry: Inquiry, settings: Settings) {
  const subject = `New inquiry from ${inquiry.name}`;
  const body = `${inquiry.message}\n\nPhone: ${inquiry.phone}\nEmail: ${inquiry.email || "Not provided"}\nProperty: ${inquiry.propertySlug || "General"}\nView: ${inquiryLink(settings, inquiry)}`;
  const jobs: Promise<Notification>[] = [queue({ type: "inquiry.new", channel: "email", to: settings.email || "admin", subject, body })];

  if (settings.whatsappNumber) {
    jobs.push(
      queue({
        type: "inquiry.new",
        channel: "whatsapp",
        to: settings.whatsappNumber,
        subject,
        body: `New inquiry from ${inquiry.name} (${inquiry.phone}): ${safeText(inquiry.message, 240)}`,
        meta: { link: whatsappLink(settings.whatsappNumber, `New inquiry from ${inquiry.name}: ${safeText(inquiry.message, 240)}`) },
      }),
    );
  }
  return Promise.all(jobs);
}

export async function notifyAdminReply(inquiry: Inquiry, settings: Settings, message: string) {
  if (!inquiry.email || !inquiry.phone) return [];
  const subject = `Reply from ${settings.siteName}`;
  const body = `${message}\n\nYou can view the full conversation in your account: ${(settings.siteUrl || "").replace(/\/$/, "")}/account`;
  const jobs: Promise<Notification>[] = [
    queue({ type: "inquiry.admin_reply", channel: "email", to: inquiry.email, subject, body }),
  ];

  if (inquiry.phone) {
    const text = `${settings.siteName}: ${safeText(message, 240)}`;
    jobs.push(
      queue({
        type: "inquiry.admin_reply",
        channel: "whatsapp",
        to: inquiry.phone,
        subject,
        body: text,
        meta: { link: whatsappLink(inquiry.phone, text) },
      }),
    );
  }
  return Promise.all(jobs);
}

export async function notifyCustomerReply(inquiry: Inquiry, settings: Settings, message: string) {
  const subject = `New reply from ${inquiry.name}`;
  const body = `${message}\n\nConversation: ${inquiryLink(settings, inquiry)}`;
  return Promise.all([
    queue({ type: "inquiry.customer_reply", channel: "email", to: settings.email || "admin", subject, body }),
  ]);
}

export async function notifySavedSearchMatch(search: SavedSearch, property: Property, settings: Pick<Settings, "siteName" | "siteUrl">, toEmail: string) {
  const base = (settings.siteUrl || "http://localhost:3000").replace(/\/$/, "");
  const link = `${base}/properties/${encodeURIComponent(property.slug)}`;
  const subject = `${settings.siteName || "Property update"}: new match for "${search.name}"`;
  const body = `A property matching your saved search "${search.name}" is now available.\n\n${property.title}\n${property.location || ""}\n${property.price ? `Price: ${property.price}` : ""}\n\nView property: ${link}\nManage saved searches: ${base}/account?tab=dealing`;
  return queue({
    type: "saved_search.match",
    channel: "email",
    to: toEmail,
    subject,
    body,
    meta: { searchId: search.id, propertySlug: property.slug },
  });
}
