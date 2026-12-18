"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignInForm({ next = "/account" }: { next?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<{ type: "idle" | "error" | "loading"; text: string }>({ type: "idle", text: "" });
  const [showPassword, setShowPassword] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    const email = String(fd.get("email") || "").trim();
    const password = String(fd.get("password") || "");
    if (!email || !password) {
      setStatus({ type: "error", text: "Enter your email and password." });
      return;
    }
    setStatus({ type: "loading", text: "Signing in..." });
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setStatus({ type: "idle", text: "" });
        router.push(next);
        router.refresh();
      } else {
        setStatus({ type: "error", text: body?.errors?.form || "Could not sign in. Please try again." });
      }
    } catch {
      setStatus({ type: "error", text: "Could not sign in right now. Please try again." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div>
        <label className="label" htmlFor="signin-email">Email address</label>
        <input id="signin-email" name="email" type="email" autoComplete="email" className="field" placeholder="you@example.com" required />
      </div>
      <div>
        <div className="flex items-center justify-between gap-3">
          <label className="label !mb-0" htmlFor="signin-password">Password</label>
          <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-xs font-medium text-brand hover:text-brand-dark">
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <input
          id="signin-password"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          className="field mt-1.5"
          placeholder="Your password"
          required
        />
        <div className="mt-2 text-right">
          <Link href="/forgot-password" className="text-xs font-medium text-brand hover:text-brand-dark">Forgot password?</Link>
        </div>
      </div>
      {status.type === "error" ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{status.text}</p>
      ) : null}
      <button type="submit" className="btn-primary w-full" disabled={status.type === "loading"}>
        {status.type === "loading" ? "Signing in..." : "Sign in"}
      </button>
      <p className="text-center text-sm text-slate-600">
        New here?{" "}
        <Link href={`/signup${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand hover:text-brand-dark">
          Create an account
        </Link>
      </p>
      <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
        Accounts keep your inquiries in one place. Sign-in does not use a verification code; two-step verification applies only when you create an account.
      </p>
    </form>
  );
}
