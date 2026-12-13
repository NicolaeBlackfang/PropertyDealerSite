"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { whatsappLink } from "@/lib/shared/format";
import type { PublicUser, Settings } from "@/lib/shared/types";

export function SiteHeader({ settings, user = null }: { settings: Settings; user?: PublicUser | null }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);

  const nav = [
    { href: "/", label: "Home" },
    { href: "/properties", label: "Properties" },
    { href: "/services", label: "Services" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const initial = (user?.name || user?.email || "?").trim().charAt(0).toUpperCase();
  const firstName = (user?.name || "").trim().split(/\s+/)[0] || "Account";

  useEffect(() => {
    setOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    let cancelled = false;
    fetch("/api/inquiries/unread", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.ok) setUnread(Number(data.count) || 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id, pathname]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setSigningOut(false);
      setAccountOpen(false);
      setOpen(false);
      router.push("/");
      router.refresh();
    }
  }

  return (
    <>
      <div className="hidden bg-slate-950 text-slate-300 md:block">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[11px]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              Verified local property dealer
            </span>
            <span className="text-slate-700" aria-hidden="true">|</span>
            <span>Dhaka &middot; Gazipur</span>
          </div>
          <div className="flex items-center gap-4">
            {settings.phone ? <a href={`tel:${settings.phone}`} className="font-medium tracking-wide text-slate-200 hover:text-white">{settings.phone}</a> : null}
            {settings.email ? <a href={`mailto:${settings.email}`} className="hidden text-slate-400 hover:text-white sm:inline">{settings.email}</a> : null}
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70">
        <div className="container-page flex h-[68px] items-center justify-between gap-3 sm:h-[76px] sm:gap-5">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 via-brand to-teal-800 text-sm font-bold text-white shadow-lg shadow-teal-900/25 ring-1 ring-white/20">
              PD
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">{settings.siteName}</span>
              <span className="hidden truncate text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400 md:block">Buy &middot; Sell &middot; Rent</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {nav.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition ${active ? "bg-teal-50 text-brand" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
                  aria-current={active ? "page" : undefined}
                >
                  {link.label}
                  {active ? <span className="absolute inset-x-3.5 -bottom-[13px] h-0.5 rounded-full bg-brand" aria-hidden="true" /> : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={whatsappLink(settings.whatsappNumber, "Hello, I am interested in a property.")}
              target="_blank"
              rel="noopener"
              className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-200 hover:bg-teal-50 hover:text-brand xl:inline-flex"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-5l-4 4v-4Z" />
              </svg>
              WhatsApp
            </a>

            {user ? (
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((value) => !value)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 transition hover:border-teal-200 hover:bg-teal-50/40"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                >
                  <span className="relative grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-brand text-xs font-semibold text-white">
                    {initial}
                    {unread > 0 ? <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-400" aria-hidden="true" /> : null}
                  </span>
                  <span className="hidden max-w-[110px] truncate text-sm font-medium text-slate-800 lg:inline">{firstName}</span>
                  <svg className={`h-4 w-4 text-slate-400 transition ${accountOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {accountOpen ? (
                  <div role="menu" className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
                    <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-brand text-sm font-semibold text-white">{initial}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                      </div>
                    </div>
                    <div className="p-1.5">
                      <Link href="/account" role="menuitem" className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                        <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 14a7 7 0 0 0-7 7h14a7 7 0 0 0-7-7Z" /></svg>
                        My account
                        {unread > 0 ? (
                          <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{unread} new</span>
                        ) : null}
                      </Link>
                      <Link href="/contact" role="menuitem" className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                        <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h8M8 14h5m-9 6 3.5-3.5H19a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12Z" /></svg>
                        Send an inquiry
                      </Link>
                      <Link href="/properties" role="menuitem" className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                        <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" /></svg>
                        Browse properties
                      </Link>
                    </div>
                    <div className="border-t border-slate-100 p-1.5">
                      <button type="button" role="menuitem" onClick={signOut} disabled={signingOut} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-60">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 12H3m0 0 4-4m-4 4 4 4m6-10h5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-5" /></svg>
                        {signingOut ? "Signing out..." : "Sign out"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link href="/signin" className="inline-flex min-h-[40px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand">
                  Sign in
                </Link>
                <Link href="/signup" className="btn-primary !min-h-[40px] !px-4">Get started</Link>
              </div>
            )}

            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((value) => !value)}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                {open ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M6 6l12 12M18 6 6 18" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
        <div className="h-px w-full bg-gradient-to-r from-transparent via-brand/30 to-transparent" aria-hidden="true" />

        {open ? (
          <div id="mobile-nav" className="border-t border-slate-200 bg-white lg:hidden">
            <nav className="container-page flex flex-col py-3" aria-label="Mobile navigation">
              {nav.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-xl px-3 py-3 text-sm font-medium transition ${active ? "bg-teal-50 text-brand" : "text-slate-700 hover:bg-slate-50"}`}
                    aria-current={active ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <div className="mt-3 border-t border-slate-100 pt-3">
                {user ? (
                  <>
                    <Link href="/account" className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-brand text-sm font-semibold text-white">{initial}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-slate-900">{user.name}</span>
                        <span className="block truncate text-xs text-slate-500">{user.email}</span>
                      </span>
                    </Link>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <Link href="/account" className="btn-outline">My account</Link>
                      <button type="button" onClick={signOut} disabled={signingOut} className="btn-outline !border-red-200 !text-red-600 hover:!border-red-600 hover:!bg-red-600">
                        {signingOut ? "Signing out..." : "Sign out"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link href="/signin" className="btn-outline">Sign in</Link>
                    <Link href="/signup" className="btn-primary">Create account</Link>
                  </div>
                )}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                <a href={`tel:${settings.phone}`} className="btn-outline !min-h-[42px]">Call</a>
                <a href={whatsappLink(settings.whatsappNumber, "Hello, I am interested in a property.")} target="_blank" rel="noopener" className="btn-primary !min-h-[42px]">WhatsApp</a>
              </div>
            </nav>
          </div>
        ) : null}
      </header>
    </>
  );
}
