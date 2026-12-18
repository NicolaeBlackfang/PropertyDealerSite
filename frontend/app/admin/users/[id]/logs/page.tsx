import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@backend/server/auth";
import { audit } from "@backend/server/audit";
import { getUserById } from "@backend/server/users";
import { readUserLogs } from "@backend/server/userLogs";
import { ActivityLogs } from "@/components/admin/ActivityLogs";

export const dynamic = "force-dynamic";

export default async function AdminUserLogsPage(
  props: {
    params: Promise<{ id: string }>;
    searchParams?: Promise<{ page?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  await requireAdmin();
  const user = getUserById(params.id);
  if (!user) notFound();
  audit("admin.user_logs.view", { userId: user.id, email: user.email });

  const page = Math.max(1, Number(searchParams?.page) || 1);
  const logs = readUserLogs(user.id, { page, pageSize: 25 });

  return (
    <main className="space-y-5">
      <div>
        <Link href="/admin/users" className="text-xs font-semibold text-brand hover:underline">← Back to users</Link>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">User activity</h1>
        <p className="mt-1 text-sm text-slate-500">
          Security events for <span className="font-medium text-slate-900">{user.email}</span>. Kept for 15 days.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>{logs.total} event{logs.total === 1 ? "" : "s"}</span>
        {logs.pageCount > 1 ? (
          <div className="flex items-center gap-2">
            {logs.page > 1 ? (
              <Link href={`/admin/users/${user.id}/logs?page=${logs.page - 1}`} className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:border-brand hover:text-brand">Previous</Link>
            ) : null}
            <span>Page {logs.page} of {logs.pageCount}</span>
            {logs.page < logs.pageCount ? (
              <Link href={`/admin/users/${user.id}/logs?page=${logs.page + 1}`} className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:border-brand hover:text-brand">Next</Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <ActivityLogs entries={logs.entries} emptyText="No activity recorded for this user in the last 15 days." />
    </main>
  );
}
