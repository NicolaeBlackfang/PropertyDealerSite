/**
 * Google Maps share links use `X-Frame-Options: SAMEORIGIN`, so putting them
 * directly in an iframe renders a blank/refused frame. This converts the links
 * admins normally copy from Google Maps into a URL that can actually be embedded.
 */
function isGoogleMapsHost(host: string) {
  const h = host.toLowerCase().replace(/^www\./, "");
  if (h === "google.com" || h === "maps.google.com") return true;
  return /^(maps\.)?google\.[a-z.]+$/.test(h);
}

export function toGoogleMapsEmbedUrl(value: unknown): string {
  let raw = String(value ?? "").trim();
  if (!raw) return "";

  // Accept the full iframe snippet from Google Maps → Share → Embed a map.
  const iframeSrc = raw.match(/<iframe[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
  if (iframeSrc) raw = iframeSrc[1].trim();
  raw = raw.replace(/^&quot;|&quot;$/g, "").trim();

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "";
  url.protocol = "https:";

  // Already embeddable: /maps/embed?pb=… or …?output=embed
  if (url.pathname === "/maps/embed" || url.searchParams.get("output") === "embed") {
    return url.toString();
  }

  if (!isGoogleMapsHost(url.hostname)) {
    // Keep other providers working (e.g. an OpenStreetMap iframe URL).
    return url.toString();
  }

  const full = `${url.pathname}${url.search}${url.hash}`;
  const pin = full.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const center = url.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const coords = pin || center;
  if (coords) {
    const embed = new URL("https://www.google.com/maps");
    embed.searchParams.set("q", `${coords[1]},${coords[2]}`);
    embed.searchParams.set("z", "16");
    embed.searchParams.set("output", "embed");
    return embed.toString();
  }

  const place = url.pathname.match(/\/place\/([^/]+)/)?.[1];
  const query = url.searchParams.get("q") || (place ? decodeURIComponent(place).replace(/\+/g, " ") : "");
  if (query) {
    const embed = new URL("https://www.google.com/maps");
    embed.searchParams.set("q", query);
    embed.searchParams.set("output", "embed");
    return embed.toString();
  }

  return "";
}
