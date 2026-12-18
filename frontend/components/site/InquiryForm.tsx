"use client";
import Link from "next/link";
import { useState } from "react";
import type { PublicUser } from "@shared/types";

type Errors = Record<string, string>;

export function InquiryForm({
  propertySlug = "",
  user = null,
  returnTo = "/contact",
}: {
  propertySlug?: string;
  user?: PublicUser | null;
  returnTo?: string;
}) {
  const [status, setStatus] = useState<{ type: "idle" | "error" | "success" | "loading"; text: string }>({ type: "idle", text: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [startedAt] = useState(() => Date.now());

  if (!user) {
    const next = encodeURIComponent(returnTo);
    return (
      <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 via-white to-slate-50 p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand shadow-sm ring-1 ring-teal-100">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2Zm10-10V7a4 4 0 0 0-8 0v4" />
            </svg>
          </span>
          <div>
            <h3 className="text-base font-semibold text-slate-900">Sign in to send an inquiry</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              To keep inquiries genuine and keep your conversations in one place, an account is required. It only takes a moment.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link href={`/signin?next=${next}`} className="btn-primary">Sign in</Link>
          <Link href={`/signup?next=${next}`} className="btn-outline">Create account</Link>
        </div>
        <p className="mt-3 text-xs text-slate-500">Your account is free and email-verified at signup.</p>
      </div>
    );
  }

  function validate(data: Record<string, string>) {
    const e: Errors = {};
    if (!data.name || data.name.trim().length < 2) e.name = "Please enter your name.";
    const phone = (data.phone || "").replace(/[\s-]/g, "");
    if (!/^(\+?880|0)?1[3-9]\d{8}$/.test(phone)) e.phone = "Enter a valid Bangladeshi mobile number (e.g. 01XXXXXXXXX).";
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) e.email = "Enter a valid email address.";
    if (!data.message || data.message.trim().length < 10) e.message = "Message should be at least 10 characters.";
    if (data.consent !== "on") e.consent = "Please accept the privacy policy before sending.";
    return e;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = Object.fromEntries(Array.from(fd.entries()).map(([k, v]) => [k, String(v)]));
    const eMap = validate(data);
    setErrors(eMap);
    if (Object.keys(eMap).length) { setStatus({ type: "error", text: "Please fix the highlighted fields." }); return; }
    setStatus({ type: "loading", text: "Sending..." });
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, propertySlug, formStartedAt: startedAt }) });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        (e.target as HTMLFormElement).reset();
        setErrors({});
        setStatus({ type: "success", text: "Thank you. We received your inquiry and will contact you soon." });
      } else if (res.status === 401) {
        setStatus({ type: "error", text: "Your session expired. Please sign in again to send an inquiry." });
      } else if (res.status === 422 && body.errors) {
        setErrors(body.errors);
        setStatus({ type: "error", text: "Please fix the highlighted fields." });
      } else if (body?.errors?.form) {
        setStatus({ type: "error", text: body.errors.form });
      } else {
        setStatus({ type: "error", text: "Something went wrong. Please call or WhatsApp us." });
      }
    } catch {
      setStatus({ type: "error", text: "Could not send right now. Please call or WhatsApp us." });
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <input type="hidden" name="propertySlug" value={propertySlug} />
      <input type="hidden" name="formStartedAt" value={String(startedAt)} />
      <div className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="inq-company">Company</label>
        <input id="inq-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
        Signed in as <span className="font-medium text-slate-700">{user.email}</span>
      </p>
      <div>
        <label className="label" htmlFor="inq-name">Full name</label>
        <input id="inq-name" name="name" type="text" autoComplete="name" className="field" placeholder="Your name" defaultValue={user.name} required />
        {errors.name ? <p className="error-text">{errors.name}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="inq-phone">Phone (WhatsApp preferred)</label>
        <input id="inq-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="field" defaultValue={user.phone || ""} required />
        {errors.phone ? <p className="error-text">{errors.phone}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="inq-email">Email</label>
        <input id="inq-email" name="email" type="email" autoComplete="email" className="field" placeholder="you@example.com" defaultValue={user.email} />
        {errors.email ? <p className="error-text">{errors.email}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="inq-message">Message</label>
        <textarea id="inq-message" name="message" rows={4} className="field resize-y" placeholder="Tell us what you’re looking for (area, budget, property type)..." required />
        {errors.message ? <p className="error-text">{errors.message}</p> : null}
      </div>
      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
        <input name="consent" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand" />
        <span>I agree to the <Link href="/privacy" target="_blank" className="font-medium text-brand hover:underline">privacy policy</Link> and agree to be contacted about this inquiry.</span>
      </label>
      {errors.consent ? <p className="error-text">{errors.consent}</p> : null}
      <button type="submit" className="btn-primary w-full" disabled={status.type === "loading"}>{status.type === "loading" ? "Sending..." : "Send inquiry"}</button>
      <p role="status" aria-live="polite" className={`min-h-[1.25rem] text-sm ${status.type === "error" ? "text-red-600" : status.type === "success" ? "text-green-700" : "text-slate-600"}`}>{status.text}</p>
      <p className="text-xs text-slate-500">View your inquiry anytime in <Link href="/account" className="font-medium text-brand hover:text-brand-dark">your account</Link>.</p>
    </form>
  );
}
