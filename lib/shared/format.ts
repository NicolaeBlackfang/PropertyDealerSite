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
