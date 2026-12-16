export const COMPARE_KEY = "property-compare";
export const COMPARE_EVENT = "property-compare-changed";
export const MAX_COMPARE = 3;

export function readCompare(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(COMPARE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return Array.from(new Set(raw.filter((value) => typeof value === "string").map((value) => value.slice(0, 120)))).slice(0, MAX_COMPARE);
  } catch {
    return [];
  }
}

export function writeCompare(slugs: string[]) {
  const next = Array.from(new Set(slugs)).slice(0, MAX_COMPARE);
  if (typeof window === "undefined") return next;
  window.localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(COMPARE_EVENT, { detail: next }));
  return next;
}

export function toggleCompare(slug: string): { slugs: string[]; added: boolean; full: boolean } {
  const current = readCompare();
  if (current.includes(slug)) {
    return { slugs: writeCompare(current.filter((item) => item !== slug)), added: false, full: false };
  }
  if (current.length >= MAX_COMPARE) {
    return { slugs: current, added: false, full: true };
  }
  return { slugs: writeCompare([...current, slug]), added: true, full: false };
}
