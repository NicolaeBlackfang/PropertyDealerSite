"use client";

import { useState } from "react";
import Link from "next/link";
import { t, type Lang } from "@shared/i18n";
import type { SavedSearch } from "@shared/types";

function hrefForSearch(search: SavedSearch): string {
  const q = new URLSearchParams();
  const f = search.filters || {};
  if (f.purpose) q.set("purpose", f.purpose);
  if (f.type) q.set("type", f.type);
  if (f.location) q.set("location", f.location);
  if (f.min !== undefined) q.set("min", String(f.min));
  if (f.max !== undefined) q.set("max", String(f.max));
  if (f.hasMap) q.set("hasMap", "1");
  if (f.sort) q.set("sort", f.sort);
  const s = q.toString();
  return `/properties${s ? `?${s}` : ""}`;
}

function summary(search: SavedSearch): string {
  const f = search.filters || {};
  const parts: string[] = [];
  if (f.purpose) parts.push(f.purpose === "rent" ? "Rent" : "Sale");
  if (f.type) parts.push(f.type);
  if (f.location) parts.push(f.location);
  if (f.min !== undefined || f.max !== undefined) parts.push(`${f.min ?? 0}–${f.max ?? "any"}`);
  if (f.hasMap) parts.push("map");
  return parts.join(" · ") || "All properties";
}

export function SavedSearchesList({ initial, lang = "en" }: { initial: SavedSearch[]; lang?: Lang }) {
  const tr = (key: string) => t(lang, key);
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  async function remove(id: string) {
    setBusy(id);
    try {
      const res = await fetch("/api/saved-searches", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (res.ok && data.ok) setItems((prev) => prev.filter((i) => i.id !== id));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{tr("account.savedSearches")}</h2>
          <p className="mt-1 text-xs text-slate-500">{tr("savedSearch.notifyHint")}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{items.length}</span>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          {tr("savedSearch.empty")}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{summary(item)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link href={hrefForSearch(item)} className="text-sm font-medium text-brand hover:text-brand-dark">
                  {tr("savedSearch.matches")}
                </Link>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  disabled={busy === item.id}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:text-rose-700 disabled:opacity-60"
                >
                  {busy === item.id ? "..." : tr("savedSearch.delete")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
