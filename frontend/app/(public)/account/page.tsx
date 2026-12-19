import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CompareBar } from "@/components/site/CompareBar";
import { PropertyCard } from "@/components/site/PropertyCard";
import { RecentlyViewed } from "@/components/site/RecentlyViewed";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { InquiryThreads } from "@/components/account/InquiryThreads";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";
import { PrivacyControls } from "@/components/account/PrivacyControls";
import { AccountTabs } from "@/components/account/AccountTabs";
import { SavedSearchesList } from "@/components/account/SavedSearchesList";
import { inquiryDeleteAfter, loadProperties, loadSettings, loadUserInquiries } from "@backend/server/data";
import { getFavorites } from "@backend/server/favorites";
import { getLang } from "@backend/server/language";
import { listSavedSearches } from "@backend/server/savedSearches";
import { getCurrentUser } from "@backend/server/users";
import { t } from "@shared/i18n";

export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";

function formatDate(value: string, lang: "en" | "bn") {
  try {
    return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
  } catch {
    return value;
  }
}

export default async function AccountPage(props: { searchParams?: Promise<{ tab?: string }> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=%2Faccount");

  const settings = loadSettings();
  const lang = await getLang();
  const tr = (key: string, vars?: Record<string, string | number>) => t(lang, key, vars);
  const inquiries = loadUserInquiries(user.id, user.email);
  const properties = loadProperties().filter((p) => p.status !== "hidden");
  const propertyBySlug = new Map(properties.map((p) => [p.slug, p]));
  const favoriteSlugs = getFavorites(user.id);
  const saved = favoriteSlugs.map((slug) => propertyBySlug.get(slug)).filter(Boolean) as typeof properties;
  const savedSearches = listSavedSearches(user.id);
  const unreadCount = inquiries.reduce((total, i) => total + (i.unreadForCustomer || 0), 0);
  const initial = (user.name || user.email || "?").trim().charAt(0).toUpperCase();
  const threads = inquiries.map((inquiry) => {
    const property = inquiry.propertySlug ? propertyBySlug.get(inquiry.propertySlug) : null;
    return {
      id: inquiry.id,
      status: inquiry.status || "new",
      createdAt: inquiry.createdAt,
      propertyTitle: property ? property.title : inquiry.propertySlug ? `Property: ${inquiry.propertySlug}` : "General inquiry",
      propertySlug: inquiry.propertySlug || null,
      messages: inquiry.messages || [],
      unreadForCustomer: inquiry.unreadForCustomer || 0,
      adminDeletedAt: inquiry.adminDeletedAt || null,
      deleteAfter: inquiryDeleteAfter(inquiry),
    };
  });
  const initialTab = searchParams?.tab === "settings" ? "settings" : "dealing";

  const dealingContent = (
    <div className="space-y-10">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{tr("favorites.count")}</p>
            <h2 className="section-title mt-2 !text-2xl md:!text-3xl">{tr("account.saved")} <span className="text-brand">({saved.length})</span></h2>
          </div>
          <Link href="/properties" className="text-sm font-medium text-brand hover:text-brand-dark">{tr("common.browseProperties")} &rarr;</Link>
        </div>
        {saved.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((p) => (
              <PropertyCard key={p.id} property={p} favorite signedIn lang={lang} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">{tr("account.savedEmpty")}</p>
            <Link href="/properties" className="btn-outline mt-5 inline-flex">{tr("common.browseProperties")}</Link>
          </div>
        )}
      </section>

      <SavedSearchesList initial={savedSearches} lang={lang} />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{tr("recent.eyebrow")}</p>
            <h2 className="section-title mt-2 !text-2xl md:!text-3xl">{tr("recent.title")}</h2>
          </div>
        </div>
        <div className="mt-6">
          <RecentlyViewed properties={properties} lang={lang} />
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{tr("recent.eyebrow")}</p>
            <h2 className="section-title mt-2 !text-2xl md:!text-3xl">{tr("account.yourInquiries")}</h2>
          </div>
          <Link href="/contact" className="text-sm font-medium text-brand hover:text-brand-dark">{tr("common.sendInquiry")} &rarr;</Link>
        </div>
        <div className="mt-6">
          <InquiryThreads threads={threads} />
        </div>
      </section>

      <section className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">{tr("account.needHelp")}</h2>
        <p className="mt-1 text-sm text-slate-600">Talk to our team about a property, price, or site visit.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {String(settings.phone || "").trim() ? <a href={`tel:${String(settings.phone).trim()}`} className="btn-outline">{tr("common.call")} {String(settings.phone).trim()}</a> : null}
          <Link href="/contact" className="btn-primary">{tr("nav.contact")}</Link>
        </div>
      </section>
    </div>
  );

  const settingsContent = (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">{tr("account.accountDetails")}</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Name</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{user.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Email</dt>
            <dd className="mt-0.5 break-all font-medium text-slate-900">{user.email}</dd>
          </div>
          {user.phone ? (
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Phone</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{user.phone}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{tr("account.memberSince")}</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{formatDate(user.createdAt, lang)}</dd>
          </div>
        </dl>
        <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">
          {tr("account.verifiedNote")}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">{tr("account.passwordTitle")}</h2>
        <p className="mt-1 text-xs text-slate-500">{tr("account.passwordHint")}</p>
        <div className="mt-4">
          <ChangePasswordForm />
        </div>
      </section>

      <PrivacyControls />
    </div>
  );

  return (
    <>
      <SiteHeader settings={settings} user={user} lang={lang} />
      <main id="main" className="bg-slate-50">
        <section className="relative overflow-hidden bg-slate-950 py-12 text-white md:py-16">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(20,184,166,0.3),_transparent_40%),radial-gradient(circle_at_bottom_left,_rgba(15,118,110,0.35),_transparent_45%)]" />
          <div className="container-page relative">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-4">
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-brand font-display text-2xl font-semibold text-white shadow-lg shadow-teal-900/40">
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">{tr("account.title")}</p>
                  <h1 className="mt-1 truncate font-display text-3xl font-semibold md:text-4xl">{user.name}</h1>
                  <p className="mt-1 truncate text-sm text-slate-300">{user.email}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/properties" className="btn-primary">{tr("common.browseProperties")}</Link>
                <Link href="/compare" className="btn-outline-light">{tr("account.compare")}</Link>
                <SignOutButton className="btn-outline-light" />
              </div>
            </div>

            <dl className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { label: tr("account.totalInquiries"), value: inquiries.length },
                { label: tr("account.unreadReplies"), value: unreadCount },
                { label: tr("account.memberSince"), value: formatDate(user.createdAt, lang) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{stat.label}</dt>
                  <dd className="mt-2 font-display text-2xl font-semibold text-white">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <AccountTabs
          initialTab={initialTab}
          labels={{
            dealing: tr("account.tabDealing"),
            settings: tr("account.tabSettings"),
            dealingHint: tr("account.dealingHint"),
            settingsHint: tr("account.settingsHint"),
          }}
          dealing={dealingContent}
          settings={settingsContent}
        />
      </main>
      <CompareBar properties={properties} lang={lang} />
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
