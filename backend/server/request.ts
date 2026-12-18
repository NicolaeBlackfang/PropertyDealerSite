import crypto from "crypto";
import net from "net";
import { SESSION_SECRET } from "./config";

type HeadersLike = { get(name: string): string | null };

function validIp(value: string): string {
  const candidate = value.trim().replace(/^\[|\]$/g, "").split("%")[0];
  return net.isIP(candidate) ? candidate : "";
}

/**
 * Resolve the client address only long enough to derive an abuse-prevention
 * key. The address is never stored in logs/files and is never shown in the UI.
 *
 * IP_TRUST_MODE:
 *   none        - use only Next.js's direct socket address (safest default)
 *   cloudflare  - trust CF-Connecting-IP (only behind Cloudflare)
 *   x-real-ip   - trust X-Real-IP (only when your own reverse proxy overwrites it)
 *   xff         - trust X-Forwarded-For and skip TRUST_PROXY_HOPS trusted hops
 *
 * A raw X-Forwarded-For value is never trusted by default. Lock down the
 * origin so only your real proxy can reach it when using a header-based mode.
 */
function resolvedIp(headers: HeadersLike, directIp?: string): string {
  const mode = String(process.env.IP_TRUST_MODE || "none").trim().toLowerCase();
  const direct = validIp(directIp || "");

  if (mode === "cloudflare") {
    const cf = validIp(headers.get("cf-connecting-ip") || "");
    if (cf) return cf;
  } else if (mode === "x-real-ip") {
    const real = validIp(headers.get("x-real-ip") || "");
    if (real) return real;
  } else if (mode === "xff") {
    const chain = String(headers.get("x-forwarded-for") || "")
      .split(",")
      .map((part) => validIp(part))
      .filter(Boolean);
    const hops = Math.max(1, Math.min(Number(process.env.TRUST_PROXY_HOPS) || 1, chain.length || 1));
    const index = Math.max(0, chain.length - 1 - hops);
    if (chain.length) return chain[index];
  }

  return direct || "unknown";
}

/** One-way, process-local key for rate limiting. Never persisted or displayed. */
export function clientRateKey(req: Request | { headers: HeadersLike; ip?: string }): string {
  const candidate = resolvedIp(req.headers, (req as { ip?: string }).ip);
  return crypto.createHmac("sha256", SESSION_SECRET).update(`rate:${candidate}`).digest("hex").slice(0, 32);
}

export function clientUserAgent(req: Request): string {
  return req.headers.get("user-agent")?.trim().slice(0, 300) || "";
}
