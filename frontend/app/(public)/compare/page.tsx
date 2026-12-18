import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CompareBar } from "@/components/site/CompareBar";
import { CompareTable } from "@/components/site/CompareTable";
import { loadProperties, loadSettings, propertyForView } from "@backend/server/data";
import { getLang } from "@backend/server/language";
import { getCurrentUser } from "@backend/server/users";
import { t } from "@shared/i18n";

export const metadata = { title: "Compare properties" };
export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  const properties = loadProperties().filter((p) => p.status !== "hidden").map(propertyForView);

  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main" className="bg-slate-50">
        <section className="section-y">
          <div className="container-page">
            <div className="max-w-3xl">
              <p className="eyebrow">{t(lang, "common.browseProperties")}</p>
              <h1 className="section-title mt-2">{t(lang, "compare.title")}</h1>
              <p className="mt-3 text-slate-600">{t(lang, "compare.empty")}</p>
            </div>
            <div className="mt-8">
              <CompareTable properties={properties} lang={lang} />
            </div>
            <div className="mt-8">
              <Link href="/properties" className="btn-outline inline-flex">{t(lang, "common.browseProperties")} &rarr;</Link>
            </div>
          </div>
        </section>
      </main>
      <CompareBar properties={properties} lang={lang} />
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
