"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Lang, Property } from "@shared/types";
import { coverImage, formatArea, formatPrice } from "@shared/format";
import { t } from "@shared/i18n";
import { COMPARE_EVENT, readCompare, writeCompare } from "@/lib/compare";

export function CompareTable({ properties, lang = "en" }: { properties: Property[]; lang?: Lang }) {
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

  const selected = slugs
    .map((slug) => properties.find((property) => property.slug === slug))
    .filter(Boolean) as Property[];

  if (!selected.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
        <p className="text-base font-medium text-slate-900">{t(lang, "compare.empty")}</p>
        <Link href="/properties" className="btn-primary mt-5 inline-flex">{t(lang, "common.browseProperties")}</Link>
      </div>
    );
  }

  const rows: { label: string; render: (property: Property) => React.ReactNode }[] = [
    { label: t(lang, "common.price"), render: (p) => <span className="font-semibold text-brand">{formatPrice(p.price, p.purpose)}</span> },
    { label: t(lang, "properties.buyOrRent"), render: (p) => t(lang, p.purpose === "rent" ? "common.rent" : "common.sale") },
    { label: t(lang, "properties.type"), render: (p) => <span className="capitalize">{p.type}</span> },
    { label: t(lang, "properties.location"), render: (p) => p.location },
    { label: t(lang, "common.area"), render: (p) => (p.areaSqft ? formatArea(p.areaSqft, p.areaUnit) : "—") },
    { label: t(lang, "common.bedrooms"), render: (p) => p.bedrooms ?? "—" },
    { label: t(lang, "common.bathrooms"), render: (p) => p.bathrooms ?? "—" },
    { label: "Status", render: (p) => <span className="capitalize">{t(lang, `common.${p.status}` as any) !== `common.${p.status}` ? t(lang, `common.${p.status}` as any) : p.status}</span> },
    { label: t(lang, "detail.about"), render: (p) => <span className="line-clamp-4 whitespace-pre-line text-left text-sm text-slate-600">{p.description || "—"}</span> },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{selected.length}/3 {t(lang, "compare.selected")}</p>
        <button type="button" onClick={() => setSlugs(writeCompare([]))} className="text-sm font-medium text-slate-500 hover:text-red-600">
          {t(lang, "compare.clear")}
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-40 border-b border-slate-200 bg-slate-50 p-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Feature</th>
              {selected.map((property) => (
                <th key={property.slug} className="min-w-[220px] border-b border-l border-slate-200 p-4 text-left align-top">
                  <div className="flex items-start gap-3">
                    <img src={coverImage(property.images as any)} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0">
                      <Link href={`/properties/${property.slug}`} className="block font-semibold leading-snug text-slate-900 hover:text-brand">
                        {property.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSlugs(writeCompare(slugs.filter((slug) => slug !== property.slug)))}
                        className="mt-1 text-xs text-slate-400 hover:text-red-600"
                      >
                        {t(lang, "compare.remove")}
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th className="border-b border-slate-100 bg-slate-50/70 p-4 text-left text-xs font-medium uppercase tracking-wide text-slate-500">{row.label}</th>
                {selected.map((property) => (
                  <td key={property.slug} className="max-w-[260px] break-words border-b border-l border-slate-100 p-4 text-slate-800">
                    {row.render(property)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
