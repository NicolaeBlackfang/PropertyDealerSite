"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Lang, Property } from "@shared/types";
import { coverImage, formatPrice } from "@shared/format";
import { t } from "@shared/i18n";

const RECENT_KEY = "recent-properties";
const VIEW_KEY = "view-recorded";

export function RecentlyViewed({ slug, properties, lang = "en" }: { slug?: string; properties: Property[]; lang?: Lang }) {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    let next: string[] = [];
    try {
      const raw = JSON.parse(window.localStorage.getItem(RECENT_KEY) || "[]");
      const previous = Array.isArray(raw) ? raw.filter((item) => typeof item === "string") : [];
      next = slug ? [slug, ...previous.filter((item) => item !== slug)].slice(0, 6) : previous.slice(0, 6);
      if (slug) window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      next = slug ? [slug] : [];
    }
    setSlugs(next);

    if (slug) {
      const viewKey = `${VIEW_KEY}:${slug}`;
      if (!window.sessionStorage.getItem(viewKey)) {
        window.sessionStorage.setItem(viewKey, "1");
        fetch("/api/views", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug }),
        }).catch(() => {});
      }
    }
  }, [slug]);

  const items = slugs
    .map((item) => properties.find((property) => property.slug === item))
    .filter(Boolean) as Property[];

  if (!items.length) return null;

  return (
    <section className="border-t border-slate-200 bg-white section-y">
      <div className="container-page">
        <p className="eyebrow">{t(lang, "recent.eyebrow")}</p>
        <h2 className="section-title mt-2">{t(lang, "recent.title")}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((property) => (
            <Link key={property.slug} href={`/properties/${property.slug}`} className="group flex gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-brand/40 hover:shadow-sm">
              <img src={coverImage(property.images as any)} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900 group-hover:text-brand">{property.title}</span>
                <span className="mt-1 block truncate text-xs text-slate-500">{property.location}</span>
                <span className="mt-2 block text-sm font-semibold text-brand">{formatPrice(property.price, property.purpose)}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
