import { requireAdmin } from "@backend/server/auth";
import { listNotifications } from "@backend/server/notifications";
import { NOTIFICATION_WEBHOOK_URL } from "@backend/server/config";
import { ClearNotificationsButton, DeleteNotificationButton } from "@/components/admin/NotificationControls";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value || "—";
  }
}

const statusStyles: Record<string, string> = {
  queued: "bg-amber-50 text-amber-700 ring-amber-200",
  sent: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  failed: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default async function NotificationsPage(
  props: { searchParams: Promise<{ deleted?: string; cleared?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const admin = await requireAdmin();
  const notifications = listNotifications(200);

  return (
    <main className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Configuration</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">Notification outbox</h1>
        <p className="mt-1 text-sm text-slate-500">
          Local record of email and WhatsApp messages triggered by inquiries and replies.
        </p>
      </div>

      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-900">
        <p className="font-medium">Delivery mode: {NOTIFICATION_WEBHOOK_URL ? "webhook configured" : "local outbox only"}</p>
        <p className="mt-1 text-xs text-teal-800/80">
          {NOTIFICATION_WEBHOOK_URL
            ? "Messages are POSTed to NOTIFICATION_WEBHOOK_URL and their status is recorded here."
            : "Set NOTIFICATION_WEBHOOK_URL in frontend/.env to POST queued messages to an external provider. Without it, messages stay in the outbox."}
        </p>
      </div>

      {searchParams.deleted ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Notification deleted.</p>
      ) : null}
      {searchParams.cleared !== undefined ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Cleared {Number(searchParams.cleared) || 0} notification records.
        </p>
      ) : null}
      {searchParams.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{searchParams.error}</p>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">{notifications.length} messages</h2>
            <p className="text-xs text-slate-500">Newest first · last 200 records</p>
          </div>
          {notifications.length ? <ClearNotificationsButton csrf={admin.csrf} /> : null}
        </div>
        {notifications.length ? (
          <ul className="divide-y divide-slate-100">
            {notifications.map((item) => (
              <li key={item.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{item.subject}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusStyles[item.status] || statusStyles.queued}`}>
                    {item.status}
                  </span>
                  <span className="text-xs text-slate-400">· {item.channel} · {formatDate(item.createdAt)}</span>
                  <span className="ml-auto"><DeleteNotificationButton id={item.id} csrf={admin.csrf} /></span>
                </div>
                <p className="mt-1 text-xs text-slate-500">To: {item.to || "team"}{item.error ? ` · Error: ${item.error}` : ""}</p>
                <pre className="mt-2 max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 font-sans text-xs text-slate-600">{item.body}</pre>
                {item.meta?.link ? (
                  <a href={item.meta.link} target="_blank" rel="noopener" className="mt-2 inline-flex text-xs font-medium text-brand hover:underline">
                    Open WhatsApp link &rarr;
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-slate-500">No notifications yet. New inquiries and replies will appear here.</p>
        )}
      </section>
    </main>
  );
}
