// In-memory sliding window rate limiter
// Limits brute-force password guessing on /api/auth/login and /api/vault/unlock

interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean up stale entries every 10 minutes to avoid memory leaks
setInterval(() => {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  for (const [key, record] of rateLimitStore.entries()) {
    record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);
    if (record.timestamps.length === 0) {
      rateLimitStore.delete(key);
    }
  }
}, 10 * 60 * 1000);

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTimeMs: number;
}

/**
 * Enforces rate limiting on sensitive password routes.
 * Default: Max 5 attempts per IP per 15-minute window.
 */
export function checkRateLimit(
  ip: string,
  action: "login" | "vault",
  maxAttempts = 5,
  windowMs = 15 * 60 * 1000
): RateLimitResult {
  const now = Date.now();
  const key = `${action}:${ip}`;

  let record = rateLimitStore.get(key);
  if (!record) {
    record = { timestamps: [] };
    rateLimitStore.set(key, record);
  }

  // Filter timestamps to only keep those within the current sliding window
  record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  if (record.timestamps.length >= maxAttempts) {
    const oldestTimestamp = record.timestamps[0];
    const resetTimeMs = oldestTimestamp + windowMs - now;
    return {
      allowed: false,
      remaining: 0,
      resetTimeMs: Math.max(resetTimeMs, 0),
    };
  }

  // Record this attempt
  record.timestamps.push(now);
  const remaining = maxAttempts - record.timestamps.length;

  return {
    allowed: true,
    remaining,
    resetTimeMs: windowMs,
  };
}

/**
 * Helper to extract client IP address from incoming Request headers
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "127.0.0.1";
}
