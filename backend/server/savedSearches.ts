import { FILES, readJson, updateJson } from "./store";
import { uid } from "./ids";
import { safeText } from "../../shared/text";
import type { Property, SavedSearch, SavedSearchFilters } from "../../shared/types";
import { filterProperties, loadProperties, sortProperties, type PropertySort } from "./data";
import { notifySavedSearchMatch } from "./notifications";
import { getUserById } from "./users";

const MAX_PER_USER = 20;

function cleanFilters(input: any): SavedSearchFilters {
  const purpose = safeText(input?.purpose, 40).toLowerCase();
  const type = safeText(input?.type, 40).toLowerCase();
  const location = safeText(input?.location, 120);
  const sort = safeText(input?.sort, 40);
  const minRaw = Number(input?.min);
  const maxRaw = Number(input?.max);
  const min = Number.isFinite(minRaw) && minRaw >= 0 ? Math.floor(minRaw) : undefined;
  const max = Number.isFinite(maxRaw) && maxRaw >= 0 ? Math.floor(maxRaw) : undefined;
  const hasMap = input?.hasMap === true || input?.hasMap === "1" || input?.hasMap === "true";
  const filters: SavedSearchFilters = {};
  if (purpose === "sale" || purpose === "rent") filters.purpose = purpose;
  if (["apartment", "house", "plot", "commercial"].includes(type)) filters.type = type;
  if (location) filters.location = location;
  if (min !== undefined) filters.min = min;
  if (max !== undefined && (min === undefined || max >= min)) filters.max = max;
  if (hasMap) filters.hasMap = true;
  if (["newest", "price-low", "price-high", "area-high"].includes(sort)) filters.sort = sort;
  return filters;
}

function matchesProperty(p: Property, filters: SavedSearchFilters): boolean {
  const q: Record<string, string | undefined> = {
    purpose: filters.purpose,
    type: filters.type,
    location: filters.location,
    min: filters.min !== undefined ? String(filters.min) : undefined,
    max: filters.max !== undefined ? String(filters.max) : undefined,
    hasMap: filters.hasMap ? "1" : undefined,
  };
  return filterProperties([p], q).length > 0;
}

function nameFromFilters(filters: SavedSearchFilters): string {
  const parts: string[] = [];
  if (filters.purpose) parts.push(filters.purpose === "rent" ? "Rent" : "Sale");
  if (filters.type) parts.push(filters.type.charAt(0).toUpperCase() + filters.type.slice(1));
  if (filters.location) parts.push(`in ${filters.location}`);
  if (filters.min !== undefined || filters.max !== undefined) {
    const min = filters.min !== undefined ? `BDT ${filters.min.toLocaleString("en-US")}` : "0";
    const max = filters.max !== undefined ? `BDT ${filters.max.toLocaleString("en-US")}` : "any";
    parts.push(`${min}–${max}`);
  }
  if (filters.hasMap) parts.push("with map");
  const name = parts.join(" ").trim();
  return name || "All properties";
}

function loadAll(): SavedSearch[] {
  const list = readJson<SavedSearch[]>(FILES.savedSearches, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      id: safeText(item.id, 80),
      userId: safeText(item.userId, 80),
      name: safeText(item.name, 120) || "Saved search",
      filters: cleanFilters(item.filters),
      createdAt: safeText(item.createdAt, 60) || new Date().toISOString(),
      ...(safeText(item.updatedAt, 60) ? { updatedAt: safeText(item.updatedAt, 60) } : {}),
      ...(safeText(item.lastNotifiedAt, 60) ? { lastNotifiedAt: safeText(item.lastNotifiedAt, 60) } : {}),
      ...(Array.isArray(item.notifiedPropertySlugs)
        ? { notifiedPropertySlugs: item.notifiedPropertySlugs.map((s) => safeText(s, 120)).filter(Boolean).slice(-300) }
        : {}),
    }))
    .filter((item) => item.id && item.userId);
}

export function listSavedSearches(userId: string): SavedSearch[] {
  const key = safeText(userId, 80);
  if (!key) return [];
  return loadAll()
    .filter((item) => item.userId === key)
    .sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)));
}

export async function createSavedSearch(userId: string, input: any): Promise<SavedSearch | { error: string }> {
  const key = safeText(userId, 80);
  if (!key) return { error: "Please sign in." };
  const filters = cleanFilters(input?.filters ?? input ?? {});
  if (Object.keys(filters).length === 0) return { error: "Choose at least one filter to save." };
  const requestedName = safeText(input?.name, 120);

  let created: SavedSearch | null = null;
  await updateJson<SavedSearch[]>(FILES.savedSearches, [], (raw) => {
    const list = Array.isArray(raw) ? raw : [];
    const mine = list.filter((item) => safeText(item?.userId, 80) === key);
    if (mine.length >= MAX_PER_USER) {
      created = null;
      return list;
    }
    const duplicate = mine.find((item) => JSON.stringify(cleanFilters(item.filters)) === JSON.stringify(filters));
    if (duplicate) {
      created = { ...duplicate, filters: cleanFilters(duplicate.filters) } as SavedSearch;
      return list;
    }
    const now = new Date().toISOString();
    created = {
      id: uid("srch"),
      userId: key,
      name: requestedName || nameFromFilters(filters),
      filters,
      createdAt: now,
      updatedAt: now,
      notifiedPropertySlugs: [],
    };
    return [...list, created].slice(-2000);
  });

  if (created) return created;
  // differentiate duplicate/limit by recomputing
  const mine = listSavedSearches(key);
  const duplicate = mine.find((item) => JSON.stringify(item.filters) === JSON.stringify(filters));
  if (duplicate) return duplicate;
  return { error: `You can save up to ${MAX_PER_USER} searches.` };
}

export async function deleteSavedSearch(userId: string, id: string): Promise<boolean> {
  const key = safeText(userId, 80);
  const target = safeText(id, 80);
  if (!key || !target) return false;
  let removed = false;
  await updateJson<SavedSearch[]>(FILES.savedSearches, [], (raw) => {
    const list = Array.isArray(raw) ? raw : [];
    return list.filter((item) => {
      const own = safeText(item?.userId, 80) === key && safeText(item?.id, 80) === target;
      if (own) removed = true;
      return !own;
    });
  });
  return removed;
}

export function getSavedSearchesForUser(userId: string) {
  return listSavedSearches(userId);
}

export async function notifySavedSearchesForProperty(property: Property, settings: { siteName: string; siteUrl: string }) {
  const p = { ...property };
  if ((p.status || "available") === "hidden") return [];
  const all = loadAll();
  if (all.length === 0) return [];

  const matches: { search: SavedSearch; slug: string }[] = [];
  for (const search of all) {
    const seen = new Set((search.notifiedPropertySlugs || []).map((s) => safeText(s, 120)).filter(Boolean));
    if (seen.has(p.slug)) continue;
    if (matchesProperty(p, search.filters)) matches.push({ search, slug: p.slug });
  }
  if (matches.length === 0) return [];

  const now = new Date().toISOString();
  const matchedIds = new Set(matches.map((m) => m.search.id));
  await updateJson<SavedSearch[]>(FILES.savedSearches, [], (raw) => {
    const list = Array.isArray(raw) ? raw : [];
    return list.map((item) => {
      if (!matchedIds.has(safeText(item?.id, 80))) return item;
      const slugs = Array.isArray(item.notifiedPropertySlugs) ? item.notifiedPropertySlugs : [];
      return {
        ...item,
        lastNotifiedAt: now,
        notifiedPropertySlugs: Array.from(new Set([...slugs.map((s) => safeText(s, 120)).filter(Boolean), p.slug])).slice(-300),
      };
    });
  });

  const sent = [];
  for (const { search } of matches) {
    const user = getUserById(search.userId);
    const email = safeText((user as any)?.email, 200);
    if (!email) continue;
    sent.push(notifySavedSearchMatch(search, p, settings, email));
  }
  return Promise.all(sent);
}

export function matchSavedSearches(properties: Property[], filters: SavedSearchFilters): Property[] {
  const cleaned = cleanFilters(filters);
  return sortProperties(filterProperties(properties, {
    purpose: cleaned.purpose,
    type: cleaned.type,
    location: cleaned.location,
    min: cleaned.min !== undefined ? String(cleaned.min) : undefined,
    max: cleaned.max !== undefined ? String(cleaned.max) : undefined,
    hasMap: cleaned.hasMap ? "1" : undefined,
  }), (cleaned.sort || "newest") as PropertySort);
}

export function describeSavedSearch(filters: SavedSearchFilters): string {
  return nameFromFilters(cleanFilters(filters));
}

export function sanitizeSavedSearchFilters(input: any): SavedSearchFilters {
  return cleanFilters(input);
}
