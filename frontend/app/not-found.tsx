import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { loadSettings } from "@backend/server/data";
import { getLang } from "@backend/server/language";
import { t } from "@shared/i18n";

export default async function NotFound() {
  const settings = loadSettings();
  const lang = await getLang();
  return (
    <>
      <SiteHeader settings={settings} lang={lang} />
      <main id="main" className="section-y">
        <div className="container-page text-center">
          <p className="eyebrow">404</p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-slate-900 md:text-5xl">{t(lang, "notFound.title")}</h1>
          <p className="mx-auto mt-4 max-w-md text-slate-600">{t(lang, "notFound.message")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-primary">{t(lang, "notFound.home")}</Link>
            <Link href="/properties" className="btn-outline">{t(lang, "common.browseProperties")}</Link>
          </div>
        </div>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
