import Link from "next/link";
import type { Lang, Property } from "@shared/types";
import { coverImage, formatPrice } from "@shared/format";
import { t } from "@shared/i18n";

function mapsSearchUrl(location: string) {
  return `https://www.google.com/maps?q=${encodeURIComponent(location || "Dhaka Bangladesh")}&output=embed`;
}

export function PropertyMap({ properties, query, lang = "en" }: { properties: Property[]; query: string; lang?: Lang }) {
  const withMap = properties.filter((property) => Boolean(property.mapEmbedUrl));
  const source = withMap[0]?.mapEmbedUrl || mapsSearchUrl(query);
  const shown = (withMap.length ? withMap : properties).slice(0, 8);

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_.6fr]">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <iframe
          src={source}
          title={t(lang, "properties.mapTitle")}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-[420px] w-full border-0"
        />
        <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">{t(lang, "properties.mapHint")}</p>
      </div>
      <div className="space-y-3">
        {shown.length ? (
          shown.map((property) => {
            const mapUrl = property.mapEmbedUrl || mapsSearchUrl(property.location);
            return (
              <div key={property.slug} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <img src={coverImage(property.images as any)} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <Link href={`/properties/${property.slug}`} className="block truncate text-sm font-semibold text-slate-900 hover:text-brand">
                    {property.title}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{property.location}</p>
                  <p className="mt-1 text-sm font-semibold text-brand">{formatPrice(property.price, property.purpose)}</p>
                </div>
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener"
                  className="self-center rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:border-brand hover:text-brand"
                  aria-label={`${t(lang, "detail.location")}: ${property.title}`}
                >
                  ↗
                </a>
              </div>
            );
          })
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
            {t(lang, "properties.noResults")}
          </div>
        )}
      </div>
    </div>
  );
}
