import { FILES, readJson, updateJson } from "./store";
import { safeText } from "../../shared/text";

export type ViewCounts = Record<string, number>;

export function loadViews(): ViewCounts {
  const raw = readJson<unknown>(FILES.views, {});
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean: ViewCounts = {};
  for (const [slug, value] of Object.entries(raw as ViewCounts)) {
    const key = safeText(slug, 120);
    const count = Number(value);
    if (key && Number.isFinite(count) && count > 0) clean[key] = Math.floor(count);
  }
  return clean;
}

export async function recordPropertyView(slug: string): Promise<ViewCounts> {
  const key = safeText(slug, 120);
  if (!key) throw new Error("Invalid property view");
  return updateJson<ViewCounts>(FILES.views, {}, (raw) => {
    const all = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as ViewCounts) : {};
    return { ...all, [key]: Math.min(1_000_000, Number(all[key] || 0) + 1) };
  });
}

export function topViewed(limit = 5) {
  return Object.entries(loadViews())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}
