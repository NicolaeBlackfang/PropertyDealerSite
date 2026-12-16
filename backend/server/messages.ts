import { loadAdminInquiries, loadInquiries, normalizeInquiry, purgeExpiredInquiries } from "./data";
import { FILES, updateJson } from "./store";
import type { Inquiry, InquiryMessage } from "../../shared/types";
import { uid } from "./ids";
import { safeText } from "../../shared/text";

export type MessageActor = {
  role: "customer" | "admin";
  authorName: string;
  userId?: string;
  email?: string;
};

type Failure = { ok: false; code: "not_found" | "forbidden" | "invalid" | "archived" };
type Success = { ok: true; inquiry: Inquiry; message: InquiryMessage };

function ownsInquiry(inquiry: Inquiry, userId?: string, email?: string) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  return Boolean(
    (userId && inquiry.meta?.userId === userId) ||
      (normalizedEmail && String(inquiry.email || "").trim().toLowerCase() === normalizedEmail),
  );
}

async function withInquiries<T>(updater: (list: Inquiry[]) => { list: Inquiry[]; result: T }): Promise<T> {
  let result!: T;
  await updateJson<Inquiry[]>(FILES.inquiries, [], (current) => {
    const list = purgeExpiredInquiries((Array.isArray(current) ? current : []).map(normalizeInquiry));
    const outcome = updater(list);
    result = outcome.result;
    return outcome.list;
  });
  return result;
}

export async function appendInquiryMessage(inquiryId: string, actor: MessageActor, body: string): Promise<Success | Failure> {
  const text = safeText(body, 4000);
  if (!text) return { ok: false, code: "invalid" };

  return withInquiries<Success | Failure>((list) => {
    const index = list.findIndex((i) => i.id === inquiryId);
    if (index < 0) return { list, result: { ok: false, code: "not_found" } };
    const target = list[index];
    if (actor.role === "customer" && !ownsInquiry(target, actor.userId, actor.email)) {
      return { list, result: { ok: false, code: "forbidden" } };
    }
    if (target.adminDeletedAt) {
      return { list, result: { ok: false, code: "archived" } };
    }

    const createdAt = new Date().toISOString();
    const message: InquiryMessage = {
      id: uid("msg"),
      authorRole: actor.role,
      authorName: safeText(actor.authorName, 80) || (actor.role === "admin" ? "Property Dealer Team" : "Customer"),
      body: text,
      createdAt,
    };

    const next: Inquiry = {
      ...target,
      messages: [...(target.messages || []), message],
      lastMessageAt: createdAt,
      updatedAt: createdAt,
    };

    if (actor.role === "admin") {
      next.unreadForCustomer = (target.unreadForCustomer || 0) + 1;
      next.unreadForAdmin = 0;
      next.status = target.status === "closed" || target.status === "new" ? "contacted" : target.status;
    } else {
      next.unreadForAdmin = (target.unreadForAdmin || 0) + 1;
      next.unreadForCustomer = 0;
      next.status = target.status === "closed" ? "contacted" : target.status || "new";
    }

    const updated = [...list];
    updated[index] = next;
    return { list: updated, result: { ok: true, inquiry: next, message } };
  });
}

export async function markInquiryRead(
  inquiryId: string,
  role: "customer" | "admin",
  actor: { userId?: string; email?: string } = {},
): Promise<{ ok: boolean; code?: "not_found" | "forbidden" }> {
  return withInquiries<{ ok: boolean; code?: "not_found" | "forbidden" }>((list) => {
    const index = list.findIndex((i) => i.id === inquiryId);
    if (index < 0) return { list, result: { ok: false, code: "not_found" } };
    const target = list[index];
    if (role === "customer" && !ownsInquiry(target, actor.userId, actor.email)) {
      return { list, result: { ok: false, code: "forbidden" } };
    }

    const key = role === "admin" ? "unreadForAdmin" : "unreadForCustomer";
    if (!target[key]) return { list, result: { ok: true } };

    const updated = [...list];
    updated[index] = { ...target, [key]: 0 };
    return { list: updated, result: { ok: true } };
  });
}

export function countUnreadForAdmin() {
  return loadAdminInquiries().filter((i) => (i.unreadForAdmin || 0) > 0).length;
}

export function countUnreadForCustomer(userId: string, email?: string) {
  return loadInquiries().filter(
    (i) => !i.adminDeletedAt && ownsInquiry(i, userId, email) && (i.unreadForCustomer || 0) > 0,
  ).length;
}
