import Link from "next/link";
import { requireAdmin } from "@backend/server/auth";
import { loadUsers } from "@backend/server/users";
import { getPresence, isOnline } from "@backend/server/presence";
import { PresenceRefresh } from "@/components/admin/PresenceRefresh";

export const dynamic = "force-dynamic";

function formatSeen(value?: string) {
  if (!value) return "Never";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = loadUsers();
  const rows = users.map((user) => {
    const presence = getPresence(user.id);
    return { user, presence, online: isOnline(presence) };
  });
  const onlineCount = rows.filter((row) => row.online).length;

  return (
    <main className="space-y-5">
      <PresenceRefresh />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">User control board</h1>
        <p className="mt-1 text-sm text-slate-500">
          Signed-in accounts and their recent activity. Green means active within the last 2 minutes.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total users", value: users.length },
          { label: "Online now", value: onlineCount },
          { label: "Offline", value: users.length - onlineCount },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{stat.label}</p>
            <p className="mt-2 font-display text-2xl font-semibold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Last active</th>
              <th className="px-4 py-3 text-right font-semibold">Logs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ user, presence, online }) => (
              <tr key={user.id} className="transition hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <span className={`h-3 w-3 rounded-full ring-4 ${online ? "bg-emerald-500 ring-emerald-50" : "bg-slate-400 ring-slate-100"}`} />
                    <span className={online ? "font-medium text-emerald-700" : "text-slate-500"}>{online ? "Online" : "Offline"}</span>
                  </span>
                </td>
                <td className="max-w-[220px] px-4 py-3 font-medium text-slate-900">
                  <span className="block truncate" title={user.name}>{user.name}</span>
                </td>
                <td className="max-w-[280px] px-4 py-3 text-slate-600">
                  <span className="block break-all" title={user.email}>{user.email}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{formatSeen(presence?.lastSeenAt || user.lastLoginAt)}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/users/${user.id}/logs`} className="inline-flex items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand hover:text-brand">
                    View logs
                  </Link>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">No users have signed up yet.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </main>
  );
}
