import Link from "next/link";
import { requireAdmin } from "@backend/server/auth";
import { ListingForm } from "@/components/admin/ListingForm";

export default async function NewListingPage() {
  const admin = await requireAdmin();
  return (
    <main className="space-y-5">
      <div>
        <Link href="/admin/listings" className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 hover:text-slate-800">
          ← Listings
        </Link>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">Add listing</h1>
        <p className="mt-1 text-sm text-slate-500">Create a new property and publish it to the website.</p>
      </div>
      <ListingForm csrf={admin.csrf} />
    </main>
  );
}
