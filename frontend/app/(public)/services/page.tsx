import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { loadSettings } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";
import { getLang } from "@backend/server/language";
import { whatsappLink } from "@shared/format";
import Link from "next/link";

export const metadata = { title: "Services" };

export default function ServicesPage() {
  const settings = loadSettings();
  const user = getCurrentUser();
  const lang = getLang();
  const services = settings.services || [];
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
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {services.map((s, i) => (
                <div key={i} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-sm font-semibold text-brand">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="mt-5 text-xl font-semibold text-slate-900">{s.title}</h2>
                  <p className="mt-3 leading-relaxed text-slate-600">{s.description}</p>
                </div>
              ))}
            </div>
            <div className="mt-12 rounded-3xl bg-slate-900 p-8 text-white md:flex md:items-center md:justify-between md:gap-8 md:p-10">
              <div>
                <h2 className="font-display text-2xl font-semibold md:text-3xl">Not sure where to start?</h2>
                <p className="mt-2 max-w-xl text-slate-300">Tell us what you need and we’ll point you in the right direction.</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3 md:mt-0">
                <a href={whatsappLink(settings.whatsappNumber, "Hello, I need help with a property service.")} target="_blank" rel="noopener" className="btn-primary">WhatsApp us</a>
                <Link href="/contact" className="btn-outline-light">Contact page</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
