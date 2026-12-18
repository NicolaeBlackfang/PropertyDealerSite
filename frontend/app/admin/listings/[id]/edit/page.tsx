import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@backend/server/auth";
import { loadProperties } from "@backend/server/data";
import { ListingForm } from "@/components/admin/ListingForm";

export default async function EditListingPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const admin = await requireAdmin();
  const property = loadProperties().find((p) => String(p.id) === params.id);
  if (!property) notFound();
  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/listings" className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 hover:text-slate-800">
            ← Listings
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">Edit listing</h1>
          <p className="mt-1 text-sm text-slate-500">{property.title}</p>
        </div>
        <Link href={`/properties/${property.slug}`} target="_blank" className="btn-outline !min-h-[42px] !py-2 text-sm">
          Preview on site ↗
        </Link>
      </div>
      <ListingForm property={property} csrf={admin.csrf} />
    </main>
  );
}
