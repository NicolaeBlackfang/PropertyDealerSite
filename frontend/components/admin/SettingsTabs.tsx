"use client";

import { useState } from "react";
import type { Settings } from "@shared/types";
import { saveSettingsAction } from "@/app/admin/actions";

const TABS = [
  { key: "site", label: "Branding", hint: "Site name, tagline, hero" },
  { key: "contact", label: "Contact", hint: "Phone, email, address" },
  { key: "about", label: "About page", hint: "Story and description" },
  { key: "services", label: "Services", hint: "Up to six service cards" },
  { key: "legal", label: "Legal", hint: "Privacy and terms" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function TabIcon({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", viewBox: "0 0 24 24", "aria-hidden": true, className: "h-[18px] w-[18px]" };
  if (name === "contact")
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h2L10 7l-2 1.5a12 12 0 0 0 5.5 5.5L15 12l4 1.5v2A2.5 2.5 0 0 1 16.5 18 13.5 13.5 0 0 1 3 4.5" />
      </svg>
    );
  if (name === "about")
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Zm10-2v6h6M8 13h8M8 17h5" />
      </svg>
    );
  if (name === "services")
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 5h7v6H4V5Zm9 0h7v6h-7V5ZM4 14h7v5H4v-5Zm9 0h7v5h-7v-5Z" />
      </svg>
    );
  return (
    <svg {...common}>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m12 3 2.4 5.2 5.6.7-4.2 3.9 1.1 5.6L12 15.8 7.1 18.4l1.1-5.6L4 8.9l5.6-.7L12 3Z" />
    </svg>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-slate-500">{description}</p> : null}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

export function SettingsTabs({ settings, csrf }: { settings: Settings; csrf: string }) {
  const [tab, setTab] = useState<TabKey>("site");
  const services = [...(settings.services || []), { title: "", description: "" }, { title: "", description: "" }, { title: "", description: "" }].slice(0, 6);
  const filled = (settings.services || []).filter((s) => s.title && s.description).length;

  return (
    <form action={saveSettingsAction} className="space-y-5">
      <input type="hidden" name="csrf" value={csrf} />
      <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6">
        <aside className="mb-4 lg:mb-0">
          <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm lg:flex-col lg:overflow-visible">
            {TABS.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`flex min-w-[150px] items-center gap-3 rounded-xl px-3 py-2.5 text-left transition lg:min-w-0 ${
                    active ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                  }`}
                  aria-pressed={active}
                >
                  <span className={active ? "text-teal-300" : "text-slate-400"}>
                    <TabIcon name={t.key} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{t.label}</span>
                    <span className={`hidden truncate text-[11px] lg:block ${active ? "text-slate-400" : "text-slate-400"}`}>{t.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 hidden rounded-2xl border border-teal-200 bg-teal-50/60 p-4 lg:block">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">Tip</p>
            <p className="mt-1 text-xs leading-relaxed text-teal-800/80">
              Changes apply to the public website immediately after saving. Empty service slots are ignored.
            </p>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          <div className={tab === "site" ? "space-y-5" : "hidden"}>
            <Section title="Branding" description="How the site introduces itself to visitors.">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="label" htmlFor="siteName">Site name</label>
                  <input id="siteName" name="siteName" className="field" defaultValue={settings.siteName} />
                </div>
                <div>
                  <label className="label" htmlFor="siteUrl">Site URL</label>
                  <input id="siteUrl" name="siteUrl" className="field" defaultValue={settings.siteUrl} />
                </div>
                <div className="md:col-span-2">
                  <label className="label" htmlFor="tagline">Tagline</label>
                  <input id="tagline" name="tagline" className="field" defaultValue={settings.tagline} />
                </div>
                <div className="md:col-span-2">
                  <label className="label" htmlFor="heroTitle">Hero title</label>
                  <input id="heroTitle" name="heroTitle" className="field" defaultValue={settings.heroTitle} />
                </div>
                <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Website logo</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    The global logo is a fixed brand asset (not a URL setting). Replace <code className="rounded bg-white px-1 py-0.5 text-[11px]">frontend/app/icon.svg</code> with your final logo file (recommended square SVG, e.g. 512×512) to update it across the site.
                  </p>
                </div>
              </div>
            </Section>
          </div>

          <div className={tab === "contact" ? "space-y-5" : "hidden"}>
            <Section title="Contact details" description="Optional business contact details shown in the header, footer, and contact page. Leave blank to hide the links. Do not enter a personal number or email here; they become public." >
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="label" htmlFor="phone">Phone</label>
                  <input id="phone" name="phone" className="field" defaultValue={settings.phone} />
                </div>
                <div>
                  <label className="label" htmlFor="whatsappNumber">WhatsApp number</label>
                  <input id="whatsappNumber" name="whatsappNumber" className="field" defaultValue={settings.whatsappNumber} />
                </div>
                <div>
                  <label className="label" htmlFor="email">Email</label>
                  <input id="email" name="email" type="email" className="field" defaultValue={settings.email} />
                </div>
                <div>
                  <label className="label" htmlFor="address">Address</label>
                  <input id="address" name="address" className="field" defaultValue={settings.address} />
                </div>
                <div className="md:col-span-2">
                  <label className="label" htmlFor="googleMapsEmbedUrl">Google Maps URL</label>
                  <input id="googleMapsEmbedUrl" name="googleMapsEmbedUrl" className="field" defaultValue={settings.googleMapsEmbedUrl} placeholder="Paste a Google Maps share link or embed code" />
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">Normal share links and full embed codes are converted to an embeddable map automatically.</p>
                </div>
              </div>
            </Section>
          </div>

          <div className={tab === "about" ? "space-y-5" : "hidden"}>
            <Section title="About page" description="Your story, approach, and what makes the agency different.">
              <label className="label" htmlFor="aboutText">About text</label>
              <textarea id="aboutText" name="aboutText" rows={12} className="field resize-y" defaultValue={settings.aboutText} />
              <p className="mt-2 text-xs text-slate-500">Plain text. Line breaks are preserved on the public page.</p>
            </Section>
          </div>

          <div className={tab === "services" ? "space-y-5" : "hidden"}>
            <Section title="Services" description={`${filled} of 6 service slots in use. Empty slots are hidden.`}>
              <div className="space-y-4">
                {services.map((svc, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                    <div className="flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-900 text-[11px] font-bold text-white">{i + 1}</span>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Service card</p>
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="label" htmlFor={`service_title_${i}`}>Title</label>
                        <input id={`service_title_${i}`} name={`service_title_${i}`} className="field" defaultValue={svc.title} placeholder="e.g. Property valuation" />
                      </div>
                      <div>
                        <label className="label" htmlFor={`service_desc_${i}`}>Description</label>
                        <input id={`service_desc_${i}`} name={`service_desc_${i}`} className="field" defaultValue={svc.description} placeholder="Short one-line summary" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          </div>

          <div className={tab === "legal" ? "space-y-5" : "hidden"}>
            <Section title="Legal pages" description="Shown at /privacy and /terms. Blank lines separate paragraphs.">
              <div className="space-y-5">
                <div>
                  <label className="label" htmlFor="privacyText">Privacy policy</label>
                  <textarea id="privacyText" name="privacyText" rows={14} className="field resize-y" defaultValue={settings.privacyText} />
                </div>
                <div>
                  <label className="label" htmlFor="termsText">Terms of use</label>
                  <textarea id="termsText" name="termsText" rows={14} className="field resize-y" defaultValue={settings.termsText} />
                </div>
              </div>
            </Section>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <p className="text-xs text-slate-500">Changes are saved to all tabs at once.</p>
            <button className="btn-primary" type="submit">Save settings</button>
          </div>
        </div>
      </div>
    </form>
  );
}
