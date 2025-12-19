import { RateLimitEntry, RateLimitResult } from './types';

// Simple in-memory rate limiter
// In production, consider using Redis or a database
class RateLimiter {
  private limits: Map<string, RateLimitEntry> = new Map();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number = 10, windowMs: number = 60 * 60 * 1000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    
    // Clean up old entries every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  check(identifier: string): RateLimitResult {
    const now = Date.now();
    const entry = this.limits.get(identifier);

    if (!entry) {
      // First request from this identifier
      this.limits.set(identifier, {
        ip: identifier,
        count: 1,
        firstRequest: now,
        lastRequest: now,
      });

      return {
        allowed: true,
        remaining: this.maxRequests - 1,
        resetAt: now + this.windowMs,
      };
    }

    // Check if window has expired
    if (now - entry.firstRequest > this.windowMs) {
      // Reset the window
      this.limits.set(identifier, {
        ip: identifier,
        count: 1,
        firstRequest: now,
        lastRequest: now,
      });

      return {
        allowed: true,
        remaining: this.maxRequests - 1,
        resetAt: now + this.windowMs,
      };
    }

    // Within the window, check count
    if (entry.count >= this.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: entry.firstRequest + this.windowMs,
      };
    }

    // Increment count
    entry.count++;
    entry.lastRequest = now;
    this.limits.set(identifier, entry);

    return {
      allowed: true,
      remaining: this.maxRequests - entry.count,
      resetAt: entry.firstRequest + this.windowMs,
    };
  }

  private cleanup() {
    const now = Date.now();
    const toDelete: string[] = [];

    this.limits.forEach((entry, key) => {
      if (now - entry.lastRequest > this.windowMs) {
        toDelete.push(key);
      }
    });

    toDelete.forEach(key => this.limits.delete(key));
  }

  reset(identifier: string) {
    this.limits.delete(identifier);
  }

  getStats(identifier: string): RateLimitEntry | null {
    return this.limits.get(identifier) || null;
  }
}

// Create a singleton instance
export const rateLimiter = new RateLimiter(10, 60 * 60 * 1000); // 10 requests per hour

// Helper to get client IP from request
export function getClientIp(request: Request): string {
  // Try to get IP from headers (works with proxies like Vercel)
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }

  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }

  // Fallback (won't work in serverless environments)
  return 'unknown';
}

