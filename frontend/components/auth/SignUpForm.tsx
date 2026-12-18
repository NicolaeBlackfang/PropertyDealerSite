"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Errors = Record<string, string>;

export function SignUpForm({ next = "/account" }: { next?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"details" | "verify">("details");
  const [email, setEmail] = useState("");
  const [devCode, setDevCode] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ type: "idle" | "loading" | "error" | "success"; text: string }>({ type: "idle", text: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function startSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const data = Object.fromEntries(Array.from(fd.entries()).map(([key, value]) => [key, String(value)]));
    const nextErrors: Errors = {};
    if (!data.name || data.name.trim().length < 2) nextErrors.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "")) nextErrors.email = "Enter a valid email address.";
    if (data.phone && !/^(\+?880|0)?1[3-9]\d{8}$/.test(data.phone.replace(/[\s-]/g, ""))) nextErrors.phone = "Enter a valid Bangladeshi mobile number.";
    if ((data.password || "").length < 8) nextErrors.password = "Use at least 8 characters.";
    else if (!/[A-Za-z]/.test(data.password) || !/\d/.test(data.password)) nextErrors.password = "Include at least one letter and one number.";
    if (data.password !== data.confirmPassword) nextErrors.confirmPassword = "Passwords do not match.";
    if (data.consent !== "on") nextErrors.consent = "Please accept the privacy policy and terms.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setStatus({ type: "error", text: "Please fix the highlighted fields." });
      return;
    }

    setStatus({ type: "loading", text: "Creating your account..." });
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setEmail(data.email.trim().toLowerCase());
        setDevCode(String(body.devCode || ""));
        setStep("verify");
        setCooldown(30);
        setErrors({});
        setStatus({ type: "success", text: "We sent a 6-digit verification code. Enter it below to finish." });
      } else if (res.status === 422 && body.errors) {
        setErrors(body.errors);
        setStatus({ type: "error", text: body.errors.form || "Please fix the highlighted fields." });
      } else {
        setStatus({ type: "error", text: body?.errors?.form || "Could not create your account. Please try again." });
      }
    } catch {
      setStatus({ type: "error", text: "Could not reach the server. Please try again." });
    }
  }

  async function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") || "").replace(/\D/g, "");
    if (code.length !== 6) {
      setErrors({ code: "Enter the 6-digit code." });
      setStatus({ type: "error", text: "Enter the 6-digit code." });
      return;
    }
    setStatus({ type: "loading", text: "Verifying..." });
    try {
      const res = await fetch("/api/auth/verify-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setStatus({ type: "success", text: "Account verified. Taking you to your account..." });
        router.push(next);
        router.refresh();
      } else {
        setErrors(body.errors || {});
        setStatus({ type: "error", text: body?.errors?.form || "That code could not be verified." });
      }
    } catch {
      setStatus({ type: "error", text: "Could not verify the code. Please try again." });
    }
  }

  async function resendCode() {
    if (cooldown > 0) return;
    setStatus({ type: "loading", text: "Sending a new code..." });
    try {
      const res = await fetch("/api/auth/resend-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setDevCode(String(body.devCode || ""));
        setCooldown(30);
        setStatus({ type: "success", text: "A new code is on its way." });
      } else {
        setStatus({ type: "error", text: body?.errors?.form || "Could not resend the code." });
      }
    } catch {
      setStatus({ type: "error", text: "Could not resend the code. Please try again." });
    }
  }

  if (step === "verify") {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-teal-100 bg-teal-50/70 p-4">
          <p className="text-sm font-semibold text-teal-900">Check your email</p>
          <p className="mt-1 text-sm leading-relaxed text-teal-800">
            We sent a 6-digit code to <span className="font-semibold">{email}</span>. It expires in 10 minutes.
          </p>
          {devCode ? (
            <p className="mt-3 rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs text-slate-600">
              Local development code: <span className="font-mono text-base font-semibold tracking-[0.2em] text-slate-900">{devCode}</span>
            </p>
          ) : null}
        </div>

        <form onSubmit={verifyCode} className="space-y-5" noValidate>
          <div>
            <label className="label" htmlFor="signup-code">Verification code</label>
            <input
              id="signup-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]*"
              placeholder="000000"
              className="field text-center font-mono text-2xl tracking-[0.45em]"
              autoFocus
              required
            />
            {errors.code ? <p className="error-text">{errors.code}</p> : null}
          </div>
          {status.type === "error" ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{status.text}</p>
          ) : null}
          {status.type === "success" ? (
            <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{status.text}</p>
          ) : null}
          <button type="submit" className="btn-primary w-full" disabled={status.type === "loading"}>
            {status.type === "loading" ? "Verifying..." : "Verify and create account"}
          </button>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <button type="button" onClick={resendCode} disabled={cooldown > 0 || status.type === "loading"} className="font-medium text-brand hover:text-brand-dark disabled:cursor-not-allowed disabled:text-slate-400">
              {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
            </button>
            <button type="button" onClick={() => { setStep("details"); setStatus({ type: "idle", text: "" }); setErrors({}); }} className="text-slate-500 hover:text-slate-900">
              Change details
            </button>
          </div>
        </form>
        <p className="text-center text-sm text-slate-600">
          Already verified?{" "}
          <Link href="/signin" className="font-semibold text-brand hover:text-brand-dark">Sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={startSignup} className="space-y-5" noValidate>
      <div>
        <label className="label" htmlFor="signup-name">Full name</label>
        <input id="signup-name" name="name" type="text" autoComplete="name" className="field" placeholder="Your name" required />
        {errors.name ? <p className="error-text">{errors.name}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="signup-email">Email address</label>
        <input id="signup-email" name="email" type="email" autoComplete="email" className="field" placeholder="you@example.com" required />
        {errors.email ? <p className="error-text">{errors.email}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="signup-phone">Phone <span className="font-normal text-slate-400">(optional)</span></label>
        <input id="signup-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" placeholder="01XXXXXXXXX" />
        {errors.phone ? <p className="error-text">{errors.phone}</p> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-3">
            <label className="label !mb-0" htmlFor="signup-password">Password</label>
            <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-xs font-medium text-brand hover:text-brand-dark">
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <input
            id="signup-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            className="field mt-1.5"
            placeholder="8+ characters"
            required
          />
          {errors.password ? <p className="error-text">{errors.password}</p> : null}
        </div>
        <div>
          <label className="label" htmlFor="signup-confirm">Confirm password</label>
          <input
            id="signup-confirm"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            className="field"
            placeholder="Repeat password"
            required
          />
          {errors.confirmPassword ? <p className="error-text">{errors.confirmPassword}</p> : null}
        </div>
      </div>
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs leading-relaxed text-slate-600">
        <input name="consent" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand" />
        <span>
          I agree to the <Link href="/privacy" target="_blank" className="font-medium text-brand hover:underline">privacy policy</Link> and <Link href="/terms" target="_blank" className="font-medium text-brand hover:underline">terms of use</Link>.
        </span>
      </label>
      {errors.consent ? <p className="error-text">{errors.consent}</p> : null}
      <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-500">
        We will email a 6-digit code to verify this address. Adding your phone is optional and helps us reach you faster.
      </p>
      {status.type === "error" ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{status.text}</p>
      ) : null}
      <button type="submit" className="btn-primary w-full" disabled={status.type === "loading"}>
        {status.type === "loading" ? "Creating account..." : "Create account"}
      </button>
      <p className="text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/signin" className="font-semibold text-brand hover:text-brand-dark">Sign in</Link>
      </p>
    </form>
  );
}
