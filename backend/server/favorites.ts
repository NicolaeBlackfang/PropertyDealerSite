import fs from "fs";
import { FILES, readJson, updateJson } from "./store";
import { safeText } from "../../shared/text";

type Favorites = Record<string, string[]>;

function loadAll(): Favorites {
  const raw = readJson<unknown>(FILES.favorites, {});
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean: Favorites = {};
  for (const [userId, slugs] of Object.entries(raw as Favorites)) {
    if (!userId || !Array.isArray(slugs)) continue;
    clean[userId] = Array.from(new Set(slugs.map((slug) => safeText(slug, 120)).filter(Boolean))).slice(0, 300);
  }
  return clean;
}

export function getFavorites(userId: string): string[] {
  if (!userId) return [];
  return loadAll()[userId] || [];
}

export async function setFavorite(userId: string, slug: string, favorite: boolean): Promise<{ ok: true; favorite: boolean; count: number }> {
  const key = safeText(userId, 80);
  const value = safeText(slug, 120);
  if (!key || !value) throw new Error("Invalid favorite request");

  const current = await updateJson<Favorites>(FILES.favorites, {}, (raw) => {
    const all: Favorites = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Favorites) : {};
    const existing = Array.isArray(all[key]) ? all[key] : [];
    const next = favorite
      ? Array.from(new Set([...existing, value]))
      : existing.filter((item) => item !== value);
    return { ...all, [key]: next };
  });

  const list = current[key] || [];
  return { ok: true, favorite: favorite || list.includes(value), count: list.length };
}

export function countFavorites(): number {
  return Object.values(loadAll()).reduce((total, list) => total + list.length, 0);
}
