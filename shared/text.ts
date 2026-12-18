export function safeText(value: unknown, max?: number) {
  const s = String(value ?? "").trim();
  return max ? s.slice(0, max) : s;
}

export function slugify(text: string) {
  return (
    String(text || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "listing"
  );
}

export function hasConsent(value: unknown) {
  if (value === true) return true;
  const text = String(value ?? "")
    .trim()
    .toLowerCase();
  return text === "on" || text === "true" || text === "yes" || text === "1";
}

export function isValidHttpUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
