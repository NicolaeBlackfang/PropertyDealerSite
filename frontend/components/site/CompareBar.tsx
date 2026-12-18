"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Lang, Property } from "@shared/types";
import { coverImage, formatPrice } from "@shared/format";
import { t } from "@shared/i18n";
import { COMPARE_EVENT, readCompare, writeCompare } from "@/lib/compare";

export function CompareBar({ properties, lang = "en" }: { properties: Property[]; lang?: Lang }) {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setSlugs(readCompare());
    sync();
    window.addEventListener(COMPARE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMPARE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // The bar is fixed; reserve space so it cannot cover the footer or page actions.
  useEffect(() => {
    if (!slugs.length) return;
    const previous = document.body.style.paddingBottom;
    document.body.style.paddingBottom = "9.5rem";
    return () => {
      document.body.style.paddingBottom = previous;
    };
  }, [slugs.length]);

  if (!slugs.length) return null;
  const selected = slugs
    .map((slug) => properties.find((property) => property.slug === slug))
    .filter(Boolean) as Property[];

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] backdrop-blur-lg">
      <div className="container-page flex max-h-[46vh] flex-wrap items-center gap-3 overflow-y-auto">
        <p className="text-sm font-semibold text-slate-900">
          {t(lang, "compare.selected")} <span className="text-brand">{selected.length}/3</span>
        </p>
        <div className="flex flex-1 flex-wrap gap-2">
          {selected.map((property) => (
            <span key={property.slug} className="inline-flex max-w-[min(220px,62vw)] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-1 pr-2 text-xs text-slate-700">
              <img src={coverImage(property.images as any)} alt="" className="h-7 w-9 rounded object-cover" />
              <span className="truncate">{property.title}</span>
              <button
                type="button"
                onClick={() => setSlugs(writeCompare(slugs.filter((slug) => slug !== property.slug)))}
                className="text-slate-400 hover:text-red-600"
                aria-label={`${t(lang, "compare.remove")}: ${property.title}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSlugs(writeCompare([]))} className="text-xs font-medium text-slate-500 hover:text-red-600">
            {t(lang, "compare.clear")}
          </button>
          <Link href="/compare" className="btn-primary !min-h-[40px] !px-4 text-sm">
            {t(lang, "compare.view")} <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
        <span className="sr-only">{selected.map((property) => formatPrice(property.price, property.purpose)).join(" ")}</span>
      </div>
    </div>
  );
}
