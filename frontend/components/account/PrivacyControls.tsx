"use client";

import { useState } from "react";

export function PrivacyControls() {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<{ type: "idle" | "loading" | "success" | "error"; text: string }>({ type: "idle", text: "" });
  const [requested, setRequested] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ type: "loading", text: "Submitting request..." });
    try {
      const res = await fetch("/api/account/delete-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setRequested(true);
        setNote("");
        setStatus({ type: "success", text: "Your request was received. The site owner will review it." });
      } else {
        setStatus({ type: "error", text: body?.error || "Could not submit the request. Please try again." });
      }
    } catch {
      setStatus({ type: "error", text: "Could not reach the server. Please try again." });
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
      <h2 className="text-lg font-semibold text-slate-900">Your data</h2>
      <p className="mt-1 text-xs text-slate-500">Export your information or ask the site owner to delete your account data.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href="/api/account/export" className="btn-outline">Download my data (JSON)</a>
        <a href="/privacy" className="text-sm font-medium text-brand hover:text-brand-dark">Read the privacy policy &rarr;</a>
      </div>
      <form onSubmit={submit} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
        <label className="label" htmlFor="delete-note">Deletion request note <span className="font-normal text-slate-400">(optional)</span></label>
        <textarea
          id="delete-note"
          rows={3}
          maxLength={500}
          className="field resize-y"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Anything you want the site owner to know"
          disabled={requested}
        />
        <button type="submit" className="btn-outline !border-red-200 !text-red-700 hover:!bg-red-50" disabled={requested || status.type === "loading"}>
          {requested ? "Request submitted" : status.type === "loading" ? "Submitting..." : "Request account deletion"}
        </button>
        <p role="status" aria-live="polite" className={`min-h-[1.25rem] text-xs ${status.type === "error" ? "text-red-600" : status.type === "success" ? "text-green-700" : "text-slate-500"}`}>
          {status.text}
        </p>
      </form>
    </section>
  );
}
