import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { loadSettings } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";
import { getLang } from "@backend/server/language";
import { whatsappLink } from "@shared/format";

export const metadata = { title: "About" };

export default async function AboutPage() {
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  const paragraphs = String(settings.aboutText || "").split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
  const phone = String(settings.phone || "").trim();
  const whatsapp = whatsappLink(settings.whatsappNumber, "Hello, I would like to know more about your services.");
  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main">
        <section className="section-y">
          <div className="container-page">
            <div className="grid gap-10 lg:grid-cols-[1.1fr_.9fr] lg:gap-14">
              <div>
                <p className="eyebrow">About us</p>
                <h1 className="section-title mt-2">A property partner you can trust</h1>
                <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-700">
                  {paragraphs.length ? paragraphs.map((p, i) => <p key={i}>{p}</p>) : <p>{settings.aboutText}</p>}
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  {phone ? <a href={`tel:${phone}`} className="btn-primary">Call us</a> : null}
                  {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener" className="btn-outline">WhatsApp</a> : null}
                  {!phone && !whatsapp ? <Link href="/contact" className="btn-primary">Send an inquiry</Link> : null}
                </div>
              </div>
              <div className="space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                  <p className="eyebrow">How we work</p>
                  <ul className="mt-5 space-y-4">
                    {["Understand your needs and budget", "Suggest suitable options clearly", "Support you through the process"].map((text, i) => (
                      <li key={i} className="flex gap-4">
                        <span className="mt-0.5 inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-brand">{i + 1}</span>
                        <span className="text-sm leading-relaxed text-slate-700">{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-slate-900 p-7 text-white">
                  <p className="text-sm font-medium text-teal-300">Local focus</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">We work across Dhaka and Gazipur, helping clients buy, sell, and rent with practical local guidance.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
