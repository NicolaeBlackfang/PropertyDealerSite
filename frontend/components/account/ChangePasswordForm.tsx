"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Status = { type: "idle" | "error" | "loading" | "success"; text: string };

export function ChangePasswordForm() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<Status>({ type: "idle", text: "" });

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentPassword) {
      setStatus({ type: "error", text: "Enter your current password." });
      return;
    }
    if (newPassword.length < 8) {
      setStatus({ type: "error", text: "Use at least 8 characters." });
      return;
    }
    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setStatus({ type: "error", text: "Include at least one letter and one number." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus({ type: "error", text: "New passwords do not match." });
      return;
    }

    setStatus({ type: "loading", text: "Updating password..." });
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setStatus({ type: "success", text: "Password updated. Other sessions on this account were signed out." });
        router.refresh();
      } else {
        setStatus({ type: "error", text: body?.errors?.currentPassword || body?.errors?.password || body?.errors?.form || "Could not update your password." });
      }
    } catch {
      setStatus({ type: "error", text: "Could not update your password right now. Please try again." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      {status.type === "error" ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{status.text}</p>
      ) : null}
      {status.type === "success" ? (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{status.text}</p>
      ) : null}

      <div>
        <label className="label" htmlFor="current-password">Current password</label>
        <input
          id="current-password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          className="field"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
        />
      </div>
      <div>
        <div className="flex items-center justify-between gap-3">
          <label className="label !mb-0" htmlFor="new-password">New password</label>
          <button type="button" onClick={() => setShowPassword((value) => !value)} className="text-xs font-medium text-brand hover:text-brand-dark">
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <input
          id="new-password"
          name="newPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          className="field mt-1.5"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="confirm-new-password">Confirm new password</label>
        <input
          id="confirm-new-password"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          className="field"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
      </div>
      <button type="submit" className="btn-primary w-full" disabled={status.type === "loading"}>
        {status.type === "loading" ? "Updating..." : "Change password"}
      </button>
      <p className="text-[11px] leading-relaxed text-slate-500">Use at least 8 characters with a letter and a number.</p>
    </form>
  );
}
