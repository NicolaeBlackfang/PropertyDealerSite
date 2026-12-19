"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  adminConfigured,
  assertAdminOrigin,
  finishAdminLogin,
  requireAdminCsrf,
  requireAdminWithCsrf,
  sessionCookieOptions,
  verifyPassword,
} from "@backend/server/auth";
import { ADMIN_EMAIL, ADMIN_PATH } from "@backend/server/config";
import { audit } from "@backend/server/audit";
import { rateLimit } from "@backend/server/rateLimit";
import { appendInquiryMessage, markInquiryRead } from "@backend/server/messages";
import { loadInquiries, loadProperties, loadSettings, nextPropertyId, normalizePropertyImages, normalizePropertyMedia, parseListingBody, saveInquiries, saveProperties, saveSettings, uniqueSlug } from "@backend/server/data";
import { safeText } from "@shared/text";
import { toGoogleMapsEmbedUrl } from "@shared/maps";
import { detectImageType, detectVideoType } from "@backend/server/uploads";
import { clearNotifications, deleteNotification, notifyAdminReply } from "@backend/server/notifications";
import { notifySavedSearchesForProperty } from "@backend/server/savedSearches";
import { updateDeleteRequestStatus } from "@backend/server/privacy";
import { UPLOADS_DIR } from "@backend/server/config";
import { clientRateKey } from "@backend/server/request";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const MAX_IMAGES_PER_LISTING = 30;
const MAX_VIDEOS_PER_LISTING = 6;
const MAX_FLOOR_PLANS_PER_LISTING = 10;

function uploadFileName(image: any): string | null {
  const file = typeof image?.file === "string" ? image.file.trim() : "";
  const url = typeof image?.url === "string" ? image.url.trim() : "";
  const fromUrl = url.match(/^\/uploads\/([A-Za-z0-9._-]+)$/)?.[1] || "";
  const name = file || fromUrl;
  if (!name || name.includes("/") || name.includes("\\") || name.includes("..")) return null;
  return name;
}

function removeUploadFile(name: string) {
  try {
    const dir = UPLOADS_DIR;
    const target = path.join(dir, name);
    if (!target.startsWith(dir + path.sep)) return;
    fs.unlinkSync(target);
  } catch {}
}

export async function loginAction(formData: FormData) {
  await assertAdminOrigin();
  const email = safeText(formData.get("email"), 200).toLowerCase();
  const password = String(formData.get("password") || "");
  const rateKey = clientRateKey({ headers: await headers() });
  const rl = rateLimit(`admin-login:${rateKey}:${email || "unknown"}`, { windowMs: 10 * 60 * 1000, max: 10 });
  const keyRl = rateLimit(`admin-login-key:${rateKey}`, { windowMs: 10 * 60 * 1000, max: 30 });
  if (!rl.ok || !keyRl.ok) redirect(`${ADMIN_PATH}/login?error=${encodeURIComponent("Too many attempts. Try again later.")}`);
  if (!adminConfigured() || email !== ADMIN_EMAIL || !verifyPassword(password)) {
    audit("admin.login.failure", { email });
    redirect(`${ADMIN_PATH}/login?error=${encodeURIComponent("Invalid email or password.")}`);
  }
  audit("admin.password.verified", { email });
  await finishAdminLogin(email);
  audit("admin.login.success", { email });
  redirect(`${ADMIN_PATH}/dashboard`);
}

export async function logoutAction(formData: FormData) {
  await requireAdminCsrf(formData);
  (await cookies()).set("adm", "", { ...sessionCookieOptions(), maxAge: 0 });
  redirect(`${ADMIN_PATH}/login`);
}

export async function saveListingAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const idRaw = safeText(formData.get("id"), 40);
  const properties = loadProperties();
  const existing = idRaw ? properties.find((p) => String(p.id) === idRaw) || null : null;
  const body = Object.fromEntries(formData.entries()) as any;
  const detailLabels = formData.getAll("detail_label");
  const detailValues = formData.getAll("detail_value");
  body.details = detailLabels.map((label, index) => ({ label, value: detailValues[index] ?? "" }));
  const { errors, data } = parseListingBody(body, existing);
  if (Object.keys(errors).length) {
    redirect(`${ADMIN_PATH}/listings?error=${encodeURIComponent(Object.values(errors)[0] || "Invalid listing")}`);
  }

  // handle uploads
  const tokens = (name: string) =>
    new Set(formData.getAll(name).map((value) => safeText(value, 1000)).filter(Boolean));
  const matches = (item: { id?: string; url: string }, set: Set<string>) => set.has(item.id || "") || set.has(item.url);

  const existingImages = normalizePropertyImages(existing?.images, data.title);
  const existingVideos = normalizePropertyMedia(existing?.videos, data.title);
  const existingPlans = normalizePropertyImages(existing?.floorPlans, `${data.title} floor plan`);

  const removeImageTokens = tokens("removeImage");
  const removeVideoTokens = tokens("removeVideo");
  const removePlanTokens = tokens("removeFloorPlan");

  const keptImages = existingImages.filter((image) => !matches(image, removeImageTokens));
  const removedImages = existingImages.filter((image) => matches(image, removeImageTokens));
  const keptVideos = existingVideos.filter((video) => !matches(video, removeVideoTokens));
  const removedVideos = existingVideos.filter((video) => matches(video, removeVideoTokens));
  const keptPlans = existingPlans.filter((plan) => !matches(plan, removePlanTokens));
  const removedPlans = existingPlans.filter((plan) => matches(plan, removePlanTokens));

  const saveBuffer = (buffer: Buffer, extension: string) => {
    const name = `${Date.now()}-${crypto.randomBytes(5).toString("hex")}.${extension}`;
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOADS_DIR, name), buffer);
    return name;
  };

  const imageSlots = Math.max(0, MAX_IMAGES_PER_LISTING - keptImages.length);
  const newImages = formData
    .getAll("newImages")
    .filter((value): value is File => value instanceof File && value.size > 0)
    .slice(0, Math.min(20, imageSlots));
  const uploadedImages: any[] = [];
  for (const file of newImages) {
    if (file.size > 8 * 1024 * 1024) continue;
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageType(buffer);
    if (!detected) continue;
    const name = saveBuffer(buffer, detected);
    const url = `/uploads/${name}`;
    uploadedImages.push({ url, thumbUrl: url, alt: data.title, file: name });
  }

  const videoSlots = Math.max(0, MAX_VIDEOS_PER_LISTING - (keptVideos.length + (data.videoUrl ? 1 : 0)));
  const newVideos = formData
    .getAll("newVideos")
    .filter((value): value is File => value instanceof File && value.size > 0)
    .slice(0, videoSlots);
  const uploadedVideos: any[] = [];
  for (const file of newVideos) {
    if (file.size > 50 * 1024 * 1024) continue;
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectVideoType(buffer);
    if (!detected) continue;
    const name = saveBuffer(buffer, detected);
    uploadedVideos.push({ url: `/uploads/${name}`, file: name, label: file.name.slice(0, 120) });
  }

  const planSlots = Math.max(0, MAX_FLOOR_PLANS_PER_LISTING - keptPlans.length);
  const newPlans = formData
    .getAll("newFloorPlans")
    .filter((value): value is File => value instanceof File && value.size > 0)
    .slice(0, Math.min(10, planSlots));
  const uploadedPlans: any[] = [];
  for (const file of newPlans) {
    if (file.size > 8 * 1024 * 1024) continue;
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageType(buffer);
    if (!detected) continue;
    const name = saveBuffer(buffer, detected);
    const url = `/uploads/${name}`;
    uploadedPlans.push({ url, thumbUrl: url, alt: `${data.title} floor plan`, file: name });
  }

  let savedId: number | string | null = null;
  const images = normalizePropertyImages([...keptImages, ...uploadedImages], data.title);
  const videos = normalizePropertyMedia([...keptVideos, ...uploadedVideos], data.title);
  const floorPlans = normalizePropertyImages([...keptPlans, ...uploadedPlans], `${data.title} floor plan`);

  let savedProperty: any = null;
  if (existing) {
    const idx = properties.findIndex((p) => p.id === existing.id);
    const merged = { ...existing, ...data, images, videos, floorPlans, updatedAt: new Date().toISOString() };
    merged.slug = uniqueSlug(merged.title, properties, merged.id);
    properties[idx] = merged as any;
    saveProperties(properties);
    savedId = merged.id;
    savedProperty = merged;
    audit("admin.listing.update", { id: merged.id, slug: merged.slug, media: { images: images.length, videos: videos.length, floorPlans: floorPlans.length } });
  } else {
    const prop: any = {
      id: nextPropertyId(properties),
      slug: uniqueSlug(data.title, properties),
      ...data,
      images,
      videos,
      floorPlans,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    properties.push(prop);
    saveProperties(properties);
    savedId = prop.id;
    savedProperty = prop;
    audit("admin.listing.create", { id: prop.id, slug: prop.slug });
  }

  if (savedProperty && (savedProperty.status || "available") !== "hidden") {
    try {
      await notifySavedSearchesForProperty(savedProperty, loadSettings());
    } catch {
      // notifications are best-effort; listing save should still succeed
    }
  }

  const removedMedia = [...removedImages, ...removedVideos, ...removedPlans];
  if (removedMedia.length) {
    const stillUsed = new Set<string>();
    for (const property of properties) {
      const allMedia = [
        ...normalizePropertyImages(property.images, property.title),
        ...normalizePropertyMedia(property.videos, property.title),
        ...normalizePropertyImages(property.floorPlans, property.title),
      ];
      for (const item of allMedia) {
        const name = uploadFileName(item);
        if (name) stillUsed.add(name);
      }
    }
    for (const item of removedMedia) {
      const name = uploadFileName(item);
      if (name && !stillUsed.has(name)) removeUploadFile(name);
    }
    audit("admin.listing.media.remove", {
      id: savedId,
      images: removedImages.length,
      videos: removedVideos.length,
      floorPlans: removedPlans.length,
    });
  }
  redirect(`${ADMIN_PATH}/listings?saved=1`);
}

export async function deleteListingAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const id = Number(formData.get("id"));
  const properties = loadProperties();
  const idx = properties.findIndex((p) => p.id === id);
  if (idx >= 0) {
    const [removed] = properties.splice(idx, 1);
    // delete local uploaded media files that are no longer referenced
    const mediaFiles = [
      ...normalizePropertyImages(removed.images, removed.title),
      ...normalizePropertyMedia(removed.videos, removed.title),
      ...normalizePropertyImages(removed.floorPlans, removed.title),
    ];
    for (const item of mediaFiles) {
      const name = uploadFileName(item);
      if (name) removeUploadFile(name);
    }
    saveProperties(properties);
    audit("admin.listing.delete", { id: removed.id, slug: removed.slug });
  }
  redirect(`${ADMIN_PATH}/listings?deleted=1`);
}

export async function updateInquiryStatusAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const id = safeText(formData.get("id"), 80);
  const status = safeText(formData.get("status"), 20);
  const allowed = ["new", "contacted", "closed"];
  if (!id || !allowed.includes(status)) redirect(`${ADMIN_PATH}/inquiries`);
  const list = loadInquiries().map((i: any) => ({ status: "new", ...i }));
  const idx = list.findIndex((i: any) => i.id === id);
  if (idx >= 0 && !list[idx].adminDeletedAt) {
    list[idx] = { ...list[idx], status, updatedAt: new Date().toISOString() };
    saveInquiries(list as any);
    audit("admin.inquiry.status", { id, status });
  }
  redirect(`${ADMIN_PATH}/inquiries?open=${encodeURIComponent(id)}&updated=${encodeURIComponent(status)}`);
}

export async function deleteInquiryAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const id = safeText(formData.get("id"), 80);
  if (!id) redirect(`${ADMIN_PATH}/inquiries?error=${encodeURIComponent("Inquiry not found.")}`);

  const list = loadInquiries();
  const idx = list.findIndex((i) => i.id === id);
  const target = idx >= 0 ? list[idx] : null;
  if (!target || target.adminDeletedAt) {
    redirect(`${ADMIN_PATH}/inquiries?error=${encodeURIComponent("Inquiry not found.")}`);
  }
  if (target.status !== "closed") {
    redirect(
      `${ADMIN_PATH}/inquiries?open=${encodeURIComponent(id)}&error=${encodeURIComponent(
        "Only closed inquiries can be deleted. Mark this inquiry closed first.",
      )}`,
    );
  }

  const now = new Date().toISOString();
  list[idx] = {
    ...target,
    status: "closed",
    adminDeletedAt: now,
    unreadForAdmin: 0,
    unreadForCustomer: 0,
    updatedAt: now,
  };
  saveInquiries(list);
  audit("admin.inquiry.delete", { id, name: target.name, customerRetentionDays: 7 });
  redirect(`${ADMIN_PATH}/inquiries?deleted=1`);
}

export async function replyToInquiryAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const id = safeText(formData.get("id"), 80);
  const body = String(formData.get("body") || "");
  if (!id) redirect(`${ADMIN_PATH}/inquiries?error=${encodeURIComponent("Inquiry not found.")}`);
  if (!safeText(body, 4000)) {
    redirect(`${ADMIN_PATH}/inquiries?open=${encodeURIComponent(id)}&error=${encodeURIComponent("Write a reply before sending.")}`);
  }
  const settings = loadSettings();
  const result = await appendInquiryMessage(id, { role: "admin", authorName: `${settings.siteName} Team` }, body);
  if (!result.ok) {
    const code = "code" in result ? result.code : undefined;
    const message = code === "archived" ? "This inquiry has been deleted and is no longer available." : "Could not send that reply.";
    redirect(`${ADMIN_PATH}/inquiries?error=${encodeURIComponent(message)}`);
  }
  audit("admin.inquiry.reply", { id });
  if ("inquiry" in result && result.inquiry) {
    const sent = await notifyAdminReply(result.inquiry, settings, body);
    audit("notification.queued", { inquiry: id, count: sent.length, channels: sent.map((n) => n.channel) });
  }
  redirect(`${ADMIN_PATH}/inquiries?open=${encodeURIComponent(id)}&replied=1`);
}

export async function markInquiryReadAction(payload: { id?: string; csrf?: string }) {
  try {
    await requireAdminWithCsrf((payload as any)?.csrf);
  } catch {
    return { ok: false };
  }
  return markInquiryRead(safeText((payload as any)?.id, 80), "admin");
}

export async function deleteNotificationAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const id = safeText(formData.get("id"), 80);
  if (!id) redirect(`${ADMIN_PATH}/notifications?error=${encodeURIComponent("Notification not found.")}`);
  const removed = await deleteNotification(id);
  audit("admin.notification.delete", { id, removed });
  redirect(`${ADMIN_PATH}/notifications?${removed ? "deleted=1" : `error=${encodeURIComponent("Notification not found.")}`}`);
}

export async function clearNotificationsAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const count = await clearNotifications();
  audit("admin.notification.clear", { count });
  redirect(`${ADMIN_PATH}/notifications?cleared=${count}`);
}

export async function saveSettingsAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const current = loadSettings();
  const body = Object.fromEntries(formData.entries());
  const services: { title: string; description: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const title = safeText((body as any)[`service_title_${i}`], 80);
    const description = safeText((body as any)[`service_desc_${i}`], 400);
    if (title && description) services.push({ title, description });
  }
  const next = {
    ...current,
    siteName: safeText((body as any).siteName, 80) || current.siteName,
    siteUrl: safeText((body as any).siteUrl, 300) || current.siteUrl,
    tagline: safeText((body as any).tagline, 160),
    heroTitle: safeText((body as any).heroTitle, 120),
    phone: safeText((body as any).phone, 60),
    whatsappNumber: safeText((body as any).whatsappNumber, 60),
    email: safeText((body as any).email, 200),
    address: safeText((body as any).address, 500),
    logoUrl: current.logoUrl,
    googleMapsEmbedUrl: toGoogleMapsEmbedUrl(safeText((body as any).googleMapsEmbedUrl, 2000)),
    aboutText: safeText((body as any).aboutText, 20000),
    privacyText: safeText((body as any).privacyText, 30000) || current.privacyText,
    termsText: safeText((body as any).termsText, 30000) || current.termsText,
    services: services.length ? services : current.services,
  };
  saveSettings(next);
  audit("admin.settings.update", {});
  redirect(`${ADMIN_PATH}/settings?saved=1`);
}

export async function updateDeleteRequestAction(formData: FormData) {
  await requireAdminCsrf(formData);
  const id = safeText(formData.get("id"), 80);
  const status = String(formData.get("status") || "") === "rejected" ? "rejected" : "completed";
  const updated = await updateDeleteRequestStatus(id, status);
  audit("admin.delete_request.update", { id, status, updated });
  redirect(`${ADMIN_PATH}/privacy?updated=${updated ? "1" : "0"}`);
}
