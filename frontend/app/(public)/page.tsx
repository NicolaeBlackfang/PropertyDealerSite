import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PropertyCard } from "@/components/site/PropertyCard";
import { loadProperties, loadSettings, propertyForView } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";
import { getLang } from "@backend/server/language";
import { whatsappLink } from "@shared/format";

export default async function HomePage() {
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  const featured = loadProperties().filter((p) => p.featured && p.status !== "hidden").map(propertyForView).slice(0, 6);
  const services = (settings.services || []).slice(0, 3);
  const types = ["apartment", "house", "plot", "commercial"];
  const phone = String(settings.phone || "").trim();
  const address = String(settings.address || "").trim();
  const heroWhatsapp = whatsappLink(settings.whatsappNumber, "Hello, I need help finding a property.");
  const ctaWhatsapp = whatsappLink(settings.whatsappNumber, "Hello, I want to find a property.");

  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main">
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(20,184,166,0.28),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(15,118,110,0.35),_transparent_40%)]" />
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px),linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)", backgroundSize: "48px 48px" }} />
          <div className="container-page relative py-16 md:py-24 lg:py-28">
            <div className="grid items-end gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-teal-200">Trusted property partner</p>
                <h1 className="mt-5 max-w-3xl font-display text-4xl font-semibold leading-[1.1] sm:text-5xl md:text-6xl">{settings.heroTitle}</h1>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 md:text-lg">{settings.tagline}</p>
                <div className="mt-8 flex flex-wrap gap-4 text-sm text-slate-300">
                  <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-teal-400" />Verified listings</div>
                  <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-teal-400" />Local market guidance</div>
                  <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-teal-400" />Buy, sell, or rent</div>
                </div>
              </div>
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
                  <p className="text-sm font-medium text-white">Need help finding the right property?</p>
                  <p className="mt-2 text-sm text-slate-300">Tell us your budget and preferred area. We’ll suggest suitable options.</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {phone ? <a href={`tel:${phone}`} className="btn-outline-light">Call now</a> : null}
                    {heroWhatsapp ? <a href={heroWhatsapp} target="_blank" rel="noopener" className="btn-primary">WhatsApp</a> : null}
                    {!phone && !heroWhatsapp ? <Link href="/contact" className="btn-primary">Send an inquiry</Link> : null}
                  </div>
                </div>
              </div>
            </div>

            <form action="/properties" method="get" className="mt-10 grid gap-3 rounded-2xl border border-white/10 bg-white p-3 text-ink shadow-2xl shadow-black/20 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_auto]">
              <label className="sr-only" htmlFor="hero-purpose">Buy or rent</label>
              <select id="hero-purpose" name="purpose" className="field" defaultValue="">
                <option value="">Buy or rent</option>
                <option value="sale">Buy</option>
                <option value="rent">Rent</option>
              </select>
              <label className="sr-only" htmlFor="hero-type">Property type</label>
              <select id="hero-type" name="type" className="field" defaultValue="">
                <option value="">Any type</option>
                {types.map((t) => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
              </select>
              <label className="sr-only" htmlFor="hero-location">Area</label>
              <input id="hero-location" name="location" type="text" placeholder="Area, e.g. Gulshan or Gazipur" className="field" />
              <button type="submit" className="btn-primary w-full sm:col-span-2 lg:col-span-1 lg:w-auto lg:min-w-[140px]">Search properties</button>
            </form>
          </div>
        </section>

        <section className="section-y">
          <div className="container-page">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow">Featured listings</p>
                <h2 className="section-title mt-2">Properties worth a look</h2>
                <p className="mt-3 max-w-2xl text-slate-600">Hand-picked homes, plots, and commercial spaces available now.</p>
              </div>
              <Link href="/properties" className="inline-flex items-center gap-2 text-sm font-medium text-brand hover:text-brand-dark">View all properties <span aria-hidden="true">&rarr;</span></Link>
            </div>
            {featured.length ? (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((p) => <PropertyCard key={p.id} property={p} lang={lang} />)}
              </div>
            ) : (
              <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
                <p className="text-base font-medium text-slate-900">New listings are coming soon</p>
                <p className="mt-2 text-sm text-slate-500">Check back shortly, or contact us with your requirements.</p>
                <Link href="/contact" className="mt-5 inline-flex btn-primary">Contact us</Link>
              </div>
            )}
          </div>
        </section>

        <section className="section-y bg-slate-50">
          <div className="container-page">
            <div className="max-w-2xl">
              <p className="eyebrow">What we do</p>
              <h2 className="section-title mt-2">Simple help, start to finish</h2>
              <p className="mt-3 text-slate-600">Whether you’re buying, selling, or renting, we make the process clear and manageable.</p>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {services.map((s, i) => (
                <div key={i} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-sm font-semibold text-brand">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900">{s.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{s.description}</p>
                </div>
              ))}
            </div>
            <Link href="/services" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-brand hover:text-brand-dark">Explore all services <span aria-hidden="true">&rarr;</span></Link>
          </div>
        </section>

        <section className="section-y">
          <div className="container-page">
            <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
              <div className="rounded-3xl bg-slate-900 p-8 text-white md:p-10">
                <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-300">Let’s talk</p>
                <h2 className="mt-3 font-display text-3xl font-semibold leading-tight md:text-4xl">Ready to find your next property?</h2>
                <p className="mt-4 max-w-xl text-slate-300">Tell us your preferred area, budget, and property type. We’ll help you find the right option.</p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  {phone ? <a href={`tel:${phone}`} className="btn-outline-light">Call us</a> : null}
                  {ctaWhatsapp ? <a href={ctaWhatsapp} target="_blank" rel="noopener" className="btn-primary">WhatsApp us</a> : null}
                  <Link href="/contact" className="btn-outline-light">Send inquiry</Link>
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                <p className="eyebrow">Why clients choose us</p>
                <ul className="mt-5 space-y-4 text-sm text-slate-700">
                  <li className="flex gap-3"><span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal-100 text-teal-700">✓</span><span>Clear communication and practical guidance.</span></li>
                  <li className="flex gap-3"><span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal-100 text-teal-700">✓</span><span>Support for buying, selling, and renting.</span></li>
                  <li className="flex gap-3"><span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal-100 text-teal-700">✓</span><span>Local focus in Dhaka and Gazipur areas.</span></li>
                </ul>
                {address ? (
                  <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">Office</p>
                    <p className="mt-1">{address}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
