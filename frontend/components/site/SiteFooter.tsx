import Link from "next/link";
import type { Lang, Settings } from "@shared/types";
import { whatsappLink } from "@shared/format";
import { t } from "@shared/i18n";

export function SiteFooter({ settings, lang = "en" }: { settings: Settings; lang?: Lang }) {
  const tr = (key: string) => t(lang, key);
  const phone = String(settings.phone || "").trim();
  const email = String(settings.email || "").trim();
  const address = String(settings.address || "").trim();
  const whatsapp = whatsappLink(settings.whatsappNumber, "Hello, I would like to know more.");
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-500 text-sm font-bold text-white">PD</span>
            <p className="font-display text-xl font-semibold text-white">{settings.siteName}</p>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">{settings.tagline}</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">{tr("footer.quickLinks")}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link className="text-slate-400 hover:text-white" href="/properties">{tr("nav.properties")}</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/services">{tr("nav.services")}</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/about">{tr("nav.about")}</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/contact">{tr("nav.contact")}</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/account">{tr("common.myAccount")}</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/compare">{tr("compare.title")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">{tr("footer.contact")}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {phone ? <li><a className="break-all text-slate-400 hover:text-white" href={`tel:${phone}`}>{phone}</a></li> : null}
            {email ? <li><a className="break-all text-slate-400 hover:text-white" href={`mailto:${email}`}>{email}</a></li> : null}
            {address ? <li className="text-slate-400">{address}</li> : null}
            {!phone && !email && !address ? <li className="text-slate-400">Use the contact page to send an inquiry.</li> : null}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">{tr("footer.office")}</h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">Looking to buy, sell, or rent? Talk to our team for trusted local guidance.</p>
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noopener" className="mt-5 inline-flex text-sm font-medium text-teal-300 hover:text-teal-200">{tr("common.whatsapp")} &rarr;</a>
          ) : (
            <Link href="/contact" className="mt-5 inline-flex text-sm font-medium text-teal-300 hover:text-teal-200">{tr("nav.contact")} &rarr;</Link>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <Link className="hover:text-white" href="/privacy">Privacy policy</Link>
            <Link className="hover:text-white" href="/terms">Terms of use</Link>
            <span>Built for trust and clarity.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
