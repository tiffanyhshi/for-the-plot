/**
 * Simple in-memory rate limiter
 * For production, consider using Redis or Upstash
 */

import { logger } from "@/lib/services/logger.service";

const log = logger.child({ module: "rate-limiter" });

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

    // If limit exceeded - LOG IT
    if (entry.count >= limit) {
      log.warn("Rate limit blocked", {
        key,
        count: entry.count,
        limit,
        resetsInSeconds: Math.ceil((entry.resetAt - now) / 1000),
      });
      return { allowed: false, remaining: 0, resetAt: entry.resetAt };
    }

    // Increment count
    entry.count++;
    this.store.set(key, entry);

    // Log if getting close to limit (80% threshold)
    const percentUsed = (entry.count / limit) * 100;
    if (percentUsed >= 80) {
      log.info("Rate limit warning - approaching limit", {
        key,
        percentUsed: Math.round(percentUsed),
        count: entry.count,
        limit,
      });
    }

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
   * Get statistics about current rate limit state
   * Useful for monitoring/debugging
   */
  getStats() {
    const now = Date.now();
    const stats: Record<string, { count: number; limit: number; resetIn: number }> = {};

    for (const [key, entry] of this.store.entries()) {
      if (entry.resetAt > now) {
        stats[key] = {
          count: entry.count,
          limit: 0, // Will need to be populated by caller
          resetIn: Math.ceil((entry.resetAt - now) / 1000), // seconds
        };
      }
    }

    return stats;
  }

  /**
   * Get total number of active rate limit entries
   */
  getActiveCount(): number {
    const now = Date.now();
    let count = 0;
    for (const [, entry] of this.store.entries()) {
      if (entry.resetAt > now) count++;
    }
    return count;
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
  // Friend requests: 100 per hour (very generous for social app)
  FRIEND_REQUEST: { limit: 100, windowMs: 60 * 60 * 1000 },
  // Profile updates: 25 per 5 minutes (allows rapid tweaking)
  PROFILE_UPDATE: { limit: 25, windowMs: 5 * 60 * 1000 },
  // Image uploads: 100 per 5 minutes (great for bulk uploads)
  IMAGE_UPLOAD: { limit: 100, windowMs: 5 * 60 * 1000 },
  // Comments: 100 per 10 minutes (active conversations)
  COMMENT: { limit: 100, windowMs: 10 * 60 * 1000 },
  // Reactions: 500 per 5 minutes (rapid-fire congrats!)
  REACTION: { limit: 500, windowMs: 5 * 60 * 1000 },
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

// Export for monitoring/debugging
export { rateLimiter };
