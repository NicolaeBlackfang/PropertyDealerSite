import { FILES, readJson, writeJson, updateJson } from "./store";
import { hasConsent, isValidHttpUrl, safeText, slugify } from "../../shared/text";
import { toGoogleMapsEmbedUrl } from "../../shared/maps";
import { stableImageId, uid } from "./ids";
import type { Inquiry, InquiryMessage, Property, PropertyDetail, PropertyImage, PropertyMedia, Settings } from "../../shared/types";
import { PORT } from "./config";
import { loadViews } from "./views";
import fs from "fs";

/** Closed-and-deleted inquiries stay visible to the customer for this long. */
export const INQUIRY_RETENTION_DAYS = 7;
export const INQUIRY_RETENTION_MS = INQUIRY_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function loadSettings(): Settings {
  const file = readJson<Partial<Settings>>(FILES.settings, {});
  const env = process.env;
  const pick = (fileVal: unknown, envVal: unknown, fallback = "", max = 2000) => {
    const f = safeText(fileVal, max);
    if (f) return f;
    const e = safeText(envVal, max);
    if (e) return e;
    return fallback;
  };
  return {
    siteName: pick(file.siteName, env.SITE_NAME, "Property Dealer", 80),
    siteUrl: pick(file.siteUrl, env.SITE_URL, `http://localhost:${PORT}`, 300),
    tagline: safeText(file.tagline, 160) || "Find your next property.",
    heroTitle: safeText(file.heroTitle, 120) || "Find a place you'll be proud to call home",
    phone: pick(file.phone, env.PHONE_NUMBER, "", 60),
    whatsappNumber: pick(file.whatsappNumber, env.WHATSAPP_NUMBER, "", 60),
    email: pick(file.email, env.CONTACT_EMAIL, "", 200),
    address: safeText(file.address, 500) || "",
    logoUrl: safeText(file.logoUrl, 1000) || "",
    googleMapsEmbedUrl: toGoogleMapsEmbedUrl(pick(file.googleMapsEmbedUrl, env.GOOGLE_MAPS_EMBED_URL, "", 2000)),
    aboutText: safeText(file.aboutText, 20000) || "",
    privacyText: safeText(file.privacyText, 30000) || "",
    termsText: safeText(file.termsText, 30000) || "",
    services: Array.isArray(file.services) ? file.services.map((s: any) => ({ title: safeText(s?.title, 80), description: safeText(s?.description, 400) })).filter((s) => s.title || s.description) : [],
  };
}

export function saveSettings(next: Settings) {
  writeJson(FILES.settings, next);
}

function normalizeStoredImage(img: any, fallbackAlt: string, index = 0): PropertyImage | null {
  if (!img) return null;
  if (typeof img === "string") {
    const url = img.trim();
    if (!url) return null;
    return { id: stableImageId(url + "::" + index), url, thumbUrl: url, alt: fallbackAlt || "" };
  }
  const url = safeText(img.url || img.src, 1000);
  if (!url) return null;
  const file = safeText(img.file, 300) || undefined;
  const existingId = safeText(img.id, 120);
  const id = existingId || stableImageId((file || url) + "::" + index);
  return {
    id,
    url,
    thumbUrl: safeText(img.thumbUrl || img.thumb || url, 1000),
    alt: safeText(img.alt, 160) || fallbackAlt || "",
    ...(file ? { file } : {}),
  };
}

export function normalizePropertyImages(images: any, fallbackAlt: string): PropertyImage[] {
  const list = Array.isArray(images) ? images : images ? [images] : [];
  const used = new Set<string>();
  return list
    .map((img, index) => normalizeStoredImage(img, fallbackAlt, index))
    .filter(Boolean)
    .map((img: any, index: number) => {
      let id = img.id as string;
      if (used.has(id)) id = stableImageId(id + "::" + index);
      used.add(id);
      return { ...img, id };
    }) as PropertyImage[];
}

function safeMediaUrl(value: unknown): string {
  const url = safeText(value, 1000);
  if (!url) return "";
  if (url.startsWith("/uploads/") && !url.includes("..")) return url;
  return isValidHttpUrl(url) ? url : "";
}

export function normalizePropertyMedia(input: any, fallbackLabel = ""): PropertyMedia[] {
  const list = Array.isArray(input) ? input : input ? [input] : [];
  const used = new Set<string>();
  return list
    .map((item, index) => {
      if (!item) return null;
      const raw = typeof item === "string" ? { url: item } : item;
      const url = safeMediaUrl(raw.url || raw.src);
      if (!url) return null;
      const fromUrl = url.match(/^\/uploads\/([A-Za-z0-9._-]+)$/)?.[1] || "";
      const file = safeText(raw.file, 300) || fromUrl || undefined;
      let id = safeText(raw.id, 120) || stableImageId((file || url) + "::" + index);
      if (used.has(id)) id = stableImageId(id + "::" + index);
      used.add(id);
      return {
        id,
        url,
        ...(file ? { file } : {}),
        ...(safeText(raw.label, 120) || fallbackLabel ? { label: safeText(raw.label, 120) || fallbackLabel } : {}),
      } as PropertyMedia;
    })
    .filter(Boolean) as PropertyMedia[];
}

export function loadProperties(): Property[] {
  const props = readJson<Property[]>(FILES.properties, []);
  return (Array.isArray(props) ? props : []).map((p) => ({
    ...p,
    images: normalizePropertyImages(p.images, p.title),
    videos: normalizePropertyMedia(p.videos, p.title),
    floorPlans: normalizePropertyImages(p.floorPlans, `${p.title} floor plan`),
    videoUrl: safeMediaUrl(p.videoUrl) || undefined,
    mapEmbedUrl: toGoogleMapsEmbedUrl(p.mapEmbedUrl) || undefined,
  }));
}

export function saveProperties(list: Property[]) {
  writeJson(FILES.properties, list);
}

export function propertyForView(p: Property): Property {
  const views = loadViews();
  return {
    ...p,
    images: normalizePropertyImages(p.images, p.title),
    videos: normalizePropertyMedia(p.videos, p.title),
    floorPlans: normalizePropertyImages(p.floorPlans, `${p.title} floor plan`),
    videoUrl: safeMediaUrl(p.videoUrl) || undefined,
    mapEmbedUrl: toGoogleMapsEmbedUrl(p.mapEmbedUrl) || undefined,
    viewCount: views[p.slug] || p.viewCount || 0,
  };
}

export function filterProperties(list: Property[], q: Record<string, string | undefined>) {
  const location = (q.location || "").trim().toLowerCase();
  const min = Number(q.min) || 0;
  const max = Number(q.max) || Infinity;
  const hasMap = q.hasMap === "1" || q.hasMap === "true";
  return list.filter((p) =>
    (!q.purpose || p.purpose === q.purpose) &&
    (!q.type || p.type === q.type) &&
    (!location || (p.location || "").toLowerCase().includes(location)) &&
    (!hasMap || Boolean(safeMediaUrl(p.mapEmbedUrl))) &&
    Number(p.price || 0) >= min &&
    Number(p.price || 0) <= max
  );
}

export type PropertySort = "newest" | "price-low" | "price-high" | "area-high" | "";

export function sortProperties(list: Property[], sort: PropertySort | string | undefined): Property[] {
  const copy = [...list];
  switch (sort) {
    case "price-low":
      return copy.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    case "price-high":
      return copy.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    case "area-high":
      return copy.sort((a, b) => Number(b.areaSqft || 0) - Number(a.areaSqft || 0));
    case "newest":
      return copy.sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || "")) || Number(b.id) - Number(a.id),
      );
    default:
      return copy;
  }
}

export function normalizeInquiry(raw: Inquiry): Inquiry {
  const base = { status: "new", ...raw } as Inquiry;
  const messages: InquiryMessage[] =
    Array.isArray(base.messages) && base.messages.length
      ? base.messages
      : base.message
        ? [
            {
              id: `${base.id || uid("msg")}_m1`,
              authorRole: "customer",
              authorName: base.name || "Customer",
              body: base.message,
              createdAt: base.createdAt || new Date().toISOString(),
            },
          ]
        : [];
  return {
    ...base,
    messages,
    unreadForAdmin: typeof base.unreadForAdmin === "number" ? base.unreadForAdmin : base.status === "new" ? 1 : 0,
    unreadForCustomer: typeof base.unreadForCustomer === "number" ? base.unreadForCustomer : 0,
    lastMessageAt: base.lastMessageAt || messages[messages.length - 1]?.createdAt || base.createdAt,
    adminDeletedAt: safeText((base as any).adminDeletedAt, 40) || null,
  };
}

/** When the customer's copy of an admin-deleted inquiry should disappear. */
export function inquiryDeleteAfter(inquiry: Inquiry): string | null {
  if (!inquiry.adminDeletedAt) return null;
  const time = new Date(inquiry.adminDeletedAt).getTime();
  if (Number.isNaN(time)) return null;
  return new Date(time + INQUIRY_RETENTION_MS).toISOString();
}

/** Drop inquiries whose customer retention window has passed. */
export function purgeExpiredInquiries(list: Inquiry[], now = Date.now()): Inquiry[] {
  return list.filter((inquiry) => {
    const deleteAfter = inquiryDeleteAfter(inquiry);
    return !deleteAfter || new Date(deleteAfter).getTime() > now;
  });
}

function readInquiriesFromDisk(): Inquiry[] {
  const list = readJson<Inquiry[]>(FILES.inquiries, []);
  return Array.isArray(list) ? list.map(normalizeInquiry) : [];
}

export function loadInquiries(): Inquiry[] {
  const normalized = readInquiriesFromDisk();
  const active = purgeExpiredInquiries(normalized);
  if (active.length !== normalized.length) writeJson(FILES.inquiries, active);
  return active;
}

/** Everything the admin console should show (admin-deleted inquiries are hidden). */
export function loadAdminInquiries(): Inquiry[] {
  return loadInquiries().filter((i) => !i.adminDeletedAt);
}

export function loadUserInquiries(userId: string, email?: string) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  return loadInquiries()
    .filter((i) => (userId && i.meta?.userId === userId) || (normalizedEmail && String(i.email || "").toLowerCase() === normalizedEmail))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function saveInquiries(list: Inquiry[]) {
  writeJson(FILES.inquiries, list);
}

export async function createInquiry(body: any, meta: { userAgent?: string; userId?: string; accountEmail?: string } = {}) {
  const name = safeText(body.name, 120);
  const phone = String(body.phone || "").replace(/[\s-]/g, "");
  const email = safeText(body.email, 200) || safeText(meta.accountEmail, 200);
  const message = safeText(body.message, 4000);
  const propertySlug = safeText(body.propertySlug, 120);
  const company = safeText(body.company, 120); // honeypot
  const formStartedAt = Number(body.formStartedAt || 0);

  const errors: Record<string, string> = {};
  if (company) return { spam: true as const };
  if (formStartedAt && Number.isFinite(formStartedAt)) {
    const elapsed = Date.now() - formStartedAt;
    if (elapsed >= 0 && elapsed < 1500) errors.form = "Please take a moment and try again.";
  }
  if (name.length < 2) errors.name = "Please enter your name.";
  if (!/^(\+?880|0)?1[3-9]\d{8}$/.test(phone)) errors.phone = "Enter a valid Bangladeshi mobile number.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
  if (message.length < 10) errors.message = "Message should be at least 10 characters.";
  if (message.length > 4000) errors.message = "Message is too long.";
  if (propertySlug.length > 120) errors.propertySlug = "Invalid property reference.";
  const consentAt = hasConsent(body.consent) ? new Date().toISOString() : "";
  if (!consentAt) errors.consent = "Please accept the privacy policy before sending an inquiry.";
  const linkCount = (message.match(/https?:\/\/|www\./gi) || []).length;
  if (linkCount > 2) errors.message = "Please remove extra links from your message.";
  if (Object.keys(errors).length) return { errors };

  const inquiry: Inquiry = {
    id: uid("inq"),
    name,
    phone,
    email,
    message,
    propertySlug: propertySlug || null,
    status: "new",
    createdAt: new Date().toISOString(),
    messages: [],
    unreadForAdmin: 1,
    unreadForCustomer: 0,
    adminDeletedAt: null,
    consentAt,
    meta: { userAgent: safeText(meta.userAgent || "", 300) || null, userId: safeText(meta.userId || "", 80) || null },
  };
  const firstMessage: InquiryMessage = {
    id: uid("msg"),
    authorRole: "customer",
    authorName: name,
    body: message,
    createdAt: inquiry.createdAt,
  };
  inquiry.messages = [firstMessage];
  inquiry.lastMessageAt = firstMessage.createdAt;
  await updateJson<Inquiry[]>(FILES.inquiries, [], (current) => {
    const next = Array.isArray(current) ? [...current] : [];
    next.push(inquiry);
    return next;
  });
  return { inquiry };
}

export function normalizePropertyDetails(input: any): PropertyDetail[] {
  const list = Array.isArray(input) ? input : [];
  return list
    .map((row: any) => ({ label: safeText(row?.label, 60), value: safeText(row?.value, 200) }))
    .filter((row) => row.label && row.value)
    .slice(0, 30);
}

export function parseListingBody(body: any, existing?: Property | null) {
  const title = safeText(body.title, 120);
  const type = safeText(body.type, 40) || "apartment";
  const purpose = safeText(body.purpose, 20) || "sale";
  const price = body.price === "" || body.price === undefined || body.price === null ? null : Number(body.price);
  const location = safeText(body.location, 120);
  const areaSqft = body.areaSqft === "" || body.areaSqft === undefined || body.areaSqft === null ? null : Number(body.areaSqft);
  const bedrooms = body.bedrooms === "" || body.bedrooms === undefined || body.bedrooms === null ? null : Number(body.bedrooms);
  const bathrooms = body.bathrooms === "" || body.bathrooms === undefined || body.bathrooms === null ? null : Number(body.bathrooms);
  const description = safeText(body.description, 10000);
  const details = normalizePropertyDetails(body.details);
  const areaUnit = safeText(body.areaUnit, 20) || existing?.areaUnit || "sqft";
  const mapEmbedUrlRaw = safeText(body.mapEmbedUrl, 1000);
  const mapEmbedUrl = toGoogleMapsEmbedUrl(mapEmbedUrlRaw);
  const videoUrl = safeText(body.videoUrl, 1000);
  const status = safeText(body.status, 30) || "available";
  const featured = body.featured === "1" || body.featured === "on" || body.featured === true;
  const currency = safeText(body.currency, 10) || existing?.currency || "BDT";

  const errors: Record<string, string> = {};
  const allowedTypes = ["apartment", "house", "plot", "commercial"];
  const allowedPurpose = ["sale", "rent"];
  const allowedStatus = ["available", "sold", "rented", "hidden"];
  const allowedAreaUnits = ["sqft", "katha", "shotang"];
  if (title.length < 3) errors.title = "Title is required.";
  if (!allowedTypes.includes(type)) errors.type = "Select a valid type.";
  if (!allowedPurpose.includes(purpose)) errors.purpose = "Select a valid purpose.";
  if (price === null || !Number.isFinite(price) || price < 0) errors.price = "Enter a valid price.";
  if (location.length < 2) errors.location = "Location is required.";
  if (!allowedStatus.includes(status)) errors.status = "Select a valid status.";
  if (!allowedAreaUnits.includes(areaUnit)) errors.areaUnit = "Select a valid area unit.";
  if (mapEmbedUrlRaw && !mapEmbedUrl) errors.mapEmbedUrl = "Enter a valid Google Maps link or embed URL.";
  if (videoUrl && !safeMediaUrl(videoUrl)) errors.videoUrl = "Enter a valid video URL.";

  return {
    errors,
    data: { title, type, purpose, price: (price ?? 0) as number, currency, location, areaSqft, areaUnit, bedrooms, bathrooms, description, details, mapEmbedUrl, videoUrl, status, featured },
  };
}

export function uniqueSlug(base: string, properties: Property[], ignoreId?: number) {
  let s = slugify(base);
  let n = 2;
  const taken = new Set(properties.filter((p) => p.id !== ignoreId).map((p) => p.slug));
  const root = s;
  while (taken.has(s)) s = `${root}-${n++}`;
  return s;
}

export function nextPropertyId(properties: Property[]) {
  const max = properties.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0);
  return max + 1;
}

export function deleteUploadedFiles(files: Array<{ filename?: string; path?: string }> | undefined | null) {
  for (const f of files || []) {
    const p = f.path || (f.filename ? `public/uploads/${f.filename}` : "");
    if (!p) continue;
    try { fs.unlinkSync(p.startsWith("/") ? p : (process.cwd() + "/" + p)); } catch {}
  }
}
