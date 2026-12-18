import Link from "next/link";
import { requireAdmin } from "@backend/server/auth";
import { auditEvents, readAuditPage } from "@backend/server/audit";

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

export default async function AuditPage(
  props: { searchParams: Promise<{ q?: string; event?: string; page?: string }> }
) {
  const searchParams = await props.searchParams;
  await requireAdmin();
  const q = String(searchParams.q || "").slice(0, 120);
  const event = String(searchParams.event || "").slice(0, 80);
  const requestedPage = Number.parseInt(String(searchParams.page || "1"), 10);
  const result = readAuditPage({
    page: Number.isFinite(requestedPage) ? requestedPage : 1,
    pageSize: 25,
    event,
    search: q,
  });
  const entries = result.entries;
  const events = auditEvents();
  const pageHref = (target: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (event) params.set("event", event);
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return `/admin/audit${query ? `?${query}` : ""}`;
  };
  const first = result.total ? (result.page - 1) * result.pageSize + 1 : 0;
  const last = Math.min(result.page * result.pageSize, result.total);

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
          <h2 className="font-semibold text-slate-900">{result.total} matching events</h2>
          <p className="text-xs text-slate-500">Newest first · 25 events per page · local audit.log</p>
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
                      <pre className="max-w-full whitespace-pre-wrap break-all">{JSON.stringify(entry.details, null, 2)}</pre>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-slate-500">No matching audit events.</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-3 text-sm">
          <p className="text-xs text-slate-500">
            {result.total ? `Showing ${first}–${last} of ${result.total}` : "No events to show"}
            {" · "}Page {result.page} of {result.pageCount}
          </p>
          <div className="flex items-center gap-2">
            {result.page > 1 ? (
              <Link href={pageHref(result.page - 1)} className="btn-outline !px-3 !py-1.5 !text-xs">Previous</Link>
            ) : (
              <span className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-400">Previous</span>
            )}
            {result.page < result.pageCount ? (
              <Link href={pageHref(result.page + 1)} className="btn-outline !px-3 !py-1.5 !text-xs">Next</Link>
            ) : (
              <span className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-400">Next</span>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
