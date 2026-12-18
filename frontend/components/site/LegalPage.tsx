import Link from "next/link";
import type { Lang, Settings } from "@shared/types";
import type { PublicUser } from "@shared/types";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function LegalPage({
  title,
  intro,
  text,
  settings,
  user,
  lang,
  otherHref,
  otherLabel,
}: {
  title: string;
  intro: string;
  text: string;
  settings: Settings;
  user: PublicUser | null;
  lang: Lang;
  otherHref: string;
  otherLabel: string;
}) {
  const paragraphs = String(text || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main">
        <section className="section-y">
          <div className="container-page">
            <div className="max-w-3xl">
              <p className="eyebrow">Legal</p>
              <h1 className="section-title mt-2">{title}</h1>
              <p className="mt-3 text-slate-600">{intro}</p>
            </div>
            <div className="mt-8 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              {paragraphs.length ? (
                <div className="space-y-6">
                  {paragraphs.map((paragraph, index) => {
                    const isHeading = paragraph.length < 60 && !/[.!?]$/.test(paragraph);
                    return isHeading ? (
                      <h2 key={index} className="text-lg font-semibold text-slate-900">{paragraph}</h2>
                    ) : (
                      <p key={index} className="text-sm leading-relaxed text-slate-700">{paragraph}</p>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-600">This document has not been published yet.</p>
              )}
              <p className="mt-8 border-t border-slate-100 pt-5 text-sm text-slate-600">
                See also: <Link href={otherHref} className="font-medium text-brand hover:text-brand-dark">{otherLabel}</Link>
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
