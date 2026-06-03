/**
 * Server-side in-memory rate limiter for the Gemini API.
 *
 * Gemini free-tier limits (gemini-2.0-flash):
 *   - 15 requests per minute (RPM)
 *   - 1,500 requests per day (RPD)
 *
 * Strategy: sliding-window counter.
 * We keep a timestamp log of the last N requests.
 * Before each request we drop timestamps older than 60 s,
 * then check if the count is below the RPM cap.
 */

const RPM_LIMIT = 14;          // stay 1 below the hard limit for safety
const WINDOW_MS = 60_000;      // 60-second sliding window

// Shared across all requests in the same Node.js process
const requestTimestamps: number[] = [];

export interface RateLimitResult {
    allowed: boolean;
    retryAfterMs: number;  // 0 when allowed
    requestsUsed: number;
    requestsLimit: number;
}

export function checkRateLimit(): RateLimitResult {
    const now = Date.now();

    // Remove timestamps outside the sliding window
    while (requestTimestamps.length > 0 && requestTimestamps[0] < now - WINDOW_MS) {
        requestTimestamps.shift();
    }

    const requestsUsed = requestTimestamps.length;

    if (requestsUsed >= RPM_LIMIT) {
        // Earliest timestamp in window + 60 s = when next slot opens
        const oldestTs    = requestTimestamps[0];
        const retryAfterMs = (oldestTs + WINDOW_MS) - now + 500; // +500 ms buffer
        return { allowed: false, retryAfterMs, requestsUsed, requestsLimit: RPM_LIMIT };
    }

    // Record this request
    requestTimestamps.push(now);
    return { allowed: true, retryAfterMs: 0, requestsUsed: requestsUsed + 1, requestsLimit: RPM_LIMIT };
}
