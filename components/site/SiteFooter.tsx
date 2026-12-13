import Link from "next/link";
import type { Settings } from "@/lib/shared/types";
import { whatsappLink } from "@/lib/shared/format";

export function SiteFooter({ settings }: { settings: Settings }) {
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
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">Quick links</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link className="text-slate-400 hover:text-white" href="/properties">Properties</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/services">Services</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/about">About us</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/contact">Contact</Link></li>
            <li><Link className="text-slate-400 hover:text-white" href="/account">My account</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">Contact</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li><a className="text-slate-400 hover:text-white" href={`tel:${settings.phone}`}>{settings.phone}</a></li>
            <li><a className="text-slate-400 hover:text-white" href={`mailto:${settings.email}`}>{settings.email}</a></li>
            <li className="text-slate-400">{settings.address}</li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white">Office</h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">Looking to buy, sell, or rent? Talk to our team for trusted local guidance.</p>
          <a href={whatsappLink(settings.whatsappNumber, "Hello, I would like to know more.")} target="_blank" rel="noopener" className="mt-5 inline-flex text-sm font-medium text-teal-300 hover:text-teal-200">WhatsApp us &rarr;</a>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          <p>Built for trust and clarity.</p>
        </div>
      </div>
    </footer>
  );
}
