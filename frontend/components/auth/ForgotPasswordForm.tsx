"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Status = { type: "idle" | "error" | "loading" | "success"; text: string };

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ type: "idle", text: "" });
  const [devCode, setDevCode] = useState("");
  const [requested, setRequested] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function post(url: string) {
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus({ type: "error", text: "Enter a valid email address." });
      return null;
    }
    setStatus({ type: "loading", text: "Checking..." });
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) {
        setStatus({ type: "error", text: body?.errors?.form || body?.errors?.email || "Could not continue. Please try again." });
        return null;
      }
      return body;
    } catch {
      setStatus({ type: "error", text: "Could not continue right now. Please try again." });
      return null;
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = await post("/api/auth/forgot-password");
    if (!body) return;
    setRequested(true);
    setDevCode(String(body.devCode || ""));
    setStatus({ type: "success", text: "If that email is registered, a reset code is ready for this account." });
    setCooldown(30);
  }

  async function onResend() {
    const body = await post("/api/auth/resend-reset-code");
    if (!body) return;
    if (body.devCode) setDevCode(String(body.devCode));
    setStatus({ type: "success", text: "A new reset code is ready. The previous code is no longer valid." });
    setCooldown(30);
  }

  return (
    <div className="space-y-5">
      {status.type === "error" ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{status.text}</p>
      ) : null}
      {status.type === "success" ? (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{status.text}</p>
      ) : null}

      {requested ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-800">Check your email inbox</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Enter the 6-digit code on the next screen to choose a new password. Codes expire after 10 minutes.
          </p>
          {devCode ? (
            <p className="mt-3 rounded-lg bg-white px-3 py-2 text-sm text-slate-700">
              Local development code:{" "}
              <span className="font-mono text-base font-semibold tracking-[0.2em] text-slate-900">{devCode}</span>
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {devCode ? (
              <Link
                href={`/reset-password?email=${encodeURIComponent(email.trim())}&code=${encodeURIComponent(devCode)}`}
                className="font-semibold text-brand hover:text-brand-dark"
              >
                Enter the code now &rarr;
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onResend}
              disabled={cooldown > 0 || status.type === "loading"}
              className="text-sm font-medium text-slate-600 hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="forgot-email">Email address</label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            className="field"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={status.type === "loading"}>
          {status.type === "loading" ? "Sending..." : "Send reset code"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Remembered it? <Link href="/signin" className="font-semibold text-brand hover:text-brand-dark">Back to sign in</Link>
      </p>
      <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
        For privacy, the confirmation is the same whether or not the email is registered. Codes are hashed and never written to audit logs.
      </p>
    </div>
  );
}
