"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { whatsappLink } from "@shared/format";
import { t } from "@shared/i18n";
import type { Lang, PublicUser, Settings } from "@shared/types";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { PresenceHeartbeat } from "@/components/account/PresenceHeartbeat";

export function SiteHeader({ settings, user = null, lang = "en" }: { settings: Settings; user?: PublicUser | null; lang?: Lang }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const tr = (key: string) => t(lang, key);
  const phone = String(settings.phone || "").trim();
  const email = String(settings.email || "").trim();
  const whatsapp = whatsappLink(settings.whatsappNumber, "Hello, I am interested in a property.");
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);

  const nav = [
    { href: "/", label: tr("nav.home") },
    { href: "/properties", label: tr("nav.properties") },
    { href: "/services", label: tr("nav.services") },
    { href: "/about", label: tr("nav.about") },
    { href: "/contact", label: tr("nav.contact") },
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const initial = (user?.name || user?.email || "?").trim().charAt(0).toUpperCase();
  const firstName = (user?.name || "").trim().split(/\s+/)[0] || "Account";

  useEffect(() => {
    setOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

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
      {user ? <PresenceHeartbeat /> : null}
      <div className="hidden bg-slate-950 text-slate-300 md:block">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[11px]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              {tr("top.verified")}
            </span>
            <span className="text-slate-700" aria-hidden="true">|</span>
            <span>Dhaka &middot; Gazipur</span>
          </div>
          <div className="flex items-center gap-4">
            {phone ? <a href={`tel:${phone}`} className="font-medium tracking-wide text-slate-200 hover:text-white">{phone}</a> : null}
            {email ? <a href={`mailto:${email}`} className="hidden break-all text-slate-400 hover:text-white sm:inline">{email}</a> : null}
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
              <span className="hidden truncate text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400 md:block">{tr("brand.tagline")}</span>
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
            <div className="hidden lg:block">
              <LanguageSwitcher lang={lang} />
            </div>
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener"
                className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-200 hover:bg-teal-50 hover:text-brand xl:inline-flex"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-5l-4 4v-4Z" />
                </svg>
                {tr("common.whatsapp")}
              </a>
            ) : null}

            {user ? (
              <div className="relative hidden lg:block" ref={accountRef}>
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
                        {tr("common.myAccount")}
                        {unread > 0 ? (
                          <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{unread} new</span>
                        ) : null}
                      </Link>
                      <Link href="/contact" role="menuitem" className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                        <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h8M8 14h5m-9 6 3.5-3.5H19a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12Z" /></svg>
                        {tr("common.sendInquiry")}
                      </Link>
                      <Link href="/properties" role="menuitem" className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                        <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" /></svg>
                        {tr("common.browseProperties")}
                      </Link>
                    </div>
                    <div className="border-t border-slate-100 p-1.5">
                      <button type="button" role="menuitem" onClick={signOut} disabled={signingOut} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-60">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 12H3m0 0 4-4m-4 4 4 4m6-10h5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-5" /></svg>
                        {signingOut ? tr("common.signingOut") : tr("common.signOut")}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="hidden items-center gap-1.5 lg:flex">
                <Link href="/signin" className="inline-flex min-h-[40px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand">
                  {tr("common.signIn")}
                </Link>
                <Link href="/signup" className="btn-primary !min-h-[40px] !px-4">{tr("common.getStarted")}</Link>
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

      </header>

      <div
        id="mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!open}
        className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`}
      >
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={open ? 0 : -1}
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          className={`absolute right-0 top-0 flex h-full w-[min(88vw,360px)] flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out ${open ? "visible translate-x-0" : "invisible translate-x-full"}`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-400 via-brand to-teal-800 text-xs font-bold text-white shadow-md">PD</span>
              <div className="min-w-0">
                <p className="truncate font-display text-base font-semibold text-slate-900">{settings.siteName}</p>
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">{tr("menu.title")}</p>
              </div>
              <div className="ml-auto">
                <LanguageSwitcher lang={lang} compact />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{tr("menu.explore")}</p>
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {nav.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition ${active ? "bg-teal-50 text-brand" : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"}`}
                    aria-current={active ? "page" : undefined}
                  >
                    {link.label}
                    <svg className={`h-4 w-4 ${active ? "text-brand" : "text-slate-300"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9 6 6 6-6 6" />
                    </svg>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{tr("menu.accountSection")}</p>
              {user ? (
                <>
                  <Link href="/account" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3">
                    <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-brand text-sm font-semibold text-white">
                      {initial}
                      {unread > 0 ? <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-400" aria-hidden="true" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{user.name}</span>
                      <span className="block truncate text-xs text-slate-500">{user.email}</span>
                    </span>
                    {unread > 0 ? <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{unread} new</span> : null}
                  </Link>
                  <div className="mt-3 grid gap-2">
                    <Link href="/account" onClick={() => setOpen(false)} className="btn-outline justify-center">{tr("common.myAccount")}</Link>
                    <Link href="/contact" onClick={() => setOpen(false)} className="btn-outline justify-center">{tr("common.sendInquiry")}</Link>
                    <button
                      type="button"
                      onClick={signOut}
                      disabled={signingOut}
                      className="btn-outline justify-center !border-red-200 !text-red-600 hover:!border-red-600 hover:!bg-red-600"
                    >
                      {signingOut ? tr("common.signingOut") : tr("common.signOut")}
                    </button>
                  </div>
                </>
              ) : (
                <div className="grid gap-2">
                  <Link href="/signin" onClick={() => setOpen(false)} className="btn-outline justify-center">{tr("common.signIn")}</Link>
                  <Link href="/signup" onClick={() => setOpen(false)} className="btn-primary justify-center">{tr("common.createAccount")}</Link>
                </div>
              )}
            </div>

            {phone || whatsapp ? (
              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                {phone ? (
                  <a href={`tel:${phone}`} className="btn-outline justify-center !min-h-[44px]">{tr("common.call")}</a>
                ) : (
                  <Link href="/contact" onClick={() => setOpen(false)} className="btn-outline justify-center !min-h-[44px]">{tr("nav.contact")}</Link>
                )}
                {whatsapp ? (
                  <a href={whatsapp} target="_blank" rel="noopener" className="btn-primary justify-center !min-h-[44px]">{tr("common.whatsapp")}</a>
                ) : (
                  <Link href="/contact" onClick={() => setOpen(false)} className="btn-primary justify-center !min-h-[44px]">{tr("common.sendInquiry")}</Link>
                )}
              </div>
            ) : (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <Link href="/contact" onClick={() => setOpen(false)} className="btn-primary justify-center !min-h-[44px]">{tr("common.sendInquiry")}</Link>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-xs text-slate-500">
            {tr("menu.confidence")}
          </div>
        </aside>
      </div>
    </>
  );
}
