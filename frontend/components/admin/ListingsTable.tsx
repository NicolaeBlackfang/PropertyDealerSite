"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Property } from "@shared/types";
import { coverImage, formatPrice } from "@shared/format";
import { deleteListingAction } from "@/app/admin/actions";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    available: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    sold: "bg-rose-50 text-rose-700 ring-rose-200",
    rented: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    hidden: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${styles[status] || styles.hidden}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}

export function ListingsTable({ properties, csrf }: { properties: Property[]; csrf: string }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [purpose, setPurpose] = useState("all");

  const types = useMemo(() => Array.from(new Set(properties.map((p) => p.type).filter(Boolean))).sort(), [properties]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((p) => {
      if (type !== "all" && p.type !== type) return false;
      if (status !== "all" && (p.status || "available") !== status) return false;
      if (purpose !== "all" && p.purpose !== purpose) return false;
      if (!q) return true;
      return [p.title, p.location, p.slug, p.status, p.type, p.purpose]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [properties, query, type, status, purpose]);

  const reset = () => {
    setQuery("");
    setType("all");
    setStatus("all");
    setPurpose("all");
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-slate-400">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m21 21-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" />
              </svg>
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, location, slug…"
              className="field !pl-9"
              aria-label="Search listings"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 lg:flex">
            <select value={type} onChange={(e) => setType(e.target.value)} className="field !min-h-[42px] !py-2 text-sm" aria-label="Filter by type">
              <option value="all">All types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
            <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className="field !min-h-[42px] !py-2 text-sm" aria-label="Filter by purpose">
              <option value="all">Any purpose</option>
              <option value="sale">Sale</option>
              <option value="rent">Rent</option>
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="field !min-h-[42px] !py-2 text-sm" aria-label="Filter by status">
              <option value="all">Any status</option>
              <option value="available">Available</option>
              <option value="sold">Sold</option>
              <option value="rented">Rented</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of {properties.length} listings
          </span>
          {filtered.length !== properties.length || query ? (
            <button type="button" onClick={reset} className="font-medium text-brand hover:text-brand-dark">
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-semibold">Listing</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Purpose</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 align-middle transition hover:bg-slate-50/70 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={coverImage(p.images)} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
                      <div className="min-w-0">
                        <Link href={`/admin/listings/${p.id}/edit`} className="block max-w-[240px] truncate font-semibold text-slate-900 hover:text-brand">
                          {p.title}
                        </Link>
                        <p className="max-w-[240px] truncate text-xs text-slate-500">{p.location}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-700">{p.type}</td>
                  <td className="px-4 py-3 capitalize text-slate-700">{p.purpose}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{formatPrice(p.price, p.purpose)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status || "available"} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/properties/${p.slug}`} target="_blank" className="hidden rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 sm:inline-flex">
                        Preview
                      </Link>
                      <Link href={`/admin/listings/${p.id}/edit`} className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-50">
                        Edit
                      </Link>
                      <form
                        action={deleteListingAction}
                        onSubmit={(e) => {
                          if (!window.confirm(`Delete “${p.title}”? This cannot be undone.`)) e.preventDefault();
                        }}
                      >
                        <input type="hidden" name="id" value={String(p.id)} />
                        <input type="hidden" name="csrf" value={csrf} />
                        <button className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50" type="submit">
                          Delete
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
              {!filtered.length ? (
                <tr>
                  <td className="px-4 py-14 text-center" colSpan={6}>
                    <p className="text-sm font-medium text-slate-700">No listings match your filters.</p>
                    <button type="button" onClick={reset} className="mt-2 text-sm font-medium text-brand hover:text-brand-dark">
                      Clear filters
                    </button>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
