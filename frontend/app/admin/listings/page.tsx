import Link from "next/link";
import { requireAdmin } from "@backend/server/auth";
import { loadProperties } from "@backend/server/data";
import { ListingsTable } from "@/components/admin/ListingsTable";

export default async function AdminListingsPage(
  props: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const admin = await requireAdmin();
  const properties = [...loadProperties()].sort((a, b) => Number(b.id) - Number(a.id));
  const available = properties.filter((p) => p.status === "available").length;
  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">Listings</h1>
          <p className="mt-1 text-sm text-slate-500">
            {properties.length} total · {available} available · {properties.length - available} off market
          </p>
        </div>
        <Link href="/admin/listings/new" className="btn-primary">+ Add listing</Link>
      </div>

      {searchParams.saved ? <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">Listing saved.</p> : null}
      {searchParams.deleted ? <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">Listing deleted.</p> : null}
      {searchParams.error ? <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{searchParams.error}</p> : null}

      <ListingsTable properties={properties} csrf={admin.csrf} />
    </main>
  );
}
