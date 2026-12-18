import { requireAdmin } from "@backend/server/auth";
import { loadSettings } from "@backend/server/data";

export const metadata = { title: "Deployment" };

function present(value: unknown) {
  return Boolean(String(value || "").trim());
}

function display(value: unknown, fallback = "Not set") {
  const text = String(value || "").trim();
  return text || fallback;
}

/** Admin-only operational summary. Shows booleans/labels only, never secret values. */
export default async function DeploymentPage() {
  await requireAdmin();
  const env = process.env;
  const settings = loadSettings();
  const sessionSecretCustom = present(env.SESSION_SECRET) && !/^(dev-|change-me|demo|secret$)/i.test(String(env.SESSION_SECRET));
  const httpsConfigured = /^https:\/\//i.test(settings.siteUrl);
  const rows = [
    { label: "Runtime", value: display(env.NODE_ENV, "development"), good: true },
    { label: "Deployment ID", value: display(env.DEPLOYMENT_ID, "single-node-local"), good: true },
    { label: "Data region label", value: display(env.DATA_REGION, "local"), good: true },
    { label: "Public site URL", value: display(settings.siteUrl, "not configured"), good: httpsConfigured },
    { label: "Session secret", value: sessionSecretCustom ? "Custom value configured" : "Default/dev value — change before production", good: sessionSecretCustom },
    { label: "Admin password hash", value: present(env.ADMIN_PASSWORD_HASH) ? "Configured" : "Plain env password — use a hash in production", good: present(env.ADMIN_PASSWORD_HASH) },
    { label: "Shared database", value: present(env.DATABASE_URL) ? "Env set — adapter not wired yet (JSON files in use)" : "Not configured (JSON files in use)", good: false },
    { label: "Rate limiter", value: "In memory — one counter set per server process", good: false },
    { label: "Uploads", value: "Local disk (frontend/public/uploads)", good: false },
    { label: "Presence and logs", value: "Local JSON files (15-day user logs, 30-day audit)", good: false },
    { label: "Notification delivery", value: present(env.NOTIFICATION_WEBHOOK_URL) ? "Webhook configured" : "Local outbox", good: present(env.NOTIFICATION_WEBHOOK_URL) },
    { label: "Client IP trust mode", value: display(env.IP_TRUST_MODE, "none"), good: display(env.IP_TRUST_MODE, "none") !== "none" || env.NODE_ENV !== "production" },
    { label: "Public contact details", value: present(settings.phone) || present(settings.email) || present(settings.whatsappNumber) ? "Configured (shown on site)" : "Blank (no phone/email/WhatsApp shown)", good: true },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="eyebrow">Configuration</p>
        <h1 className="section-title mt-2">Deployment status</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Safe operational labels only. No secrets, user data, or request addresses are shown. This instance currently uses local JSON storage, so it is designed for one server.
        </p>
      </header>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Check</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.label} className="align-top">
                <td className="px-4 py-3 font-medium text-slate-800">{row.label}</td>
                <td className="px-4 py-3 text-slate-600">
                  <span className="inline-flex items-start gap-2">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${row.good ? "bg-emerald-500" : "bg-amber-500"}`} aria-hidden="true" />
                    <span className="break-words">{row.value}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm sm:p-6">
        <h2 className="font-semibold text-slate-900">Scaling beyond one server</h2>
        <p className="mt-2 leading-relaxed">
          Before adding a second instance, move listings/users/inquiries and other JSON stores into a shared database, move uploads to object storage, replace the in-memory rate limiter with Redis, and share presence/audit logs. Every instance must use the same <code className="rounded bg-slate-100 px-1">SESSION_SECRET</code>. See <code className="rounded bg-slate-100 px-1">docs/DEPLOYMENT.md</code> in the repository for the full checklist and VPS setup.
        </p>
      </section>
    </div>
  );
}
