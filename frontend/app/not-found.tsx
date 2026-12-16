import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { loadSettings } from "@backend/server/data";

export default function NotFound() {
  const settings = loadSettings();
  return (
    <>
      <SiteHeader settings={settings} />
      <main id="main" className="section-y">
        <div className="container-page text-center">
          <p className="eyebrow">404</p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-slate-900 md:text-5xl">Page not found</h1>
          <p className="mx-auto mt-4 max-w-md text-slate-600">The page you’re looking for doesn’t exist or may have been moved.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-primary">Go home</Link>
            <Link href="/properties" className="btn-outline">Browse properties</Link>
          </div>
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
