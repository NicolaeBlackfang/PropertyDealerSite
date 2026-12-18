import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { loadSettings } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";
import { getLang } from "@backend/server/language";
import { whatsappLink } from "@shared/format";
import Link from "next/link";

export const metadata = { title: "Services" };

export default async function ServicesPage() {
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  const services = (settings.services || []).filter((s) => s?.title && s?.description);
  const emptyWhatsapp = whatsappLink(settings.whatsappNumber, "Hello, I would like to know about your services.");
  const ctaWhatsapp = whatsappLink(settings.whatsappNumber, "Hello, I need help with a property service.");
  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main">
        <section className="section-y">
          <div className="container-page">
            <div className="max-w-3xl">
              <p className="eyebrow">Our services</p>
              <h1 className="section-title mt-2">Property help, made simple</h1>
              <p className="mt-3 text-slate-600">We support buyers, sellers, landlords, and tenants with clear guidance and local market knowledge.</p>
            </div>

            {services.length > 0 ? (
              <div className="mt-10 grid gap-6 md:grid-cols-2">
                {services.map((s, i) => (
                  <div key={i} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-sm font-semibold text-brand">{String(i + 1).padStart(2, "0")}</span>
                    <h2 className="mt-5 text-xl font-semibold text-slate-900">{s.title}</h2>
                    <p className="mt-3 leading-relaxed text-slate-600">{s.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center sm:p-12">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                  <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 5h6m-7 4h8m-9 4h10M7 3h10a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2V5a2 2 0 0 1 2-2Z" />
                  </svg>
                </div>
                <h2 className="mt-5 text-xl font-semibold text-slate-900">Services are being updated</h2>
                <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                  We’re preparing our service list. In the meantime, tell us what you need and we’ll guide you personally.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Link href="/contact" className="btn-primary">Contact us</Link>
                  {emptyWhatsapp ? <a href={emptyWhatsapp} target="_blank" rel="noopener" className="btn-outline">WhatsApp</a> : null}
                </div>
              </div>
            )}

            <div className="mt-12 rounded-3xl bg-slate-900 p-8 text-white md:flex md:items-center md:justify-between md:gap-8 md:p-10">
              <div>
                <h2 className="font-display text-2xl font-semibold md:text-3xl">Not sure where to start?</h2>
                <p className="mt-2 max-w-xl text-slate-300">Tell us what you need and we’ll point you in the right direction.</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3 md:mt-0">
                {ctaWhatsapp ? <a href={ctaWhatsapp} target="_blank" rel="noopener" className="btn-primary">WhatsApp us</a> : null}
                <Link href="/contact" className={ctaWhatsapp ? "btn-outline-light" : "btn-primary"}>Contact page</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
