import Link from "next/link";

export function AuthShell({
  eyebrow,
  title,
  description,
  points,
  footerNote,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
  footerNote?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-slate-50 section-y">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(15,118,110,0.12),_transparent_45%),radial-gradient(circle_at_bottom_right,_rgba(15,118,110,0.08),_transparent_40%)]" />
      <div className="container-page relative">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 lg:grid-cols-[1.02fr_.98fr]">
          <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:flex">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(20,184,166,0.35),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(15,118,110,0.4),_transparent_45%)]" />
            <div className="relative">
              <Link href="/" className="inline-flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-brand text-sm font-bold text-white shadow-lg shadow-teal-900/40">PD</span>
                <span className="font-display text-xl font-semibold">Property Dealer</span>
              </Link>
              <p className="mt-10 text-xs font-semibold uppercase tracking-[0.22em] text-teal-300">A more personal property search</p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight xl:text-4xl">One account. Every inquiry in one place.</h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
                Save time, keep your conversations organised, and get a faster response from our local team.
              </p>
            </div>
            <ul className="relative mt-10 space-y-4">
              {points.map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm text-slate-200">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-teal-300">
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="m5 13 4 4L19 7" />
                    </svg>
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="relative mt-10 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              <p className="font-medium text-white">Verified before you enquire</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">New accounts confirm their email with a one-time code, helping keep inquiries genuine.</p>
            </div>
          </div>

          <div className="p-6 sm:p-9 lg:p-10">
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-slate-900 sm:text-4xl">{title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{description}</p>
            <div className="mt-7">{children}</div>
            {footerNote ? <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">{footerNote}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
