"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/admin/actions";

const groups = [
  {
    label: "Workspace",
    items: [
      { href: "/admin/dashboard", label: "Dashboard", icon: "grid" },
      { href: "/admin/listings", label: "Listings", icon: "home" },
      { href: "/admin/inquiries", label: "Inquiries", icon: "chat" },
      { href: "/admin/users", label: "Users", icon: "users" },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/admin/settings", label: "Site settings", icon: "sliders" },
      { href: "/admin/notifications", label: "Notifications", icon: "chat" },
      { href: "/admin/deployment", label: "Deployment", icon: "server" },
      { href: "/admin/audit", label: "Audit viewer", icon: "grid" },
      { href: "/", label: "View website", icon: "arrow" },
    ],
  },
];

function NavIcon({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", viewBox: "0 0 24 24", "aria-hidden": true, className: "h-[18px] w-[18px]" };
  if (name === "home") {
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" />
      </svg>
    );
  }
  if (name === "chat") {
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h8M8 14h5m-9 6 3.5-3.5H19a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12Z" />
      </svg>
    );
  }
  if (name === "users") {
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM20 20v-1.5a3.5 3.5 0 0 0-2.6-3.38M16 4.2a3.5 3.5 0 0 1 0 6.6" />
      </svg>
    );
  }
  if (name === "sliders") {
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M10 14v6" />
      </svg>
    );
  }
  if (name === "server") {
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 5h16v5H4V5Zm0 9h16v5H4v-5Zm3-7h.01M7 14h.01M10 12.5h4M10 17.5h4" />
      </svg>
    );
  }
  if (name === "arrow") {
    return (
      <svg {...common}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M14 5h5v5M19 5l-8 8M19 14v5H5V5h5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" />
    </svg>
  );
}

function SidebarContent({ email, csrf, unreadCount, pathname }: { email: string; csrf: string; unreadCount: number; pathname: string }) {
  const initial = email.trim().charAt(0).toUpperCase() || "A";
  const isActive = (href: string) => (href === "/admin/dashboard" ? pathname === href : pathname === href || pathname.startsWith(href + "/"));
  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-300">
      <Link href="/admin/dashboard" className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-teal-400 via-brand to-teal-800 text-xs font-bold text-white shadow-lg shadow-teal-900/40">
          PD
        </span>
        <span>
          <span className="block font-display text-base font-semibold text-white">Admin Console</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Property Dealer</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Admin navigation">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">{group.label}</p>
            <ul className="mt-2 space-y-1">
              {group.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active ? "bg-white/10 text-white shadow-sm" : "text-slate-400 hover:bg-white/5 hover:text-white"
                      }`}
                      aria-current={active ? "page" : undefined}
                    >
                      <span className={active ? "text-teal-300" : "text-slate-500 group-hover:text-slate-300"}>
                        <NavIcon name={item.icon} />
                      </span>
                      <span className="flex-1">{item.label}</span>
                      {item.href === "/admin/inquiries" && unreadCount > 0 ? (
                        <span className="rounded-full bg-teal-400/15 px-2 py-0.5 text-[10px] font-bold text-teal-300">{unreadCount}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-brand text-sm font-semibold text-white">{initial}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-white">Administrator</span>
            <span className="block truncate text-[11px] text-slate-500">{email}</span>
          </span>
        </div>
        <form action={logoutAction} className="mt-2">
          <input type="hidden" name="csrf" value={csrf} />
          <button type="submit" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-300">
            <svg className="h-[18px] w-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 12H3m0 0 4-4m-4 4 4 4m6-10h5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-5" />
            </svg>
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminShell({ email, csrf, unreadCount, children }: { email: string; csrf: string; unreadCount: number; children: React.ReactNode }) {
  const pathname = usePathname() || "/admin/dashboard";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent email={email} csrf={csrf} unreadCount={unreadCount} pathname={pathname} />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-brand text-[11px] font-bold text-white">PD</span>
            <span className="font-display text-lg font-semibold text-slate-900">Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            aria-label="Open admin navigation"
            aria-expanded={open}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </header>

        {open ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button type="button" className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close admin navigation" />
            <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
              <SidebarContent email={email} csrf={csrf} unreadCount={unreadCount} pathname={pathname} />
            </div>
          </div>
        ) : null}

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
