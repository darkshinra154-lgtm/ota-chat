/**
 * Sliding-window in-memory rate limiter for REST endpoints and AI jobs.
 */
export class RateLimiter {
  constructor() {
    this.buckets = new Map();
  }

  consume(key, limit, windowMs) {
    const now = Date.now();
    const cutoff = now - windowMs;
    const hits = (this.buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (hits.length >= limit) {
      const retryAfterMs = Math.max(1000, hits[0] + windowMs - now);
      return { allowed: false, remaining: 0, retryAfterMs };
    }
    hits.push(now);
    this.buckets.set(key, hits);
    return { allowed: true, remaining: Math.max(0, limit - hits.length), retryAfterMs: 0 };
  }

  cleanup(maxAgeMs = 24 * 60 * 60 * 1000) {
    const cutoff = Date.now() - maxAgeMs;
    for (const [key, hits] of this.buckets.entries()) {
      const filtered = hits.filter((ts) => ts > cutoff);
      if (filtered.length === 0) this.buckets.delete(key);
      else this.buckets.set(key, filtered);
    }
  }
}
