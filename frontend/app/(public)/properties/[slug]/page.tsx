import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PropertyCard } from "@/components/site/PropertyCard";
import { PropertyGallery } from "@/components/site/PropertyGallery";
import { PropertyMediaSection } from "@/components/site/PropertyMediaSection";
import { PropertyMap } from "@/components/site/PropertyMap";
import { RecentlyViewed } from "@/components/site/RecentlyViewed";
import { FavoriteButton } from "@/components/site/FavoriteButton";
import { CompareToggle } from "@/components/site/CompareToggle";
import { CompareBar } from "@/components/site/CompareBar";
import { InquiryForm } from "@/components/site/InquiryForm";
import { loadProperties, loadSettings, propertyForView } from "@backend/server/data";
import { getFavorites } from "@backend/server/favorites";
import { getLang } from "@backend/server/language";
import { getCurrentUser } from "@backend/server/users";
import { coverImage, formatArea, formatPrice, normalizeImages, whatsappLink } from "@shared/format";
import { t } from "@shared/i18n";

export const dynamic = "force-dynamic";

function visibleProperties() {
  return loadProperties().filter((p) => p.status !== "hidden").map(propertyForView);
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  const settings = loadSettings();
  const property = visibleProperties().find((p) => p.slug === params.slug);
  if (!property) return { title: "Property not found" };
  const description = String(property.description || "").replace(/\s+/g, " ").slice(0, 160);
  const image = coverImage(property.images as any);
  return {
    title: property.title,
    description: description || `${property.type} for ${property.purpose} in ${property.location}`,
    alternates: { canonical: `/properties/${property.slug}` },
    openGraph: {
      title: property.title,
      description: description || property.location,
      type: "website",
      url: `/properties/${property.slug}`,
      images: image ? [{ url: image, alt: property.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: property.title,
      description: description || property.location,
      images: image ? [image] : undefined,
    },
  };
}

export default async function PropertyDetailPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  const tr = (key: string, vars?: Record<string, string | number>) => t(lang, key, vars);
  const phone = String(settings.phone || "").trim();
  const whatsapp = whatsappLink(settings.whatsappNumber, "Hi, I am interested in a property.");
  const favorites = new Set(user ? getFavorites(user.id) : []);
  const all = visibleProperties();
  const property = all.find((p) => p.slug === params.slug);
  if (!property) notFound();

  const related = [
    ...all.filter((p) => p.slug !== property.slug && p.status === "available" && p.type === property.type && p.purpose === property.purpose),
    ...all.filter((p) => p.slug !== property.slug && p.status === "available" && p.location.toLowerCase() === property.location.toLowerCase()),
    ...all.filter((p) => p.slug !== property.slug && p.status === "available"),
  ]
    .filter((p, index, list) => list.findIndex((item) => item.slug === p.slug) === index)
    .slice(0, 3);

  const photos = normalizeImages(property.images as any, property.title);
  const isAvailable = property.status === "available";
  const purposeLabel = tr(property.purpose === "rent" ? "common.forRent" : "common.forSale");
  const statusKey = `common.${property.status}`;
  const statusLabel = tr(statusKey as any) !== statusKey ? tr(statusKey as any) : property.status;
  const statusNotice =
    property.status === "sold"
      ? "This property has been sold."
      : property.status === "rented"
        ? "This property has been rented."
        : "";
  const facts = [
    { label: tr("common.price"), value: formatPrice(property.price, property.purpose), accent: true },
    property.areaSqft ? { label: tr("common.area"), value: formatArea(property.areaSqft, property.areaUnit) } : null,
    property.bedrooms ? { label: tr("common.bedrooms"), value: String(property.bedrooms) } : null,
    property.bathrooms ? { label: tr("common.bathrooms"), value: String(property.bathrooms) } : null,
  ].filter(Boolean) as { label: string; value: string; accent?: boolean }[];

  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main">
        <section className="section-y">
          <div className="container-page">
            <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-brand">{tr("nav.home")}</Link>
              <span aria-hidden="true">/</span>
              <Link href="/properties" className="hover:text-brand">{tr("nav.properties")}</Link>
              <span aria-hidden="true">/</span>
              <span className="truncate text-slate-700">{property.title}</span>
            </nav>

            <div className="mt-6 grid gap-8 lg:grid-cols-3 lg:gap-10">
              <div className="lg:col-span-2">
                <PropertyGallery images={photos} title={property.title} />

                <div className="mt-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand capitalize">{property.type}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700">{purposeLabel}</span>
                    {!isAvailable ? (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-amber-800">{statusLabel}</span>
                    ) : null}
                  </div>
                  <h1 className="mt-4 font-display text-3xl font-semibold leading-tight text-slate-900 md:text-4xl">{property.title}</h1>
                  <p className="mt-3 flex items-center gap-2 text-slate-600">
                    <svg className="h-5 w-5 flex-shrink-0 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                    <span>{property.location}</span>
                  </p>
                </div>

                <dl className="mt-8 grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:gap-4 sm:p-5 md:grid-cols-4">
                  {facts.map((fact) => (
                    <div key={fact.label} className="rounded-xl bg-slate-50 p-4">
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{fact.label}</dt>
                      <dd className={`mt-2 text-base font-semibold ${fact.accent ? "text-brand" : "text-slate-900"}`}>{fact.value}</dd>
                    </div>
                  ))}
                </dl>

                {property.details?.length ? (
                  <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                    <h2 className="text-xl font-semibold text-slate-900">{tr("detail.propertyDetails")}</h2>
                    <dl className="mt-4 grid gap-x-10 sm:grid-cols-2">
                      {property.details.map((detail, index) => (
                        <div key={`${detail.label}-${index}`} className="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2.5">
                          <dt className="text-sm text-slate-500">{detail.label}</dt>
                          <dd className="text-right text-sm font-medium text-slate-900">{detail.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : null}

                <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                  <h2 className="text-xl font-semibold text-slate-900">{tr("detail.about")}</h2>
                  <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-700">{property.description || "Contact us for more details about this property."}</p>
                </div>

                <PropertyMediaSection property={property} lang={lang} />

                <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                  <h2 className="text-xl font-semibold text-slate-900">{tr("detail.location")}</h2>
                  <p className="mt-2 text-sm text-slate-500">{property.location}</p>
                  <div className="mt-4">
                    <PropertyMap properties={[property]} query={property.location} lang={lang} />
                  </div>
                </div>
              </div>

              <aside className="lg:sticky lg:top-24 lg:self-start">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-500">{tr("common.price")}</p>
                      <p className="mt-1 font-display text-3xl font-semibold text-slate-900">{formatPrice(property.price, property.purpose)}</p>
                      <p className="mt-2 text-sm text-slate-500">{property.location}</p>
                    </div>
                    <FavoriteButton slug={property.slug} initialFavorite={favorites.has(property.slug)} signedIn={Boolean(user)} lang={lang} />
                  </div>
                  <div className="mt-4">
                    <CompareToggle slug={property.slug} lang={lang} />
                  </div>

                  {isAvailable ? (
                    <div className="mt-6 border-t border-slate-100 pt-6">
                      <h2 className="text-lg font-semibold text-slate-900">{tr("detail.interested")}</h2>
                      <p className="mt-1 text-sm text-slate-500">{tr("detail.replyHint")}</p>
                      <div className="mt-5"><InquiryForm propertySlug={property.slug} user={user} returnTo={`/properties/${property.slug}`} /></div>
                    </div>
                  ) : (
                    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                      <p className="font-medium">{statusNotice}</p>
                      <p className="mt-1 text-amber-800">{tr("detail.contactSimilar")}</p>
                      <Link href="/properties" className="mt-3 inline-flex font-medium text-brand underline">{tr("common.browseProperties")}</Link>
                    </div>
                  )}

                  <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-2">
                    {phone ? <a href={`tel:${phone}`} className="btn-outline">{tr("common.call")}</a> : null}
                    {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener" className="btn-primary">{tr("common.whatsapp")}</a> : null}
                    {!phone && !whatsapp ? <Link href="/contact" className="btn-primary sm:col-span-2">{tr("common.sendInquiry")}</Link> : null}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {related.length ? (
          <section className="border-t border-slate-200 bg-slate-50 section-y">
            <div className="container-page">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">{tr("properties.browse")}</p>
                  <h2 className="section-title mt-2">{tr("similar.title")}</h2>
                </div>
                <Link href={`/properties?type=${encodeURIComponent(property.type || "")}`} className="text-sm font-medium text-brand hover:text-brand-dark">{tr("similar.viewMore")} &rarr;</Link>
              </div>
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((p) => (
                  <PropertyCard
                    key={p.id}
                    property={p}
                    favorite={favorites.has(p.slug)}
                    signedIn={Boolean(user)}
                    lang={lang}
                  />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <RecentlyViewed slug={property.slug} properties={all} lang={lang} />
      </main>
      <CompareBar properties={all} lang={lang} />
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
