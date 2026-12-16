"use client";

import { useEffect, useState } from "react";
import { t } from "@shared/i18n";
import type { Lang } from "@shared/types";
import { COMPARE_EVENT, readCompare, toggleCompare } from "@/lib/compare";

export function CompareToggle({ slug, lang = "en" }: { slug: string; lang?: Lang }) {
  const [selected, setSelected] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const sync = () => setSelected(readCompare().includes(slug));
    sync();
    window.addEventListener(COMPARE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMPARE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [slug]);

  function onClick() {
    const result = toggleCompare(slug);
    setNotice(result.full ? "You can compare up to 3 properties." : "");
    setSelected(result.slugs.includes(slug));
  }

  const label = selected ? t(lang, "compare.remove") : t(lang, "compare.add");
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={label}
      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
        selected ? "border-brand bg-teal-50 text-brand" : "border-slate-200 bg-white/90 text-slate-600 hover:border-brand hover:text-brand"
      }`}
    >
      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 5h16M4 12h10M4 19h16" />
      </svg>
      <span className="hidden sm:inline">{label}</span>
      {notice ? <span className="sr-only" role="status">{notice}</span> : null}
    </button>
  );
}
