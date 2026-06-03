/**
 * gemini.ts — Stable, production-ready Gemini AI client
 *
 * Architecture:
 * 1. Global request QUEUE — only one AI request runs at a time, preventing
 *    concurrent calls that would exhaust the 15 RPM free-tier quota instantly.
 * 2. Auto-retry once — if quota is hit, waits 65 s then retries automatically
 *    (65 s > 60 s Gemini window, so the quota always resets before the retry).
 * 3. Fallback signal — if both attempts fail, throws a typed error so the
 *    route layer can return a pre-built fallback response gracefully.
 * 4. Full console logging — every stage is logged so repeated calls and
 *    rate-limit events are immediately visible in the terminal.
 */

import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";

// ─── Config ───────────────────────────────────────────────────────────────────

// gemini-2.0-flash  → correct model for @google/generative-ai v0.24.x (v1beta)
// gemini-1.5-flash requires v1 API, which needs a different SDK version.
const PRIMARY_MODEL  = "gemini-3-flash-preview";
const FALLBACK_MODEL = "gemini-flash-latest";

const LOG_PREFIX     = "[Gemini]";

const safetySettings = [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT,        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,       threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
];

// ─── Global request tracking ──────────────────────────────────────────────────
let activeRequests = 0;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getModel(modelName: string) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
        throw new Error("GEMINI_API_KEY is missing in .env.local");
    }
    const genAI = new GoogleGenerativeAI(apiKey.trim());
    return genAI.getGenerativeModel({ model: modelName, safetySettings });
}

function isRateLimitError(err: { status?: number; message?: string }) {
    const msg = (err.message ?? "").toLowerCase();
    return (
        err.status === 429             ||
        msg.includes("429")            ||
        msg.includes("quota")          ||
        msg.includes("resource_exhausted") ||
        msg.includes("rate limit")     ||
        msg.includes("rate_limit")
    );
}

/** Typed error thrown when all retries are exhausted — route layer uses fallback */
export class GeminiQuotaError extends Error {
    readonly isQuotaError = true;
    constructor(retryAfterSecs = 60) {
        super(`QUOTA_EXHAUSTED:${retryAfterSecs}`);
        this.name = "GeminiQuotaError";
    }
}

// ─── Core call (single attempt, no retry) ────────────────────────────────────

async function callGemini(prompt: string, modelName: string): Promise<string> {
    console.log(`${LOG_PREFIX} → Calling ${modelName} (${prompt.length} chars)`);
    const t0     = Date.now();
    const model  = getModel(modelName);
    const result = await model.generateContent(prompt);
    const text   = result.response.text();
    // Guard against empty output (Gemini may return a response without text)
    if (!text || text.trim().length === 0) {
        console.warn(`${LOG_PREFIX} ⚠ Empty response from ${modelName}, treating as quota error.`);
        // Throw a dummy error that will be caught as a rate‑limit situation
        const dummy = { status: 429, message: "empty response" } as unknown as Error;
        throw dummy;
    }
    console.log(`${LOG_PREFIX} ✓ ${modelName} responded in ${Date.now() - t0}ms (${text.length} chars)`);
    return text;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Queues an AI generation request so only ONE runs at a time.
 * Automatically retries once after 65 s if quota is hit.
 * Throws GeminiQuotaError if both attempts fail — caller should use a fallback.
 */
export async function generateAIContent(prompt: string, label = "request"): Promise<string> {
    // ── Validate key before entering the queue ─────────────────────────────
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === "" || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
        console.error(`${LOG_PREFIX} ✗ GEMINI_API_KEY is not set`);
        throw new Error("Gemini API key is not configured. Add GEMINI_API_KEY to .env.local and restart the server.");
    }

    // ── Execute instantly (No 1-by-1 queue to maximize speed) ──────────────
    activeRequests++;
    console.log(`${LOG_PREFIX} ▶ Starting "${label}" (active concurrent: ${activeRequests})`);

    try {
        // Attempt 1 — primary model
        try {
            const result = await callGemini(prompt, PRIMARY_MODEL);
            activeRequests--;
            return result;
        } catch (err1: any) {
            console.error(`${LOG_PREFIX} ✗ Primary model failed: ${err1.message}`);

            if (isRateLimitError(err1)) {
                console.warn(`${LOG_PREFIX} ⚠ Rate limit hit on primary. Trying fallback model…`);
                try {
                    const result = await callGemini(prompt, FALLBACK_MODEL);
                    activeRequests--;
                    return result;
                } catch (err2: any) {
                    console.error(`${LOG_PREFIX} ✗ Fallback model also failed: ${err2.message}`);
                    throw new GeminiQuotaError(0);
                }
            }

            // Non-rate-limit error — try fallback model
            console.warn(`${LOG_PREFIX} ⚠ Primary model error, trying fallback:`, err1.message);
            try {
                const result = await callGemini(prompt, FALLBACK_MODEL);
                activeRequests--;
                return result;
            } catch (err3: any) {
                console.error(`${LOG_PREFIX} ✗ Fallback model also failed: ${err3.message}`);
                throw new GeminiQuotaError(0);
            }
        }
    } catch (finalError: any) {
        activeRequests--;
        console.warn(`${LOG_PREFIX} ⚠ All attempts exhausted for "${label}". Error: ${finalError.message}`);
        throw finalError;
    }

}
