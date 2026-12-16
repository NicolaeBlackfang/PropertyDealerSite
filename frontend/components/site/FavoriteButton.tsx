"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { t } from "@shared/i18n";
import type { Lang } from "@shared/types";

export function FavoriteButton({
  slug,
  initialFavorite = false,
  signedIn = false,
  lang = "en",
  variant = "icon",
}: {
  slug: string;
  initialFavorite?: boolean;
  signedIn?: boolean;
  lang?: Lang;
  variant?: "icon" | "text";
}) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [favorite, setFavorite] = useState(initialFavorite);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function toggle() {
    if (!signedIn) {
      router.push(`/signin?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (busy) return;
    const next = !favorite;
    setFavorite(next);
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, favorite: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setFavorite(!next);
        setNotice(data?.error || "Could not update saved properties.");
      }
    } catch {
      setFavorite(!next);
      setNotice("Could not update saved properties.");
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const label = favorite ? t(lang, "favorites.remove") : t(lang, "favorites.add");
  const heart = (
    <svg className={`h-[18px] w-[18px] ${favorite ? "fill-rose-500 text-rose-500" : "fill-none text-current"}`} fill="currentColor" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M20.8 5.6a5.1 5.1 0 0 0-7.2 0L12 7.2l-1.6-1.6a5.1 5.1 0 1 0-7.2 7.2L12 21l8.8-8.2a5.1 5.1 0 0 0 0-7.2Z" />
    </svg>
  );

  if (variant === "text") {
    return (
      <div>
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={favorite}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 text-sm font-medium transition disabled:opacity-60 ${
            favorite ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:text-rose-600"
          }`}
        >
          {heart}
          {label}
        </button>
        {notice ? <span className="sr-only" role="status">{notice}</span> : null}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-label={label}
      aria-pressed={favorite}
      title={label}
      className={`grid h-10 w-10 place-items-center rounded-full border bg-white/90 shadow-sm backdrop-blur transition disabled:opacity-60 ${
        favorite ? "border-rose-200 text-rose-600" : "border-slate-200 text-slate-600 hover:border-rose-200 hover:text-rose-600"
      }`}
    >
      {heart}
      {notice ? <span className="sr-only" role="status">{notice}</span> : null}
    </button>
  );
}
