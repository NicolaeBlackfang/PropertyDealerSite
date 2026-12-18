import Link from "next/link";
import { requireAdmin } from "@backend/server/auth";
import { loadAdminInquiries, loadProperties, loadSettings, propertyForView } from "@backend/server/data";
import { countFavorites } from "@backend/server/favorites";
import { listNotifications } from "@backend/server/notifications";
import { readAudit } from "@backend/server/audit";
import { topViewed } from "@backend/server/views";
import { coverImage, formatPrice } from "@shared/format";

function relativeTime(iso?: string) {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    new: "bg-amber-50 text-amber-700 ring-amber-200",
    contacted: "bg-sky-50 text-sky-700 ring-sky-200",
    closed: "bg-slate-100 text-slate-600 ring-slate-200",
    available: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    sold: "bg-rose-50 text-rose-700 ring-rose-200",
    rented: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    hidden: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${styles[status] || styles.closed}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}

function StatIcon({ name, className }: { name: string; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", viewBox: "0 0 24 24", "aria-hidden": true, className: className || "h-5 w-5" };
  if (name === "home")
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" />
      </svg>
    );
  if (name === "check")
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m5 13 4 4L19 7" />
      </svg>
    );
  if (name === "chat")
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h8M8 14h5m-9 6 3.5-3.5H19a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12Z" />
      </svg>
    );
  return (
    <svg {...common}>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 3v3m0 12v3M3 12h3m12 0h3M6.3 6.3l2.1 2.1m7.2 7.2 2.1 2.1M6.3 17.7l2.1-2.1m7.2-7.2 2.1-2.1" />
      <circle cx="12" cy="12" r="3" strokeWidth="1.8" />
    </svg>
  );
}

export default async function DashboardPage() {
  await requireAdmin();
  const properties = loadProperties().map(propertyForView);
  const settings = loadSettings();
  const inquiries = loadAdminInquiries()
    .map((i: any) => ({ status: "new", ...i }))
    .sort((a: any, b: any) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  const available = properties.filter((p) => p.status === "available").length;
  const newInquiries = inquiries.filter((i: any) => i.status === "new").length;
  const recentInquiries = inquiries.slice(0, 5);
  const recentListings = [...properties].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 4);
  const total = Math.max(properties.length, 1);

  const stats = [
    { label: "Total listings", value: properties.length, hint: `${available} available`, href: "/admin/listings", icon: "home", tone: "from-teal-500/15 to-teal-500/5 text-teal-700 ring-teal-200" },
    { label: "Available now", value: available, hint: `${properties.length - available} off market`, href: "/admin/listings", icon: "check", tone: "from-emerald-500/15 to-emerald-500/5 text-emerald-700 ring-emerald-200" },
    { label: "Inquiries", value: inquiries.length, hint: `${newInquiries} waiting`, href: "/admin/inquiries", icon: "chat", tone: "from-sky-500/15 to-sky-500/5 text-sky-700 ring-sky-200" },
    { label: "New inquiries", value: newInquiries, hint: "Needs follow-up", href: "/admin/inquiries", icon: "spark", tone: "from-amber-500/15 to-amber-500/5 text-amber-700 ring-amber-200" },
  ];

  const portfolio = [
    { label: "Available", value: properties.filter((p) => p.status === "available").length, bar: "bg-emerald-500" },
    { label: "Sold", value: properties.filter((p) => p.status === "sold").length, bar: "bg-rose-500" },
    { label: "Rented", value: properties.filter((p) => p.status === "rented").length, bar: "bg-indigo-500" },
    { label: "Hidden", value: properties.filter((p) => p.status === "hidden").length, bar: "bg-slate-400" },
  ];

  const inquiryBySlug = new Map<string, number>();
  for (const inquiry of inquiries) {
    if (!inquiry.propertySlug) continue;
    inquiryBySlug.set(inquiry.propertySlug, (inquiryBySlug.get(inquiry.propertySlug) || 0) + 1);
  }
  const popular = properties
    .map((property) => ({
      property,
      inquiries: inquiryBySlug.get(property.slug) || 0,
      views: Number(property.viewCount || 0),
    }))
    .sort((a, b) => b.inquiries - a.inquiries || b.views - a.views || b.property.id - a.property.id)
    .slice(0, 5);
  const engaged = inquiries.filter((i: any) => i.status !== "new").length;
  const responseRate = inquiries.length ? Math.round((engaged / inquiries.length) * 100) : 0;
  const savedCount = countFavorites();
  const totalViews = topViewed(500).reduce((sum, [, count]) => sum + count, 0);
  const notifications = listNotifications(6);
  const auditEntries = readAudit({ limit: 6 });

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <main className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-slate-950 px-5 py-6 text-white shadow-sm sm:px-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-300/80">{settings.siteName}</p>
            <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Welcome back 👋</h1>
            <p className="mt-2 max-w-xl text-sm text-slate-300">
              {today}. You have <span className="font-semibold text-white">{newInquiries} new {newInquiries === 1 ? "inquiry" : "inquiries"}</span> to follow up on.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/admin/listings/new" className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-300">
              + Add listing
            </Link>
            <Link href="/admin/inquiries" className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/20 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10">
              Review inquiries
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">{s.label}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{s.value}</p>
              </div>
              <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ring-1 ring-inset ${s.tone}`}>
                <StatIcon name={s.icon} />
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500">{s.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Recent inquiries</h2>
              <p className="text-xs text-slate-500">Latest messages from the website</p>
            </div>
            <Link href="/admin/inquiries" className="text-sm font-medium text-brand hover:text-brand-dark">View all →</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {recentInquiries.length ? (
              recentInquiries.map((i: any) => (
                <li key={i.id} className="flex items-start gap-3 px-5 py-4 transition hover:bg-slate-50/70">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 text-sm font-semibold text-slate-600">
                    {String(i.name || "?").trim().charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-semibold text-slate-900">{i.name}</p>
                      <span className="text-xs text-slate-400">·</span>
                      <p className="text-xs text-slate-500">{relativeTime(i.createdAt)}</p>
                      <StatusBadge status={i.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{i.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {i.phone}
                      {i.email ? ` · ${i.email}` : ""}
                      {i.propertySlug ? ` · ${i.propertySlug}` : ""}
                    </p>
                  </div>
                </li>
              ))
            ) : (
              <li className="px-5 py-10 text-center text-sm text-slate-500">No inquiries yet. They will appear here as they arrive.</li>
            )}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900">Portfolio mix</h2>
            <p className="text-xs text-slate-500">{properties.length} listings tracked</p>
            <div className="mt-4 space-y-3.5">
              {portfolio.map((row) => (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">{row.label}</span>
                    <span className="text-slate-500">{row.value}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${Math.round((row.value / total) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900">Quick actions</h2>
            <div className="mt-3 grid gap-2">
              {[
                { href: "/admin/listings/new", label: "Add a new listing" },
                { href: "/admin/inquiries", label: "Follow up on inquiries" },
                { href: "/admin/settings", label: "Edit site settings" },
                { href: "/", label: "Open public website" },
              ].map((a) => (
                <Link key={a.href} href={a.href} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:border-brand/40 hover:bg-brand/5 hover:text-brand-dark">
                  {a.label}
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900">Lead pipeline</h2>
              <p className="text-xs text-slate-500">Where inquiries stand right now</p>
            </div>
            <Link href="/admin/inquiries" className="text-sm font-medium text-brand hover:text-brand-dark">Open →</Link>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "New", value: inquiries.filter((i: any) => i.status === "new").length, tone: "text-amber-700 bg-amber-50" },
              { label: "Contacted", value: inquiries.filter((i: any) => i.status === "contacted").length, tone: "text-sky-700 bg-sky-50" },
              { label: "Closed", value: inquiries.filter((i: any) => i.status === "closed").length, tone: "text-slate-700 bg-slate-100" },
            ].map((row) => (
              <div key={row.label} className={`rounded-xl p-3 ${row.tone}`}>
                <p className="text-xs font-medium uppercase tracking-wide opacity-80">{row.label}</p>
                <p className="mt-1 text-2xl font-semibold">{row.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Leads with a reply</span>
              <span>{responseRate}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-teal-500" style={{ width: `${responseRate}%` }} />
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Saved by visitors</p>
              <p className="mt-1 text-xl font-semibold text-slate-900">{savedCount}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Property views</p>
              <p className="mt-1 text-xl font-semibold text-slate-900">{totalViews}</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900">Most engaging listings</h2>
              <p className="text-xs text-slate-500">Ranked by inquiries, then page views</p>
            </div>
            <Link href="/admin/listings" className="text-sm font-medium text-brand hover:text-brand-dark">Manage →</Link>
          </div>
          <div className="mt-4 space-y-3">
            {popular.length ? (
              popular.map(({ property, inquiries: count, views }, index) => (
                <Link
                  key={property.id}
                  href={`/admin/listings/${property.id}/edit`}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 transition hover:border-brand/30 hover:bg-white"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-900 text-xs font-bold text-white">{index + 1}</span>
                  <img src={coverImage(property.images)} alt="" className="h-11 w-14 shrink-0 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{property.title}</span>
                    <span className="block truncate text-xs text-slate-500">{property.location}</span>
                  </span>
                  <span className="text-right text-xs text-slate-500">
                    <span className="block font-semibold text-brand">{count} inquiries</span>
                    <span>{views} views</span>
                  </span>
                </Link>
              ))
            ) : (
              <p className="py-6 text-center text-sm text-slate-500">No listings yet.</p>
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Notification outbox</h2>
              <p className="text-xs text-slate-500">Queued email/WhatsApp messages from inquiries and replies</p>
            </div>
            <Link href="/admin/notifications" className="text-sm font-medium text-brand hover:text-brand-dark">View all →</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {notifications.length ? (
              notifications.map((item) => (
                <li key={item.id} className="flex items-start gap-3 px-5 py-3">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.status === "sent" ? "bg-emerald-500" : item.status === "failed" ? "bg-rose-500" : "bg-amber-400"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{item.subject}</p>
                    <p className="truncate text-xs text-slate-500">{item.channel} → {item.to || "team"} · {item.status}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{relativeTime(item.createdAt)}</span>
                </li>
              ))
            ) : (
              <li className="px-5 py-8 text-center text-sm text-slate-500">No notifications queued yet.</li>
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Recent activity</h2>
              <p className="text-xs text-slate-500">Latest audited admin/auth events</p>
            </div>
            <Link href="/admin/audit" className="text-sm font-medium text-brand hover:text-brand-dark">Audit viewer →</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {auditEntries.length ? (
              auditEntries.map((entry, index) => (
                <li key={`${entry.ts}-${index}`} className="flex items-start gap-3 px-5 py-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-500" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{entry.event}</p>
                    <p className="truncate text-xs text-slate-500">{JSON.stringify(entry.details)}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{relativeTime(entry.ts)}</span>
                </li>
              ))
            ) : (
              <li className="px-5 py-8 text-center text-sm text-slate-500">No audit events yet.</li>
            )}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">Latest listings</h2>
            <p className="text-xs text-slate-500">Recently added or updated properties</p>
          </div>
          <Link href="/admin/listings" className="text-sm font-medium text-brand hover:text-brand-dark">Manage listings →</Link>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
          {recentListings.length ? (
            recentListings.map((p) => (
              <Link key={p.id} href={`/admin/listings/${p.id}/edit`} className="group overflow-hidden rounded-xl border border-slate-200 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="relative h-28 overflow-hidden bg-slate-100">
                  <img src={coverImage(p.images)} alt={p.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  <span className="absolute left-2 top-2">
                    <StatusBadge status={p.status || "available"} />
                  </span>
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-slate-900">{p.title}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{p.location}</p>
                  <p className="mt-1.5 text-sm font-semibold text-brand">{formatPrice(p.price, p.purpose)}</p>
                </div>
              </Link>
            ))
          ) : (
            <p className="col-span-full py-6 text-center text-sm text-slate-500">No listings yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}
