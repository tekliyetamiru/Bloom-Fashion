/**
 * Rate limiter. Uses Upstash Redis (shared across serverless instances) when
 * UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set; otherwise falls back to
 * per-process memory (fine for local development only).
 * Fixed window: INCR a key per window and EXPIRE it.
 */
const mem = new Map<string, number[]>();

function memoryLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (mem.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) { mem.set(key, recent); return false; }
  recent.push(now); mem.set(key, recent);
  if (mem.size > 5000) for (const [k, v] of mem) if (!v.some((t) => now - t < windowMs)) mem.delete(k);
  return true;
}

export async function rateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return memoryLimit(key, max, windowMs);
  const windowId = Math.floor(Date.now() / windowMs);
  const k = `rl:${key}:${windowId}`;
  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", k], ["PEXPIRE", k, windowMs, "NX"]]), cache: "no-store",
    });
    const data = await res.json();
    const count = Number(data?.[0]?.result);
    if (!res.ok || Number.isNaN(count)) return memoryLimit(key, max, windowMs); // Redis hiccup: degrade, don't lock everyone out
    return count <= max;
  } catch {
    return memoryLimit(key, max, windowMs);
  }
}
