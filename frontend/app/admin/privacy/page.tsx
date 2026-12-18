import { requireAdmin } from "@backend/server/auth";
import { listDeleteRequests } from "@backend/server/privacy";
import { updateDeleteRequestAction } from "@/app/admin/actions";

export const metadata = { title: "Privacy requests" };
export const dynamic = "force-dynamic";

function formatDate(value: string) {
  try {
    return new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return value;
  }
}

const styles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-slate-100 text-slate-600 ring-slate-200",
};

export default async function AdminPrivacyPage(props: { searchParams: Promise<{ updated?: string }> }) {
  const { updated } = await props.searchParams;
  const admin = await requireAdmin();
  const requests = listDeleteRequests();

  return (
    <main className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Configuration</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">Privacy requests</h1>
        <p className="mt-1 text-sm text-slate-500">Account deletion requests submitted from customer accounts.</p>
      </div>

      {updated !== undefined ? (
        <p className={`rounded-lg border px-3 py-2 text-sm ${updated === "1" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {updated === "1" ? "Request updated." : "Could not update that request."}
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Requested</th>
              <th className="px-4 py-3 font-semibold">Account</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Note</th>
              <th className="px-4 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {requests.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(row.createdAt)}</td>
                <td className="px-4 py-3">
                  <span className="block font-medium text-slate-800">{row.email}</span>
                  <span className="block font-mono text-[11px] text-slate-400">{row.userId}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${styles[row.status] || styles.pending}`}>
                    {row.status}
                  </span>
                </td>
                <td className="max-w-xs px-4 py-3 text-slate-600">{row.note || "—"}</td>
                <td className="px-4 py-3 text-right">
                  {row.status === "pending" ? (
                    <div className="flex flex-wrap justify-end gap-2">
                      <form action={updateDeleteRequestAction}>
                        <input type="hidden" name="csrf" value={admin.csrf} />
                        <input type="hidden" name="id" value={row.id} />
                        <input type="hidden" name="status" value="completed" />
                        <button className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100" type="submit">Complete</button>
                      </form>
                      <form action={updateDeleteRequestAction}>
                        <input type="hidden" name="csrf" value={admin.csrf} />
                        <input type="hidden" name="id" value={row.id} />
                        <input type="hidden" name="status" value="rejected" />
                        <button className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50" type="submit">Reject</button>
                      </form>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
            {!requests.length ? (
              <tr>
                <td colSpan={5} className="px-4 py-14 text-center text-sm text-slate-600">No deletion requests yet.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </main>
  );
}
