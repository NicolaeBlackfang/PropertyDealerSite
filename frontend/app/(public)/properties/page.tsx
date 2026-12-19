import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PropertyCard } from "@/components/site/PropertyCard";
import { PropertyMap } from "@/components/site/PropertyMap";
import { CompareBar } from "@/components/site/CompareBar";
import { SaveSearchButton } from "@/components/site/SaveSearchButton";
import {
  filterProperties,
  loadProperties,
  loadSettings,
  propertyForView,
  sortProperties,
  type PropertySort,
} from "@backend/server/data";
import { getFavorites } from "@backend/server/favorites";
import { getLang } from "@backend/server/language";
import { getCurrentUser } from "@backend/server/users";
import { t } from "@shared/i18n";

export const metadata = { title: "Properties" };
export const dynamic = "force-dynamic";

const PROPERTIES_PER_PAGE = 9;

type PageItem = number | "ellipsis";
type FilterKey = "purpose" | "type" | "location" | "min" | "max" | "hasMap" | "sort" | "view" | "page";

function paginationItems(current: number, total: number): PageItem[] {
  const pages = Array.from(new Set([1, total, current - 1, current, current + 1]))
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  const items: PageItem[] = [];
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) items.push("ellipsis");
    items.push(page);
  });
  return items;
}

export default async function PropertiesPage(
  props: { searchParams: Promise<Record<string, string | string[] | undefined>> }
) {
  const searchParams = await props.searchParams;
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  const tr = (key: string, vars?: Record<string, string | number>) => t(lang, key, vars);
  const favorites = new Set(user ? getFavorites(user.id) : []);
  const param = (key: string) => {
    const raw = searchParams[key];
    return Array.isArray(raw) ? raw[0] || "" : raw || "";
  };

  const f = {
    purpose: param("purpose"),
    type: param("type"),
    location: param("location"),
    min: param("min"),
    max: param("max"),
    hasMap: param("hasMap") === "1" || param("hasMap") === "true" ? "1" : "",
    sort: param("sort"),
    view: param("view") === "map" ? "map" : "",
  };

  const currentParams: Record<FilterKey, string> = {
    purpose: f.purpose,
    type: f.type,
    location: f.location,
    min: f.min,
    max: f.max,
    hasMap: f.hasMap,
    sort: f.sort,
    view: f.view,
    page: "",
  };

  const hrefWith = (changes: Partial<Record<FilterKey, string | null>>) => {
    const query = new URLSearchParams();
    (Object.keys(currentParams) as FilterKey[]).forEach((key) => {
      const value = key in changes ? changes[key] : currentParams[key];
      if (value && key !== "page") query.set(key, value);
    });
    if (changes.page) query.set("page", changes.page);
    const suffix = query.toString();
    return `/properties${suffix ? `?${suffix}` : ""}`;
  };

  const list = sortProperties(
    filterProperties(loadProperties().filter((p) => p.status !== "hidden"), f).map(propertyForView),
    f.sort as PropertySort,
  );
  const types = ["apartment", "house", "plot", "commercial"];
  const sortOptions = [
    { value: "", label: tr("properties.sortNewest") },
    { value: "price-low", label: tr("properties.sortPriceLow") },
    { value: "price-high", label: tr("properties.sortPriceHigh") },
    { value: "area-high", label: tr("properties.sortAreaHigh") },
  ];

  const chips: { key: FilterKey; label: string }[] = [];
  if (f.purpose) chips.push({ key: "purpose", label: tr(f.purpose === "rent" ? "common.rent" : "common.sale") });
  if (f.type) chips.push({ key: "type", label: f.type.charAt(0).toUpperCase() + f.type.slice(1) });
  if (f.location) chips.push({ key: "location", label: f.location });
  if (f.min) chips.push({ key: "min", label: `${tr("properties.minPrice").replace(" (৳)", "")}: ৳${f.min}` });
  if (f.max) chips.push({ key: "max", label: `${tr("properties.maxPrice").replace(" (৳)", "")}: ৳${f.max}` });
  if (f.hasMap) chips.push({ key: "hasMap", label: tr("properties.hasMap") });

  const totalPages = Math.max(1, Math.ceil(list.length / PROPERTIES_PER_PAGE));
  const requestedPage = Number.parseInt(param("page"), 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, totalPages) : 1;
  const start = (page - 1) * PROPERTIES_PER_PAGE;
  const end = Math.min(start + PROPERTIES_PER_PAGE, list.length);
  const visible = list.slice(start, end);

  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main">
        <section className="section-y">
          <div className="container-page">
            <div className="max-w-3xl">
              <p className="eyebrow">{tr("properties.browse")}</p>
              <h1 className="section-title mt-2">{tr("properties.title")}</h1>
              <p className="mt-3 text-slate-600">{tr("properties.subtitle")}</p>
            </div>

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <p className="text-sm font-medium text-slate-900">
                  {list.length
                    ? tr("properties.showing", { from: start + 1, to: end, total: list.length })
                    : tr("properties.found", { total: 0 })}
                  <span className="ml-2 font-normal text-slate-500">({tr("properties.perPage", { count: PROPERTIES_PER_PAGE })})</span>
                </p>
                <div className="flex items-center gap-3">
                  {chips.length ? (
                    <Link href={hrefWith({ purpose: null, type: null, location: null, min: null, max: null, hasMap: null, page: null })} className="text-sm font-medium text-brand hover:text-brand-dark">
                      {tr("common.clearAll")}
                    </Link>
                  ) : null}
                  <SaveSearchButton filters={f} signedIn={Boolean(user)} lang={lang} />
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" aria-label={tr("properties.gridView")}>
                    <Link
                      href={hrefWith({ view: null, page: null })}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${f.view ? "text-slate-500 hover:text-slate-900" : "bg-white text-brand shadow-sm"}`}
                    >
                      {tr("properties.gridView")}
                    </Link>
                    <Link
                      href={hrefWith({ view: "map", page: null })}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${f.view === "map" ? "bg-white text-brand shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      {tr("properties.mapView")}
                    </Link>
                  </div>
                </div>
              </div>

              {chips.length ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{tr("properties.activeFilters")}</span>
                  {chips.map((chip) => (
                    <Link
                      key={chip.key}
                      href={hrefWith({ [chip.key]: null, page: null })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-brand transition hover:border-brand"
                    >
                      <span className="max-w-[180px] truncate">{chip.label}</span>
                      <span aria-hidden="true">×</span>
                      <span className="sr-only">{tr("common.clear")}</span>
                    </Link>
                  ))}
                </div>
              ) : null}

              <form action="/properties" method="get" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <input type="hidden" name="view" value={f.view} />
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="f-purpose">{tr("properties.buyOrRent")}</label>
                  <select id="f-purpose" name="purpose" className="field" defaultValue={f.purpose}>
                    <option value="">{tr("common.all")}</option>
                    <option value="sale">{tr("common.forSale")}</option>
                    <option value="rent">{tr("common.forRent")}</option>
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="f-type">{tr("properties.type")}</label>
                  <select id="f-type" name="type" className="field" defaultValue={f.type}>
                    <option value="">{tr("properties.allTypes")}</option>
                    {types.map((item) => <option key={item} value={item}>{item.charAt(0).toUpperCase() + item.slice(1)}</option>)}
                  </select>
                </div>
                <div className="lg:col-span-3">
                  <label className="label" htmlFor="f-location">{tr("properties.location")}</label>
                  <input id="f-location" name="location" type="text" defaultValue={f.location} placeholder="e.g. Gulshan, Mirpur" className="field" />
                </div>
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="f-min">{tr("properties.minPrice")}</label>
                  <input id="f-min" name="min" type="number" min="0" step="10000" defaultValue={f.min} className="field" />
                </div>
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="f-max">{tr("properties.maxPrice")}</label>
                  <input id="f-max" name="max" type="number" min="0" step="10000" defaultValue={f.max} className="field" />
                </div>
                <div className="lg:col-span-1">
                  <label className="label" htmlFor="f-sort">{tr("properties.sort")}</label>
                  <select id="f-sort" name="sort" className="field" defaultValue={f.sort}>
                    {sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
                <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-12">
                  <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm text-slate-600">
                    <input type="checkbox" name="hasMap" value="1" defaultChecked={Boolean(f.hasMap)} className="h-4 w-4 rounded border-slate-300 text-brand" />
                    {tr("properties.hasMap")}
                  </label>
                  <button type="submit" className="btn-primary ml-auto">{tr("common.apply")}</button>
                </div>
              </form>
            </div>

            {f.view === "map" ? (
              <PropertyMap properties={list} query={f.location || settings.address} lang={lang} />
            ) : (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visible.length ? (
                  visible.map((p) => (
                    <PropertyCard
                      key={p.id}
                      property={p}
                      favorite={favorites.has(p.slug)}
                      signedIn={Boolean(user)}
                      lang={lang}
                    />
                  ))
                ) : (
                  <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
                    <p className="text-base font-medium text-slate-900">{tr("properties.noResults")}</p>
                    <p className="mt-2 text-sm text-slate-500">{tr("properties.noResultsHint")}</p>
                    <Link href="/properties" className="mt-5 inline-flex btn-outline">{tr("common.clearAll")}</Link>
                  </div>
                )}
              </div>
            )}

            {f.view !== "map" && totalPages > 1 ? (
              <nav className="mt-10 flex flex-col items-center gap-4" aria-label="Property pagination">
                <p className="text-sm text-slate-500">
                  {tr("common.page")} {page} {tr("common.of")} {totalPages}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {page > 1 ? (
                    <Link href={hrefWith({ page: String(page - 1) })} className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:border-brand hover:text-brand">
                      &larr; {tr("common.previous")}
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-10 cursor-not-allowed items-center rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-400">
                      &larr; {tr("common.previous")}
                    </span>
                  )}

                  {paginationItems(page, totalPages).map((item, index) =>
                    item === "ellipsis" ? (
                      <span key={`ellipsis-${index}`} className="px-1 text-sm text-slate-400">…</span>
                    ) : (
                      <Link
                        key={item}
                        href={hrefWith({ page: String(item) })}
                        aria-current={item === page ? "page" : undefined}
                        className={`grid h-10 w-10 place-items-center rounded-lg text-sm font-semibold transition ${
                          item === page
                            ? "bg-brand text-white shadow-sm ring-2 ring-teal-100"
                            : "border border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand"
                        }`}
                      >
                        {item}
                      </Link>
                    ),
                  )}

                  {page < totalPages ? (
                    <Link href={hrefWith({ page: String(page + 1) })} className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:border-brand hover:text-brand">
                      {tr("common.next")} &rarr;
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-10 cursor-not-allowed items-center rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-400">
                      {tr("common.next")} &rarr;
                    </span>
                  )}
                </div>
              </nav>
            ) : null}
          </div>
        </section>
      </main>
      <CompareBar properties={list} lang={lang} />
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
