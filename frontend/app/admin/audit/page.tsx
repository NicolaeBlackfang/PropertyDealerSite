import Link from "next/link";
import { requireAdmin } from "@backend/server/auth";
import { auditEvents, readAudit } from "@backend/server/audit";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(value));
  } catch {
    return value || "—";
  }
}

export default function AuditPage({ searchParams }: { searchParams: { q?: string; event?: string } }) {
  requireAdmin();
  const q = String(searchParams.q || "").slice(0, 120);
  const event = String(searchParams.event || "").slice(0, 80);
  const entries = readAudit({ limit: 200, event, search: q });
  const events = auditEvents();

  return (
    <main className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Configuration</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">Audit viewer</h1>
        <p className="mt-1 text-sm text-slate-500">Review local auth, listing, inquiry, and notification events.</p>
      </div>

      <form action="/admin/audit" method="get" className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)_auto]">
        <div>
          <label className="label" htmlFor="audit-q">Search</label>
          <input id="audit-q" name="q" defaultValue={q} className="field" placeholder="Email, slug, inquiry id…" />
        </div>
        <div>
          <label className="label" htmlFor="audit-event">Event</label>
          <select id="audit-event" name="event" defaultValue={event} className="field">
            <option value="">All events</option>
            {events.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary">Filter</button>
          <Link href="/admin/audit" className="btn-outline">Clear</Link>
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">{entries.length} events</h2>
          <p className="text-xs text-slate-500">Newest first · local audit.log · last 200 matches</p>
        </div>
        {entries.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry, index) => (
                  <tr key={`${entry.ts}-${index}`} className="align-top hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">{formatDate(entry.ts)}</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-md bg-teal-50 px-2 py-1 font-medium text-brand">{entry.event}</span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">
                      <pre className="max-w-[720px] whitespace-pre-wrap break-all">{JSON.stringify(entry.details, null, 2)}</pre>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-slate-500">No matching audit events.</p>
        )}
      </section>
    </main>
  );
}
