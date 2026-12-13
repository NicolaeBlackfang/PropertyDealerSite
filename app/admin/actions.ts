"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminConfigured, makeSession, readSession, sessionCookieOptions, verifyPassword } from "@/lib/server/auth";
import { ADMIN_EMAIL, ADMIN_PATH } from "@/lib/server/config";
import { audit } from "@/lib/server/audit";
import { rateLimit } from "@/lib/server/rateLimit";
import { appendInquiryMessage, markInquiryRead } from "@/lib/server/messages";
import { loadInquiries, loadProperties, loadSettings, nextPropertyId, normalizePropertyImages, parseListingBody, saveInquiries, saveProperties, saveSettings, uniqueSlug } from "@/lib/server/data";
import { safeText } from "@/lib/shared/text";
import { detectImageType } from "@/lib/server/uploads";
import path from "path";
import fs from "fs";
import crypto from "crypto";

function requireCsrf(formData: FormData) {
  // Simplified: session cookie is httpOnly+sameSite+lax and actions are same-origin POSTs.
  // For a production hardening pass, add a signed CSRF token field.
  return true;
}

const MAX_IMAGES_PER_LISTING = 30;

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
    const dir = path.join(process.cwd(), "public", "uploads");
    const target = path.join(dir, name);
    if (!target.startsWith(dir + path.sep)) return;
    fs.unlinkSync(target);
  } catch {}
}

export async function loginAction(formData: FormData) {
  requireCsrf(formData);
  const email = safeText(formData.get("email"), 200).toLowerCase();
  const password = String(formData.get("password") || "");
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = rateLimit(`admin-login:${ip}:${email || "unknown"}`, { windowMs: 10 * 60 * 1000, max: 10 });
  const ipRl = rateLimit(`admin-login-ip:${ip}`, { windowMs: 10 * 60 * 1000, max: 30 });
  if (!rl.ok || !ipRl.ok) redirect(`${ADMIN_PATH}/login?error=${encodeURIComponent("Too many attempts. Try again later.")}`);
  if (!adminConfigured() || email !== ADMIN_EMAIL || !verifyPassword(password)) {
    audit("admin.login.failure", { email });
    redirect(`${ADMIN_PATH}/login?error=${encodeURIComponent("Invalid email or password.")}`);
  }
  audit("admin.login.success", { email });
  cookies().set("adm", makeSession(email), sessionCookieOptions());
  redirect(`${ADMIN_PATH}/dashboard`);
}

export async function logoutAction() {
  cookies().set("adm", "", { ...sessionCookieOptions(), maxAge: 0 });
  redirect(`${ADMIN_PATH}/login`);
}

export async function saveListingAction(formData: FormData) {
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
  const existingImages = normalizePropertyImages(existing?.images, data.title);
  const removeTokens = new Set(
    formData
      .getAll("removeImage")
      .map((value) => safeText(value, 1000))
      .filter(Boolean),
  );
  const removedImages = existingImages.filter(
    (image) => removeTokens.has(image.id || "") || removeTokens.has(image.url),
  );
  const keptImages = existingImages.filter(
    (image) => !removeTokens.has(image.id || "") && !removeTokens.has(image.url),
  );
  const slots = Math.max(0, MAX_IMAGES_PER_LISTING - keptImages.length);
  const files = formData
    .getAll("newImages")
    .filter((v): v is File => v instanceof File && v.size > 0)
    .slice(0, Math.min(20, slots));
  const uploaded: any[] = [];
  for (const file of files) {
    if (!/^image\/(jpeg|png|webp|gif|avif)$/i.test(file.type)) continue;
    if (file.size > 8 * 1024 * 1024) continue;
    const buf = Buffer.from(await file.arrayBuffer());
    const detected = detectImageType(buf);
    if (!detected) continue;
    const name = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${detected === "jpg" ? "jpg" : detected}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), buf);
    uploaded.push({ url: `/uploads/${name}`, thumbUrl: `/uploads/${name}`, alt: data.title, file: name });
  }

  let savedId: number | string | null = null;
  if (existing) {
    const idx = properties.findIndex((p) => p.id === existing.id);
    const images = normalizePropertyImages([...keptImages, ...uploaded], data.title);
    const merged = { ...existing, ...data, images, updatedAt: new Date().toISOString() };
    merged.slug = uniqueSlug(merged.title, properties, merged.id);
    properties[idx] = merged as any;
    saveProperties(properties);
    savedId = merged.id;
    audit("admin.listing.update", { id: merged.id, slug: merged.slug });
  } else {
    const prop: any = {
      id: nextPropertyId(properties),
      slug: uniqueSlug(data.title, properties),
      ...data,
      images: normalizePropertyImages(uploaded, data.title),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    properties.push(prop);
    saveProperties(properties);
    savedId = prop.id;
    audit("admin.listing.create", { id: prop.id, slug: prop.slug });
  }

  if (removedImages.length) {
    const stillUsed = new Set<string>();
    for (const property of properties) {
      for (const image of normalizePropertyImages(property.images, property.title)) {
        const name = uploadFileName(image);
        if (name) stillUsed.add(name);
      }
    }
    for (const image of removedImages) {
      const name = uploadFileName(image);
      if (name && !stillUsed.has(name)) removeUploadFile(name);
    }
    audit("admin.listing.images.remove", { id: savedId, count: removedImages.length });
  }
  redirect(`${ADMIN_PATH}/listings?saved=1`);
}

export async function deleteListingAction(formData: FormData) {
  const id = Number(formData.get("id"));
  const properties = loadProperties();
  const idx = properties.findIndex((p) => p.id === id);
  if (idx >= 0) {
    const [removed] = properties.splice(idx, 1);
    // delete local uploaded image files
    for (const img of (removed.images as any[] || [])) {
      if (img?.file) {
        try { fs.unlinkSync(path.join(process.cwd(), "public", "uploads", img.file)); } catch {}
      }
    }
    saveProperties(properties);
    audit("admin.listing.delete", { id: removed.id, slug: removed.slug });
  }
  redirect(`${ADMIN_PATH}/listings?deleted=1`);
}

export async function updateInquiryStatusAction(formData: FormData) {
  if (!readSession()) redirect(`${ADMIN_PATH}/login`);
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
  if (!readSession()) redirect(`${ADMIN_PATH}/login`);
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
  if (!readSession()) redirect(`${ADMIN_PATH}/login`);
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
  redirect(`${ADMIN_PATH}/inquiries?open=${encodeURIComponent(id)}&replied=1`);
}

export async function markInquiryReadAction(id: string) {
  if (!readSession()) return { ok: false };
  return markInquiryRead(safeText(id, 80), "admin");
}

export async function saveSettingsAction(formData: FormData) {
  const current = loadSettings();
  const body = Object.fromEntries(formData.entries());
  const services: { title: string; description: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const title = safeText((body as any)[`service_title_${i}`], 80);
    const description = safeText((body as any)[`service_desc_${i}`], 400);
    if (title || description) services.push({ title, description });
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
    logoUrl: safeText((body as any).logoUrl, 1000),
    googleMapsEmbedUrl: safeText((body as any).googleMapsEmbedUrl, 2000),
    aboutText: safeText((body as any).aboutText, 20000),
    services: services.length ? services : current.services,
  };
  saveSettings(next);
  audit("admin.settings.update", {});
  redirect(`${ADMIN_PATH}/settings?saved=1`);
}
