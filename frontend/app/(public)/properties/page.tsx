import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PropertyCard } from "@/components/site/PropertyCard";
import { filterProperties, loadProperties, loadSettings, propertyForView } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";

export const metadata = { title: "Properties" };

export default function PropertiesPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const settings = loadSettings();
  const user = getCurrentUser();
  const f = {
    purpose: String(searchParams.purpose || ""),
    type: String(searchParams.type || ""),
    location: String(searchParams.location || ""),
    min: String(searchParams.min || ""),
    max: String(searchParams.max || ""),
  };
  const list = filterProperties(loadProperties().filter((p) => p.status !== "hidden"), f).map(propertyForView);
  const types = ["apartment", "house", "plot", "commercial"];
  const activeFilters = [f.purpose, f.type, f.location, f.min, f.max].filter((v) => v.trim() !== "").length;

  return (
    <>
      <SiteHeader settings={settings} user={user} />
      <main id="main">
        <section className="section-y">
          <div className="container-page">
            <div className="max-w-3xl">
              <p className="eyebrow">Browse listings</p>
              <h1 className="section-title mt-2">Find the right property</h1>
              <p className="mt-3 text-slate-600">Filter by purpose, type, area, and budget to narrow down your options.</p>
            </div>

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <p className="text-sm font-medium text-slate-900">{list.length} properties found</p>
                {activeFilters ? <Link href="/properties" className="text-sm font-medium text-brand hover:text-brand-dark">Clear filters</Link> : null}
              </div>
              <form action="/properties" method="get" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="f-purpose">Buy or rent</label>
                  <select id="f-purpose" name="purpose" className="field" defaultValue={f.purpose}>
                    <option value="">All</option>
                    <option value="sale">For sale</option>
                    <option value="rent">For rent</option>
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="f-type">Type</label>
                  <select id="f-type" name="type" className="field" defaultValue={f.type}>
                    <option value="">All types</option>
                    {types.map((t) => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
                  </select>
                </div>
                <div className="lg:col-span-3">
                  <label className="label" htmlFor="f-location">Area</label>
                  <input id="f-location" name="location" type="text" defaultValue={f.location} placeholder="e.g. Gulshan, Mirpur" className="field" />
                </div>
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="f-min">Min price (৳)</label>
                  <input id="f-min" name="min" type="number" min="0" step="10000" defaultValue={f.min} className="field" />
                </div>
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="f-max">Max price (৳)</label>
                  <input id="f-max" name="max" type="number" min="0" step="10000" defaultValue={f.max} className="field" />
                </div>
                <div className="flex items-end gap-3 lg:col-span-1">
                  <button type="submit" className="btn-primary w-full">Apply</button>
                </div>
              </form>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.length ? list.map((p) => <PropertyCard key={p.id} property={p} />) : (
                <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
                  <p className="text-base font-medium text-slate-900">No properties match your search</p>
                  <p className="mt-2 text-sm text-slate-500">Try adjusting filters or clear them to see all listings.</p>
                  <Link href="/properties" className="mt-5 inline-flex btn-outline">Clear filters</Link>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
