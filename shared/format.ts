export function formatPrice(amount?: number | null, purpose?: string) {
  if (amount === null || amount === undefined) return "Price on request";
  const text = `৳ ${new Intl.NumberFormat("en-IN").format(amount)}`;
  return purpose === "rent" ? `${text} / month` : text;
}

export function formatArea(amount?: number | null, unit = "sqft") {
  if (!amount) return "";
  const suffixes: Record<string, string> = { sqft: "sq ft", katha: "katha", shotang: "shotang" };
  const suffix = suffixes[unit] || unit || "sq ft";
  return `${new Intl.NumberFormat("en-IN").format(amount)} ${suffix}`;
}

export function whatsappLink(number: string, text = "") {
  const digits = String(number || "").replace(/\D/g, "");
  // No number means no link. Never render a bare https://wa.me/ URL.
  if (!digits) return "";
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export function normalizeImages(images: any, fallbackAlt = "") {
  const list = Array.isArray(images) ? images : images ? [images] : [];
  return list
    .map((img) => {
      if (!img) return null;
      if (typeof img === "string") return { url: img, thumbUrl: img, alt: fallbackAlt };
      const url = img.url || img.src || "";
      if (!url) return null;
      return {
        url,
        thumbUrl: img.thumbUrl || img.thumb || url,
        alt: img.alt || fallbackAlt,
      };
    })
    .filter(Boolean) as { url: string; thumbUrl: string; alt: string }[];
}

export function coverImage(images: any, fallback = "/img/placeholder.svg") {
  return normalizeImages(images)[0]?.url || fallback;
}

export function isVideoFile(url: string) {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url || "");
}

export function videoEmbedUrl(url: string) {
  const value = String(url || "").trim();
  if (!value) return "";
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = parsed.searchParams.get("v") || parsed.pathname.match(/^\/(embed|shorts)\/([^/]+)/)?.[2];
      if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    }
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://player.vimeo.com/video/${encodeURIComponent(id)}`;
    }
    return value;
  } catch {
    return value;
  }
}
