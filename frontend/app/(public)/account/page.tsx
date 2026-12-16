import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { InquiryThreads } from "@/components/account/InquiryThreads";
import { inquiryDeleteAfter, loadProperties, loadSettings, loadUserInquiries } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";

export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function AccountPage() {
  const user = getCurrentUser();
  if (!user) redirect("/signin?next=%2Faccount");

  const settings = loadSettings();
  const inquiries = loadUserInquiries(user.id, user.email);
  const properties = loadProperties().filter((p) => p.status !== "hidden");
  const propertyBySlug = new Map(properties.map((p) => [p.slug, p]));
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

  return (
    <>
      <SiteHeader settings={settings} user={user} />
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
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">My account</p>
                  <h1 className="mt-1 truncate font-display text-3xl font-semibold md:text-4xl">{user.name}</h1>
                  <p className="mt-1 truncate text-sm text-slate-300">{user.email}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/properties" className="btn-primary">Browse properties</Link>
                <SignOutButton className="btn-outline-light" />
              </div>
            </div>

            <dl className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Total inquiries", value: inquiries.length },
                { label: "Unread replies", value: unreadCount },
                { label: "Member since", value: formatDate(user.createdAt) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{stat.label}</dt>
                  <dd className="mt-2 font-display text-2xl font-semibold text-white">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="section-y">
          <div className="container-page grid gap-8 lg:grid-cols-[1.6fr_.9fr]">
            <div>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Activity</p>
                  <h2 className="section-title mt-2 !text-2xl md:!text-3xl">Your inquiries</h2>
                </div>
                <Link href="/contact" className="text-sm font-medium text-brand hover:text-brand-dark">Send a new inquiry &rarr;</Link>
              </div>

              <div className="mt-6">
                <InquiryThreads threads={threads} />
              </div>
            </div>

            <aside className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Profile</h2>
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
                </dl>
                <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">
                  Your email was verified when you signed up. Contact us if you need to update your details.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Need help?</h2>
                <p className="mt-2 text-sm text-slate-600">Talk to our team about a property, price, or site visit.</p>
                <div className="mt-4 grid gap-3">
                  <a href={`tel:${settings.phone}`} className="btn-outline">Call {settings.phone}</a>
                  <Link href="/contact" className="btn-primary">Contact page</Link>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
