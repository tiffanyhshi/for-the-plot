/**
 * Simple in-memory rate limiter
 * For production, consider using Redis or Upstash
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

class RateLimiter {
  private store = new Map<string, RateLimitEntry>();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(
      () => {
        this.cleanup();
      },
      5 * 60 * 1000,
    );
  }

  /**
   * Check if a request should be rate limited
   * @param key - Unique identifier (e.g., userId:action)
   * @param limit - Maximum number of requests
   * @param windowMs - Time window in milliseconds
   * @returns { allowed: boolean, remaining: number, resetAt: number }
   */
  check(
    key: string,
    limit: number,
    windowMs: number,
  ): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now();
    const entry = this.store.get(key);

    // If no entry or expired, create new one
    if (!entry || entry.resetAt <= now) {
      const resetAt = now + windowMs;
      this.store.set(key, { count: 1, resetAt });
      return { allowed: true, remaining: limit - 1, resetAt };
    }

    // If limit exceeded
    if (entry.count >= limit) {
      return { allowed: false, remaining: 0, resetAt: entry.resetAt };
    }

    // Increment count
    entry.count++;
    this.store.set(key, entry);
    return { allowed: true, remaining: limit - entry.count, resetAt: entry.resetAt };
  }

  /**
   * Clean up expired entries
   */
  private cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.resetAt <= now) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Clear all entries (for testing)
   */
  clear() {
    this.store.clear();
  }

  /**
   * Destroy the rate limiter and clean up resources
   */
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.clear();
  }
}

// Create singleton instance
const rateLimiter = new RateLimiter();

// Rate limit configurations
export const RATE_LIMITS = {
  // Friend requests: 20 per hour (relaxed from 10)
  FRIEND_REQUEST: { limit: 20, windowMs: 60 * 60 * 1000 },
  // Profile updates: 10 per 5 minutes (relaxed from 5 per 15 min)
  PROFILE_UPDATE: { limit: 10, windowMs: 5 * 60 * 1000 },
  // Image uploads: 30 per 5 minutes (relaxed from 20 per hour)
  IMAGE_UPLOAD: { limit: 30, windowMs: 5 * 60 * 1000 },
  // Comments: 50 per 5 minutes (relaxed from 30 per 15 min)
  COMMENT: { limit: 50, windowMs: 5 * 60 * 1000 },
  // Reactions: 100 per 5 minutes (relaxed from 60 per 15 min)
  REACTION: { limit: 100, windowMs: 5 * 60 * 1000 },
};

/**
 * Rate limit a request
 * @param userId - User ID
 * @param action - Action name (e.g., 'friend-request', 'image-upload')
 * @param config - Rate limit configuration
 * @returns { allowed: boolean, remaining: number, resetAt: number }
 */
export function checkRateLimit(
  userId: string,
  action: keyof typeof RATE_LIMITS,
  config = RATE_LIMITS[action],
): { allowed: boolean; remaining: number; resetAt: number } {
  const key = `${userId}:${action}`;
  return rateLimiter.check(key, config.limit, config.windowMs);
}

/**
 * Helper to create rate limit error response with friendly message
 */
export function createRateLimitResponse(resetAt: number) {
  const retryAfterSeconds = Math.ceil((resetAt - Date.now()) / 1000);
  const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60);

  // Create friendly message
  let message = "whoa there! slow down a bit.";
  if (retryAfterSeconds < 60) {
    message += ` try again in ${retryAfterSeconds} second${retryAfterSeconds === 1 ? "" : "s"}.`;
  } else {
    message += ` try again in ${retryAfterMinutes} minute${retryAfterMinutes === 1 ? "" : "s"}.`;
  }

  return new Response(
    JSON.stringify({
      error: message,
      retryAfter: retryAfterSeconds,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": retryAfterSeconds.toString(),
      },
    },
  );
}

export default rateLimiter;
