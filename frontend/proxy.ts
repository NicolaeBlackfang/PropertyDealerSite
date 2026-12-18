import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(req: NextRequest) {
  // Reject cross-site state changes for every API route and server action.
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = String(req.headers.get("origin") || "").trim();
    const host = String(req.headers.get("x-forwarded-host") || req.headers.get("host") || "")
      .split(",")[0]
      .trim();
    let sameOrigin = true;
    if (origin) {
      try {
        const parsed = new URL(origin);
        sameOrigin = Boolean(host) && parsed.host === host && (parsed.protocol === "http:" || parsed.protocol === "https:");
      } catch {
        sameOrigin = false;
      }
    }
    const fetchSite = String(req.headers.get("sec-fetch-site") || "").trim();
    if (fetchSite === "cross-site") sameOrigin = false;
    if (!sameOrigin) return new NextResponse("Forbidden", { status: 403 });
  }

  const res = NextResponse.next();
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  res.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  // CSP kept pragmatic for Next.js (allows inline styles/scripts Next may emit). Tighten further with nonces in production if needed.
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' https://fonts.gstatic.com data:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "connect-src 'self' ws: wss:",
    "frame-src https://www.google.com https://maps.google.com",
  ].join("; ");
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
