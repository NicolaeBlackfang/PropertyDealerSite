"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LANGUAGES, t } from "@shared/i18n";
import type { Lang } from "@shared/types";

export function LanguageSwitcher({ lang = "en", compact = false }: { lang?: Lang; compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function changeLanguage(next: Lang) {
    if (next === lang || busy) return;
    setBusy(true);
    try {
      await fetch("/api/language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang: next }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex items-center gap-1" aria-label={t(lang, "common.language")}>
      {LANGUAGES.map((item) => {
        const active = item.code === lang;
        return (
          <button
            key={item.code}
            type="button"
            disabled={busy}
            onClick={() => changeLanguage(item.code)}
            aria-pressed={active}
            title={item.label}
            className={`inline-flex min-h-[34px] items-center rounded-lg px-2.5 text-xs font-semibold transition disabled:opacity-60 ${
              compact ? "py-1" : "py-1.5"
            } ${active ? "bg-brand text-white shadow-sm" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"}`}
          >
            {item.code === "bn" ? "বাং" : "EN"}
          </button>
        );
      })}
    </div>
  );
}
