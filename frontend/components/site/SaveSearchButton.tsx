"use client";

import { useState } from "react";
import Link from "next/link";
import { t, type Lang } from "@shared/i18n";

type Filters = {
  purpose?: string;
  type?: string;
  location?: string;
  min?: string;
  max?: string;
  hasMap?: string;
  sort?: string;
};

export function SaveSearchButton({
  filters,
  signedIn,
  lang = "en",
}: {
  filters: Filters;
  signedIn: boolean;
  lang?: Lang;
}) {
  const tr = (key: string) => t(lang, key);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  const hasFilters = Object.values(filters).some((v) => String(v || "").trim() !== "");
  if (!hasFilters) return null;

  async function save() {
    setStatus("saving");
    setMessage("");
    try {
      const res = await fetch("/api/saved-searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          filters: {
            purpose: filters.purpose || undefined,
            type: filters.type || undefined,
            location: filters.location || undefined,
            min: filters.min ? Number(filters.min) : undefined,
            max: filters.max ? Number(filters.max) : undefined,
            hasMap: filters.hasMap === "1",
            sort: filters.sort || undefined,
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatus("error");
        setMessage(data.error || "Could not save search.");
        return;
      }
      setStatus("saved");
      setMessage(tr("savedSearch.saved"));
      setName("");
      setTimeout(() => {
        setOpen(false);
        setStatus("idle");
        setMessage("");
      }, 1200);
    } catch {
      setStatus("error");
      setMessage("Could not save search.");
    }
  }

  if (!signedIn) {
    return (
      <Link href="/signin?next=%2Fproperties" className="text-sm font-medium text-brand hover:text-brand-dark">
        {tr("savedSearch.signIn")}
      </Link>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => { setOpen((v) => !v); setStatus("idle"); setMessage(""); }}
        className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-medium text-brand transition hover:border-brand hover:bg-teal-100"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4-7 4V5Z" />
        </svg>
        {status === "saved" ? tr("savedSearch.saved") : tr("savedSearch.save")}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-20 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
          <p className="text-sm font-semibold text-slate-900">{tr("savedSearch.save")}</p>
          <p className="mt-1 text-xs text-slate-500">{tr("savedSearch.notifyHint")}</p>
          <label className="label mt-3" htmlFor="saved-search-name">{tr("savedSearch.nameLabel")}</label>
          <input
            id="saved-search-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            className="field"
            placeholder="e.g. 2 bed in Gulshan"
          />
          {message ? (
            <p className={`mt-2 text-xs ${status === "error" ? "text-rose-600" : "text-emerald-700"}`} role="status">
              {message}
            </p>
          ) : null}
          <div className="mt-3 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost text-sm">Cancel</button>
            <button type="button" onClick={save} disabled={status === "saving"} className="btn-primary !px-3 !py-2 text-sm disabled:opacity-60">
              {status === "saving" ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
