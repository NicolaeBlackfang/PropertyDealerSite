import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { InquiryForm } from "@/components/site/InquiryForm";
import { loadSettings } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";
import { getLang } from "@backend/server/language";
import { whatsappLink } from "@shared/format";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  const phone = String(settings.phone || "").trim();
  const email = String(settings.email || "").trim();
  const address = String(settings.address || "").trim();
  const whatsapp = whatsappLink(settings.whatsappNumber, "Hello, I have a property inquiry.");
  const hasContact = Boolean(phone || email || address || whatsapp);
  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main">
        <section className="section-y">
          <div className="container-page">
            <div className="max-w-3xl">
              <p className="eyebrow">Contact us</p>
              <h1 className="section-title mt-2">Let's talk about your next property</h1>
              <p className="mt-3 text-slate-600">Send your requirements and we’ll get back to you. {hasContact ? "For a quick response, call or WhatsApp." : "We’ll reply in your account after you sign in."}</p>
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:gap-10">
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-900">Contact details</h2>
                  {hasContact ? (
                    <>
                      <ul className="mt-5 space-y-4 text-sm text-slate-700">
                        {phone ? <li><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Phone</p><a href={`tel:${phone}`} className="mt-1 block break-all font-medium text-slate-900 hover:text-brand">{phone}</a></li> : null}
                        {email ? <li><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Email</p><a href={`mailto:${email}`} className="mt-1 block break-all font-medium text-slate-900 hover:text-brand">{email}</a></li> : null}
                        {address ? <li><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Office</p><p className="mt-1 text-slate-700">{address}</p></li> : null}
                      </ul>
                      {phone || whatsapp ? (
                        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {phone ? <a href={`tel:${phone}`} className="btn-outline">Call now</a> : null}
                          {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener" className="btn-primary">WhatsApp</a> : null}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <p className="mt-4 text-sm leading-relaxed text-slate-600">
                      No public phone or email is configured. Use the inquiry form and we’ll respond through your account.
                    </p>
                  )}
                </div>
                <div className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-200">
                  <p className="text-sm font-medium text-slate-900">What to include</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">Your preferred area, budget, property type, and whether you want to buy or rent. This helps us respond with relevant options.</p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                <h2 className="text-xl font-semibold text-slate-900">Send an inquiry</h2>
                <p className="mt-1 text-sm text-slate-500">{hasContact ? "We usually respond by phone or WhatsApp." : "We’ll reply in your account."}</p>
                <div className="mt-6"><InquiryForm user={user} returnTo="/contact" /></div>
              </div>
            </div>

            {settings.googleMapsEmbedUrl ? (
              <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <iframe src={settings.googleMapsEmbedUrl} title="Office location" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full border-0 md:h-96" />
              </div>
            ) : null}
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
