import type { UserActivityEntry } from "@shared/types";

function friendlyEvent(event: string) {
  return event
    .replace(/^user\./, "")
    .replace(/[._]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatTime(value: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
}

function extraDetails(details: Record<string, unknown>) {
  return Object.entries(details || {})
    .filter(([key]) => !["ip", "email", "userId", "userAgent"].includes(key))
    .map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`)
    .join(" · ");
}

/** Admin-only renderer. Never mount this on a public/customer page. */
export function ActivityLogs({ entries, emptyText }: { entries: UserActivityEntry[]; emptyText: string }) {
  if (!entries.length) {
    return <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">{emptyText}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[480px] table-fixed text-left text-sm">
        <colgroup>
          <col className="w-[68%]" />
          <col className="w-[32%]" />
        </colgroup>
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 font-semibold">Event</th>
            <th className="px-4 py-3 font-semibold">Time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {entries.map((entry, index) => {
            const extra = extraDetails(entry.details);
            return (
              <tr key={`${entry.ts}-${index}`} className="align-top">
                <td className="px-4 py-3">
                  <span className="font-medium text-slate-900">{friendlyEvent(entry.event)}</span>
                  {extra ? <span className="mt-1 block break-words text-xs text-slate-500">{extra}</span> : null}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{formatTime(entry.ts)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
