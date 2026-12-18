"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { InquiryMessage } from "@shared/types";

export type AccountThread = {
  id: string;
  status: string;
  createdAt: string;
  propertyTitle: string;
  propertySlug: string | null;
  messages: InquiryMessage[];
  unreadForCustomer: number;
  adminDeletedAt?: string | null;
  deleteAfter?: string | null;
};

function formatDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function StatusPill({ status }: { status: string }) {
  const cls =
    status === "archived"
      ? "bg-slate-100 text-slate-600 ring-slate-300"
      : status === "new"
        ? "bg-teal-50 text-teal-800 ring-teal-200"
        : status === "contacted"
          ? "bg-amber-50 text-amber-800 ring-amber-200"
          : "bg-slate-100 text-slate-700 ring-slate-200";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ${cls}`}>{status}</span>;
}

export function InquiryThreads({ threads: initialThreads }: { threads: AccountThread[] }) {
  const [threads, setThreads] = useState<AccountThread[]>(initialThreads);
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    setThreads(initialThreads);
  }, [initialThreads]);

  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 25000);
    return () => window.clearInterval(timer);
  }, [router]);

  function toggle(thread: AccountThread) {
    const opening = openId !== thread.id;
    setOpenId(opening ? thread.id : null);
    setError("");
    if (opening && thread.unreadForCustomer > 0) {
      setThreads((list) => list.map((t) => (t.id === thread.id ? { ...t, unreadForCustomer: 0 } : t)));
      void fetch(`/api/inquiries/${thread.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read" }),
      }).catch(() => {});
    }
  }

  async function send(thread: AccountThread) {
    const body = (drafts[thread.id] || "").trim();
    if (!body || sendingId) return;
    setSendingId(thread.id);
    setError("");
    try {
      const res = await fetch(`/api/inquiries/${thread.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reply", body }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok && data.message) {
        setThreads((list) =>
          list.map((t) =>
            t.id === thread.id
              ? { ...t, messages: [...t.messages, data.message], status: data.status || t.status, unreadForCustomer: 0 }
              : t,
          ),
        );
        setDrafts((prev) => ({ ...prev, [thread.id]: "" }));
      } else {
        setError(data?.error || "Could not send your reply. Please try again.");
      }
    } catch {
      setError("Could not send your reply. Please check your connection.");
    } finally {
      setSendingId(null);
    }
  }

  if (!threads.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="font-display text-xl font-semibold text-slate-900">No inquiries yet</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
          When you send an inquiry about a property, it will appear here so you can keep track of the conversation.
        </p>
        <Link href="/properties" className="btn-primary mt-5">Find a property</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <ul className="space-y-4">
        {threads.map((thread) => {
          const expanded = openId === thread.id;
          const last = thread.messages[thread.messages.length - 1];
          return (
            <li key={thread.id} className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${thread.unreadForCustomer > 0 ? "border-teal-300 ring-1 ring-teal-100" : "border-slate-200"}`}>
              <button type="button" onClick={() => toggle(thread)} className="flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-slate-50/70" aria-expanded={expanded}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-50 to-slate-100 text-brand ring-1 ring-slate-200">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="truncate text-base font-semibold text-slate-900">{thread.propertyTitle}</span>
                    <StatusPill status={thread.adminDeletedAt ? "archived" : thread.status} />
                    {thread.unreadForCustomer > 0 ? (
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-700">
                        {thread.unreadForCustomer} new {thread.unreadForCustomer === 1 ? "reply" : "replies"}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400" suppressHydrationWarning>
                    Started {formatDate(thread.createdAt)}
                    {last ? ` · last message ${formatDateTime(last.createdAt)}` : ""}
                  </span>
                  <span className={`mt-1.5 block text-sm text-slate-600 ${expanded ? "" : "line-clamp-1"}`}>
                    {last?.authorRole === "admin" ? "Team: " : ""}
                    {last?.body || ""}
                  </span>
                </span>
                <span className={`mt-1 shrink-0 text-slate-400 transition ${expanded ? "rotate-180" : ""}`} aria-hidden="true">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </button>

              {expanded ? (
                <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5">
                  {thread.adminDeletedAt ? (
                    <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
                      <p className="font-semibold">This inquiry was closed and removed by the property team.</p>
                      <p className="mt-1 text-amber-800">
                        You can still read the conversation.
                        {thread.deleteAfter ? ` It will be permanently removed from your account on ${formatDate(thread.deleteAfter)}.` : ""}
                      </p>
                    </div>
                  ) : null}
                  <div className="max-h-96 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-100/70 p-3">
                    {thread.messages.map((m) => (
                      <div key={m.id} className={m.authorRole === "customer" ? "ml-auto max-w-[88%]" : "mr-auto max-w-[88%]"}>
                        <div
                          className={`rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                            m.authorRole === "customer"
                              ? "rounded-br-md bg-brand text-white"
                              : "rounded-bl-md bg-white text-slate-700 ring-1 ring-slate-200"
                          }`}
                        >
                          <div className={`flex flex-wrap items-center gap-x-1.5 text-[10px] font-semibold uppercase tracking-wide ${m.authorRole === "customer" ? "text-teal-100/90" : "text-slate-400"}`}>
                            <span>{m.authorName}</span>
                            <span aria-hidden="true">·</span>
                            <span suppressHydrationWarning>{formatDateTime(m.createdAt)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {thread.propertySlug ? (
                    <Link href={`/properties/${thread.propertySlug}`} className="mt-3 inline-flex text-sm font-medium text-brand hover:text-brand-dark">
                      View property &rarr;
                    </Link>
                  ) : null}

                  {thread.adminDeletedAt ? (
                    <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-slate-500 ring-1 ring-slate-200">
                      This conversation is read-only now that the property team has removed it.
                    </p>
                  ) : (
                    <form
                      className="mt-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void send(thread);
                      }}
                    >
                      <label className="label" htmlFor={`reply-${thread.id}`}>Reply to the team</label>
                      <textarea
                        id={`reply-${thread.id}`}
                        rows={3}
                        maxLength={4000}
                        value={drafts[thread.id] || ""}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [thread.id]: e.target.value }))}
                        className="field resize-y !bg-white"
                        placeholder="Ask a question or share more details…"
                      />
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="text-xs text-slate-500">Replies are visible to the property team.</p>
                        <button type="submit" disabled={sendingId === thread.id || !(drafts[thread.id] || "").trim()} className="btn-primary !min-h-[40px] !py-2 text-sm">
                          {sendingId === thread.id ? "Sending…" : "Send reply"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
