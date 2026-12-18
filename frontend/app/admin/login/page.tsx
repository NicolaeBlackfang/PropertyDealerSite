import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@backend/server/auth";
import { loadAdminInquiries, loadProperties, loadSettings } from "@backend/server/data";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

function StatCard({ label, value, hint, icon, className }: { label: string; value: number; hint: string; icon: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm ${className || ""}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{label}</p>
        <span className="text-teal-300">{icon}</span>
      </div>
      <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
      <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
    </div>
  );
}

export default async function AdminLoginPage(props: { searchParams: Promise<{ error?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await getSession();
  if (session) redirect("/admin/dashboard");

  const settings = loadSettings();
  const properties = loadProperties();
  const inquiries = loadAdminInquiries();
  const available = properties.filter((p) => (p.status || "available") === "available").length;
  const newInquiries = inquiries.filter((i) => (i.status || "new") === "new").length;
  const year = new Date().getFullYear();

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950">
      <div className="pointer-events-none absolute -left-32 top-0 h-[28rem] w-[28rem] rounded-full bg-teal-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[26rem] w-[26rem] rounded-full bg-emerald-400/10 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative mx-auto grid min-h-screen w-full max-w-7xl lg:grid-cols-[1.05fr_1fr]">
        <section className="hidden flex-col justify-between px-10 py-10 text-white lg:flex xl:px-14 xl:py-12">
          <div className="login-fade-up">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 via-brand to-teal-800 text-xs font-bold text-white shadow-lg shadow-teal-900/50">
                PD
              </span>
              <div>
                <p className="font-display text-lg font-semibold leading-tight text-white">Admin Console</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">{settings.siteName}</p>
              </div>
              <span className="ml-2 inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-teal-300">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
                Staff access
              </span>
            </div>
          </div>

          <div className="max-w-xl py-10">
            <p className="login-fade-up text-[11px] font-semibold uppercase tracking-[0.22em] text-teal-300/90">Property dealer · control centre</p>
            <h1 className="login-fade-up login-fade-up-delay mt-4 font-display text-4xl font-semibold leading-[1.12] text-white xl:text-5xl">
              Your listings, leads, and settings — in one calm place.
            </h1>
            <p className="login-fade-up login-fade-up-delay mt-4 max-w-lg text-sm leading-relaxed text-slate-300">
              Sign in to publish properties, follow up on inquiries, and keep every detail of your website up to date.
            </p>

            <div className="login-fade-up login-fade-up-delay relative mt-9 grid max-w-md grid-cols-2 gap-3">
              <StatCard
                label="Available"
                value={available}
                hint={`${properties.length} listings total`}
                icon={
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" />
                  </svg>
                }
              />
              <StatCard
                label="New leads"
                value={newInquiries}
                hint={`${inquiries.length} inquiries received`}
                icon={
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h8M8 14h5m-9 6 3.5-3.5H19a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12Z" />
                  </svg>
                }
              />
              <div className="login-float absolute -right-8 -top-6 hidden rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs text-slate-300 shadow-xl backdrop-blur xl:flex xl:items-center xl:gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">✓</span>
                All systems operational
              </div>
            </div>

            <ul className="login-fade-up login-fade-up-delay mt-8 grid gap-2.5 text-sm text-slate-300 sm:grid-cols-2">
              {["Publish and edit listings", "Track inquiries by status", "Manage site content", "Secure staff-only access"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-teal-400/15 text-[10px] text-teal-300">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-slate-500">
            <p>© {year} {settings.siteName}. Internal use only.</p>
            <Link href="/" className="font-medium text-slate-400 transition hover:text-white">View public website ↗</Link>
          </div>
        </section>

        <section className="flex items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">
            <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-brand text-[11px] font-bold text-white">PD</span>
                <div>
                  <p className="font-display text-base font-semibold text-white">Admin Console</p>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500">{settings.siteName}</p>
                </div>
              </div>
              <Link href="/" className="text-xs font-medium text-slate-400 hover:text-white">Back to site ↗</Link>
            </div>

            <div className="login-fade-up rounded-3xl border border-white/10 bg-white p-6 shadow-2xl shadow-black/40 sm:p-8">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-50 to-slate-100 text-brand ring-1 ring-slate-200">
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" d="M12 3l7 3v5c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6l7-3Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" d="m9 12 2 2 4-4" />
                  </svg>
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Admin only</span>
              </div>

              <h2 className="mt-5 font-display text-2xl font-semibold text-slate-900 sm:text-3xl">Welcome back</h2>
              <p className="mt-1.5 text-sm text-slate-500">Sign in with your staff credentials to open the console.</p>

              <AdminLoginForm error={searchParams.error} />

              <div className="mt-6 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] text-slate-500">
                <svg className="h-4 w-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 8h.01M11 12h1v4h1M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z" />
                </svg>
                Sessions expire automatically after 12 hours. Contact the site owner if you need access.
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-slate-500">
              Not a staff member?{" "}
              <Link href="/" className="font-medium text-slate-300 underline-offset-4 hover:text-white hover:underline">
                Go to the public website
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
