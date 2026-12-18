"use client";

import Link from "next/link";
import { useState } from "react";

type Status = { type: "idle" | "error" | "loading" | "success"; text: string };

export function ResetPasswordForm({ initialEmail = "", initialCode = "" }: { initialEmail?: string; initialCode?: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(initialCode);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<Status>({ type: "idle", text: "" });

  function validate() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address.";
    if (!/^\d{6}$/.test(code.trim())) return "Enter the 6-digit reset code.";
    if (password.length < 8) return "Use at least 8 characters.";
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Include at least one letter and one number.";
    if (password !== confirmPassword) return "Passwords do not match.";
    return "";
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setStatus({ type: "error", text: problem });
      return;
    }
    setStatus({ type: "loading", text: "Updating password..." });
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim(), password, confirmPassword }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setPassword("");
        setConfirmPassword("");
        setStatus({ type: "success", text: "Your password has been updated. You can sign in now." });
      } else {
        setStatus({ type: "error", text: body?.errors?.form || body?.errors?.code || body?.errors?.password || "Could not reset your password. Please try again." });
      }
    } catch {
      setStatus({ type: "error", text: "Could not reset your password right now. Please try again." });
    }
  }

  return (
    <div className="space-y-5">
      {status.type === "error" ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{status.text}</p>
      ) : null}
      {status.type === "success" ? (
        <div role="status" className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <p>{status.text}</p>
          <Link href="/signin" className="inline-flex font-semibold text-brand hover:text-brand-dark">Sign in &rarr;</Link>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="reset-email">Email address</label>
          <input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            className="field"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="reset-code">6-digit reset code</label>
          <input
            id="reset-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="field font-mono tracking-[0.25em]"
            placeholder="000000"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            required
          />
        </div>
        <div>
          <div className="flex items-center justify-between gap-3">
            <label className="label !mb-0" htmlFor="reset-password">New password</label>
            <button type="button" onClick={() => setShowPassword((value) => !value)} className="text-xs font-medium text-brand hover:text-brand-dark">
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <input
            id="reset-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            className="field mt-1.5"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="reset-confirm">Confirm new password</label>
          <input
            id="reset-confirm"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            className="field"
            placeholder="Repeat new password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={status.type === "loading"}>
          {status.type === "loading" ? "Updating..." : "Set new password"}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link href="/forgot-password" className="font-medium text-brand hover:text-brand-dark">Need a new code?</Link>
        <Link href="/signin" className="text-slate-600 hover:text-brand">Back to sign in</Link>
      </div>
      <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
        Resetting your password signs out other sessions on this account.
      </p>
    </div>
  );
}
