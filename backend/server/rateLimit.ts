type Entry = { count: number; resetAt: number };
const hits = new Map<string, Entry>();

export function rateLimit(key: string, { windowMs, max }: { windowMs: number; max: number }) {
  const now = Date.now();
  if (Math.random() < 0.02) {
    for (const [k, v] of hits) if (!v || v.resetAt <= now) hits.delete(k);
    if (hits.size > 10000) hits.clear();
  }
  const entry = hits.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + windowMs; }
  entry.count += 1;
  hits.set(key, entry);
  const remaining = Math.max(0, max - entry.count);
  return { ok: entry.count <= max, remaining, resetAt: entry.resetAt };
}
