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
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000);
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
  // Friend requests: 10 per hour
  FRIEND_REQUEST: { limit: 10, windowMs: 60 * 60 * 1000 },
  // Profile updates: 5 per 15 minutes
  PROFILE_UPDATE: { limit: 5, windowMs: 15 * 60 * 1000 },
  // Image uploads: 20 per hour
  IMAGE_UPLOAD: { limit: 20, windowMs: 60 * 60 * 1000 },
  // Comments: 30 per 15 minutes
  COMMENT: { limit: 30, windowMs: 15 * 60 * 1000 },
  // Reactions: 60 per 15 minutes
  REACTION: { limit: 60, windowMs: 15 * 60 * 1000 },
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
 * Helper to create rate limit error response
 */
export function createRateLimitResponse(resetAt: number) {
  const retryAfter = Math.ceil((resetAt - Date.now()) / 1000);
  return new Response(
    JSON.stringify({
      error: "too many requests. please try again later.",
      retryAfter,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": retryAfter.toString(),
      },
    },
  );
}

export default rateLimiter;

