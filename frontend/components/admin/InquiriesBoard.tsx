"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import type { Inquiry } from "@shared/types";
import { markInquiryReadAction, replyToInquiryAction, updateInquiryStatusAction, deleteInquiryAction } from "@/app/admin/actions";

const TABS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "closed", label: "Closed" },
] as const;

const QUICK_REPLIES = [
  "Thanks for reaching out. The property is still available.",
  "Could you share your budget and preferred area?",
  "I can arrange a viewing. When are you free?",
  "I will call you shortly to discuss the details.",
];

type TabKey = (typeof TABS)[number]["key"];

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    new: "bg-amber-50 text-amber-700 ring-amber-200",
    contacted: "bg-sky-50 text-sky-700 ring-sky-200",
    closed: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${styles[status] || styles.new}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}

function formatDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function ReplyButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary !min-h-[40px] !py-2 text-sm">
      {pending ? "Sending…" : "Send reply"}
      {!pending ? (
        <svg className="ml-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 12 20 4l-6 16-3-6-7-2Z" />
        </svg>
      ) : null}
    </button>
  );
}

export function InquiriesBoard({
  inquiries,
  teamName,
  initialOpen,
  replied,
  statusUpdated,
  deleted,
  error,
  csrf,
}: {
  inquiries: Inquiry[];
  teamName: string;
  initialOpen?: string;
  replied?: string;
  statusUpdated?: string;
  deleted?: string;
  error?: string;
  csrf: string;
}) {
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(initialOpen || inquiries[0]?.id || null);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const router = useRouter();

  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 25000);
    return () => window.clearInterval(timer);
  }, [router]);

  useEffect(() => {
    if (!open) return;
    setReadIds((prev) => (prev.has(open) ? prev : new Set(prev).add(open)));
    void markInquiryReadAction({ id: open, csrf });
  }, [open]);

  const counts = useMemo(
    () => ({
      all: inquiries.length,
      new: inquiries.filter((i) => (i.status || "new") === "new").length,
      contacted: inquiries.filter((i) => i.status === "contacted").length,
      closed: inquiries.filter((i) => i.status === "closed").length,
    }),
    [inquiries],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inquiries.filter((i) => {
      if (tab !== "all" && (i.status || "new") !== tab) return false;
      if (!q) return true;
      const haystack = [i.name, i.phone, i.email, i.message, i.propertySlug, ...(i.messages || []).map((m) => m.body)];
      return haystack.filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
  }, [inquiries, tab, query]);

  function toggle(id: string) {
    setOpen((current) => (current === id ? null : id));
  }

  function setDraft(id: string, value: string) {
    setDrafts((prev) => ({ ...prev, [id]: value }));
  }

  return (
    <div className="space-y-4">
      {replied ? <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">Reply sent to the customer.</p> : null}
      {statusUpdated && ["new", "contacted", "closed"].includes(statusUpdated) ? (
        <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-800">
          Inquiry marked <span className="font-semibold">{statusUpdated}</span>. The conversation stays open below.
        </p>
      ) : null}
      {deleted ? (
        <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
          Inquiry deleted. The customer can still read it for 7 days, then it is removed automatically.
        </p>
      ) : null}
      {error ? <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
            {TABS.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                  aria-pressed={active}
                >
                  {t.label}
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-600"}`}>{counts[t.key]}</span>
                </button>
              );
            })}
          </div>
          <div className="relative lg:w-72">
            <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-slate-400">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m21 21-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" />
              </svg>
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone, message…"
              className="field !min-h-[42px] !py-2 !pl-9 text-sm"
              aria-label="Search inquiries"
            />
          </div>
        </div>
      </div>

      <ul className="space-y-3">
        {filtered.map((i) => {
          const status = i.status || "new";
          const expanded = open === i.id;
          const messages = i.messages || [];
          const unread = (i.unreadForAdmin || 0) > 0 && !readIds.has(i.id);
          return (
            <li key={i.id} className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${unread ? "border-teal-300 ring-1 ring-teal-100" : "border-slate-200"}`}>
              <button
                type="button"
                onClick={() => toggle(i.id)}
                className="flex w-full items-start gap-3 px-4 py-4 text-left transition hover:bg-slate-50/70 sm:px-5"
                aria-expanded={expanded}
              >
                <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 text-sm font-semibold text-slate-600">
                  {String(i.name || "?").trim().charAt(0).toUpperCase()}
                  {unread ? <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-teal-500" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="max-w-[180px] truncate text-sm font-semibold text-slate-900" title={i.name}>{i.name}</span>
                    <StatusPill status={status} />
                    <span className="text-xs text-slate-400" suppressHydrationWarning>
                      {formatDate(i.lastMessageAt || i.createdAt)}
                    </span>
                    {unread ? <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-700">New reply</span> : null}
                  </span>
                  <span className={`mt-1 block text-sm text-slate-600 ${expanded ? "" : "line-clamp-1"}`}>
                    {messages[messages.length - 1]?.body || i.message}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {i.phone}
                    {i.email ? ` · ${i.email}` : ""}
                    {i.propertySlug ? ` · ${i.propertySlug}` : ""}
                    {messages.length > 1 ? ` · ${messages.length} messages` : ""}
                  </span>
                </span>
                <span className={`mt-1 shrink-0 text-slate-400 transition ${expanded ? "rotate-180" : ""}`} aria-hidden="true">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </button>

              {expanded ? (
                <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-5">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Phone</p>
                      <a href={`tel:${i.phone}`} className="mt-1 block text-sm font-medium text-slate-800 hover:text-brand">
                        {i.phone || "—"}
                      </a>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Email</p>
                      {i.email ? (
                        <a href={`mailto:${i.email}`} className="mt-1 block break-all text-sm font-medium text-slate-800 hover:text-brand">
                          {i.email}
                        </a>
                      ) : (
                        <p className="mt-1 text-sm text-slate-500">—</p>
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Property</p>
                      {i.propertySlug ? (
                        <a href={`/properties/${i.propertySlug}`} target="_blank" rel="noopener" className="mt-1 block text-sm font-medium text-brand hover:text-brand-dark">
                          {i.propertySlug} ↗
                        </a>
                      ) : (
                        <p className="mt-1 text-sm text-slate-500">General inquiry</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-100/70 p-3">
                    <div className="flex items-center justify-between gap-3 px-1 pb-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Conversation</p>
                      <p className="text-[11px] text-slate-400">{messages.length} {messages.length === 1 ? "message" : "messages"}</p>
                    </div>
                    <div className="max-h-96 space-y-3 overflow-y-auto px-1 py-1">
                      {messages.map((m) => (
                        <div key={m.id} className={m.authorRole === "admin" ? "ml-auto max-w-[88%]" : "mr-auto max-w-[88%]"}>
                          <div
                            className={`rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                              m.authorRole === "admin"
                                ? "rounded-br-md bg-brand text-white"
                                : "rounded-bl-md bg-white text-slate-700 ring-1 ring-slate-200"
                            }`}
                          >
                            <div className={`flex flex-wrap items-center gap-x-1.5 text-[10px] font-semibold uppercase tracking-wide ${m.authorRole === "admin" ? "text-teal-100/90" : "text-slate-400"}`}>
                              <span>{m.authorRole === "admin" ? m.authorName : i.name}</span>
                              <span aria-hidden="true">·</span>
                              <span suppressHydrationWarning>{formatDate(m.createdAt)}</span>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_REPLIES.map((text) => (
                        <button
                          key={text}
                          type="button"
                          onClick={() => setDraft(i.id, text)}
                          className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-brand hover:bg-brand/5 hover:text-brand-dark"
                        >
                          {text.length > 42 ? `${text.slice(0, 42)}…` : text}
                        </button>
                      ))}
                    </div>
                    <form action={replyToInquiryAction} className="mt-2.5">
                      <input type="hidden" name="csrf" value={csrf} />
                      <input type="hidden" name="id" value={i.id} />
                      <textarea
                        name="body"
                        rows={3}
                        required
                        maxLength={4000}
                        value={drafts[i.id] || ""}
                        onChange={(e) => setDraft(i.id, e.target.value)}
                        className="field resize-y !bg-white"
                        placeholder={`Reply to ${i.name}…`}
                        aria-label={`Reply to ${i.name}`}
                      />
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-slate-500">Replying as <span className="font-medium text-slate-700">{teamName}</span></p>
                        <ReplyButton />
                      </div>
                    </form>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                    <span className="mr-1 text-xs font-medium text-slate-500">Update status:</span>
                    {(["new", "contacted", "closed"] as const)
                      .filter((s) => s !== status)
                      .map((s) => (
                        <form key={s} action={updateInquiryStatusAction}>
                          <input type="hidden" name="csrf" value={csrf} />
                          <input type="hidden" name="id" value={i.id} />
                          <input type="hidden" name="status" value={s} />
                          <button
                            type="submit"
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                              s === "closed"
                                ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                                : s === "contacted"
                                  ? "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
                                  : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                            }`}
                          >
                            Mark {s}
                          </button>
                        </form>
                      ))}
                    {status === "closed" ? (
                      <form
                        action={deleteInquiryAction}
                        className="ml-auto"
                        onSubmit={(event) => {
                          if (!window.confirm(`Delete the inquiry from ${i.name}? It disappears from the admin console. The customer can still read it for 7 days, then it is removed permanently.`)) {
                            event.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="id" value={i.id} />
                        <input type="hidden" name="csrf" value={csrf} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M6 7h12M9 7V5h6v2m-8 0 1 13h8l1-13M10 11v6m4-6v6" />
                          </svg>
                          Delete inquiry
                        </button>
                      </form>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
        {!filtered.length ? (
          <li className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-700">{query ? "No inquiries match your search." : `No ${tab === "all" ? "" : tab + " "}inquiries.`}</p>
            {query ? (
              <button type="button" onClick={() => setQuery("")} className="mt-2 text-sm font-medium text-brand hover:text-brand-dark">
                Clear search
              </button>
            ) : null}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
