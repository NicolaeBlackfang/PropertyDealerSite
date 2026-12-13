import Link from "next/link";
import type { Property } from "@/lib/shared/types";
import { coverImage, formatArea, formatPrice, normalizeImages } from "@/lib/shared/format";

export function PropertyCard({ property }: { property: Property }) {
  const p = property;
  const img = coverImage(p.images as any);
  const isAvailable = p.status === "available";
  const purposeLabel = p.purpose === "rent" ? "Rent" : "Sale";
  const facts = [
    p.areaSqft ? formatArea(p.areaSqft, p.areaUnit) : null,
    p.bedrooms ? `${p.bedrooms} bed` : null,
    p.bathrooms ? `${p.bathrooms} bath` : null,
  ].filter(Boolean);

  return (
    <article className="card group flex h-full flex-col">
      <Link href={`/properties/${p.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        <img src={img} alt={normalizeImages(p.images as any, p.title)[0]?.alt || p.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2 pr-3">
          <span className="rounded-md bg-slate-900/85 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur">{purposeLabel}</span>
          <span className="rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-700 backdrop-blur capitalize">{p.type}</span>
        </div>
        {!isAvailable ? (
          <span className="absolute right-3 top-3 rounded-md bg-amber-100/95 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-800 capitalize">{p.status}</span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{p.location}</p>
        <h3 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug text-slate-900">
          <Link href={`/properties/${p.slug}`} className="transition hover:text-brand">{p.title}</Link>
        </h3>
        {facts.length ? <p className="mt-2 text-sm text-slate-500">{facts.join(" · ")}</p> : null}
        <div className="mt-5 flex items-end justify-between gap-4 border-t border-slate-100 pt-4">
          <p className="text-base font-semibold text-brand sm:text-lg">{formatPrice(p.price, p.purpose)}</p>
          <Link href={`/properties/${p.slug}`} className="shrink-0 text-sm font-medium text-slate-700 transition hover:text-brand">View details <span aria-hidden="true">&rarr;</span></Link>
        </div>
      </div>
    </article>
  );
}
