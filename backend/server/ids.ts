import crypto from "crypto";

export function uid(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
}

export function stableImageId(seed: string) {
  return "img_" + crypto.createHash("sha1").update(String(seed)).digest("hex").slice(0, 12);
}

export function safeEqual(a: unknown, b: unknown) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (aa.length !== bb.length) return false;
  return crypto.timingSafeEqual(aa, bb);
}
