/**
 * /api/generate/route.ts
 *
 * Bulletproof AI generation endpoint.
 * - Always returns HTTP 200 with `content` (real or fallback).
 * - Never returns 500 for AI quota errors — uses pre-built fallback content.
 * - Logs every request, quota event, and fallback activation.
 * - Server-side rate limiter prevents >14 RPM before even touching Gemini.
 */

import { NextRequest, NextResponse } from "next/server";
import { generateAIContent, GeminiQuotaError } from "@/lib/gemini";
import { checkRateLimit } from "@/lib/rate-limiter";
import {
    FALLBACK_SUMMARY,
    FALLBACK_EXPERIENCE,
    FALLBACK_SKILLS,
    FALLBACK_COVER_LETTER,
    FALLBACK_INTERVIEW_QUESTIONS,
    FALLBACK_TAILORING,
    FALLBACK_ATS_ANALYSIS,
} from "@/lib/fallback-responses";

// ─── Fallback selector ────────────────────────────────────────────────────────
function getFallback(type: string, section?: string) {
    if (type === "resume") {
        if (section === "summary") return { content: FALLBACK_SUMMARY };
        if (section === "experience") return { content: FALLBACK_EXPERIENCE };
        if (section === "skills") return { content: FALLBACK_SKILLS };
        return { content: FALLBACK_SUMMARY };
    }
    if (type === "cover-letter") return { content: FALLBACK_COVER_LETTER };
    if (type === "interview") return { content: FALLBACK_INTERVIEW_QUESTIONS };
    if (type === "tailoring") return { content: FALLBACK_TAILORING };
    if (type === "ats") return { content: FALLBACK_ATS_ANALYSIS };
    return { content: "Sample content not available." };
}


function getFieldFallbackQuestions(field: string) {
    const capitalized = field.charAt(0).toUpperCase() + field.slice(1);
    
    // Truly generic fallback that uses the user's input field directly
    return [
        { 
            id: 1, 
            text: `Which of the following is a core principle or essential skill for a ${capitalized}?`, 
            options: ["Domain expertise and methodology", "Basic administrative tasks", "Following general instructions", "Routine data entry"], 
            correctAnswer: "Domain expertise and methodology" 
        },
        { 
            id: 2, 
            text: `What is a common challenge faced by professionals in the ${capitalized} field?`, 
            options: ["Adapting to evolving industry standards", "Managing daily schedules", "Basic communication", "Using standard office tools"], 
            correctAnswer: "Adapting to evolving industry standards" 
        },
        { 
            id: 3, 
            text: `Which tool or technique is most likely used by a modern ${capitalized}?`, 
            options: ["Specialized software and frameworks", "Standard paper filing", "Simple calculator", "Basic email"], 
            correctAnswer: "Specialized software and frameworks" 
        },
        { 
            id: 4, 
            text: `How does a ${capitalized} typically measure success in their role?`, 
            options: ["Quality of output and impact", "Number of hours worked", "Completing assigned tasks", "Attending all meetings"], 
            correctAnswer: "Quality of output and impact" 
        },
        { 
            id: 5, 
            text: `What is the most important factor for long-term growth as a ${capitalized}?`, 
            options: ["Continuous learning and adaptation", "Years of experience only", "Following existing patterns", "Minimizing mistakes"], 
            correctAnswer: "Continuous learning and adaptation" 
        },
    ];
}



// ─── Route ────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
    const t0 = Date.now();
    console.log("[generate] → POST /api/generate");

    try {
        // ── 1. Parse body ──────────────────────────────────────────────────
        const { prompt, type } = await req.json();
        // Extract field for interview generation/fallback
        let interviewField = "";
        if (typeof prompt === "object" && prompt !== null && "field" in prompt) {
            interviewField = (prompt as any).field;
        }
        console.log('[generate] Received prompt:', prompt);
        if (!prompt) {
            return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
        }

        const section = typeof prompt === "object" ? (prompt.section as string | undefined) : undefined;
        // ── 2. Handle interview generation with field‑specific fallback ───────────────────────────────────────

        const requestLabel = `${type ?? "raw"}${section ? "/" + section : ""}`;
        console.log(`[generate] type=${type ?? "raw"}  section=${section ?? "-"}`);

        // ── 2. API key check ───────────────────────────────────────────────
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
            console.error("[generate] ✗ GEMINI_API_KEY is not configured");
            // Still return fallback so the demo works during presentation
            return NextResponse.json({ ...getFallback(type, section), warning: "API key not configured" });
        }

        // ── 3. Server-side rate limit ──────────────────────────────────────
        const rateLimit = checkRateLimit();
        console.log(`[generate] Rate: ${rateLimit.requestsUsed}/${rateLimit.requestsLimit} RPM`);

        if (!rateLimit.allowed) {
            const waitSecs = Math.ceil(rateLimit.retryAfterMs / 1000);
            console.warn(`[generate] ⚠ Pre-request rate limit — serving fallback (retry in ${waitSecs}s)`);
            // Return fallback instead of error to keep the demo running
            return NextResponse.json({
                ...getFallback(type, section),
                retryAfter: waitSecs,
            });
        }

        // ── 4. Build enhanced prompt ───────────────────────────────────────
        let enhancedPrompt = typeof prompt === "string" ? prompt : JSON.stringify(prompt);

        if (type === "resume") {
            const ctx = typeof prompt.context === "object" ? prompt.context : { role: "", company: "" };

            if (section === "summary") {
                enhancedPrompt =
                    `Act as a professional resume writer. Write a compelling professional summary for a ${prompt.context ?? "professional"}.\n` +
                    `Focus on high-level achievements, years of experience, and key value propositions.\n` +
                    `Keep it 150–250 words. ATS-friendly, no hashtags.\n` +
                    `RETURN ONLY the raw summary text. No intro phrases, no markdown.`;

            } else if (section === "experience") {
                enhancedPrompt =
                    `Generate exactly 3 achievement-oriented bullet points for a resume.\n` +
                    `Role: ${ctx.role || "Professional"}\n` +
                    `Company: ${ctx.company || "Company"}\n` +
                    `Use strong action verbs. Quantify results. Max 60 words total.\n` +
                    `RETURN ONLY the bullet points starting with "• ". No intro text, no markdown.`;

            } else if (section === "skills") {
                enhancedPrompt =
                    `List exactly 10 professional skills for a ${prompt.context ?? "professional"} in a resume.\n` +
                    `Mix of hard and soft skills.\n` +
                    `RETURN ONLY skills separated by commas. No bullets, no intro, no markdown.`;

            } else {
                enhancedPrompt = `Improve this resume content professionally and make it ATS-friendly: ${JSON.stringify(prompt)}`;
            }

        } else if (type === "cover-letter") {
            enhancedPrompt =
                `${prompt}\n\n` +
                `RETURN ONLY the cover letter text. No intro phrases, no markdown, no placeholders like [Name] or [Date].`;

        } else if (type === "interview") {
            const level = typeof prompt === "object" ? (prompt.level ?? "Beginner") : "Beginner";
            const interviewField = typeof prompt === "object" ? (prompt.field ?? "Software Engineering") : "Software Engineering";

            enhancedPrompt = `You are an expert interviewer specializing in ${interviewField}.
Generate 10 unique, high-quality multiple-choice questions for a candidate at the ${level} difficulty level.
The questions must be highly technical and domain-specific to ${interviewField}, covering core concepts, real-world scenarios, and best practices.
Avoid generic programming questions unless the field is Software Engineering.

Each question must follow this exact JSON structure:
{
  "id": number,
  "text": "The question text",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctAnswer": "Exactly match one of the options"
}

Return ONLY a JSON array of these 10 objects. No markdown, no introduction, no extra text.`;
            

        } else if (type === "interview-analysis") {
            const { field: iField, level: iLevel, score, total, percentage, wrongTopics } = prompt;
            enhancedPrompt =
                `A candidate just completed a ${iLevel} level ${iField} interview practice test.\n` +
                `Score: ${score}/${total} (${percentage}%)\n` +
                `Wrong answers:\n${JSON.stringify(wrongTopics)}\n\n` +
                `Based on the wrong answers, identify the weak topics and give specific, actionable improvement advice for each.\n` +
                `Also write a short 2-3 sentence overall summary of the candidate's performance.\n\n` +
                `Return ONLY a valid JSON object:\n` +
                `{\n` +
                `  "summary": "2-3 sentence performance summary",\n` +
                `  "weakTopics": [\n` +
                `    { "topic": "topic name", "advice": "specific advice to improve" }\n` +
                `  ]\n` +
                `}`;

        } else if (type === "tailoring") {
            const { resume, jobDescription } = prompt;
            enhancedPrompt =
                `You are an expert ATS (Applicant Tracking System) optimizer. Your goal is to enhance the provided resume to better match the job description while strictly maintaining the user's authentic information.\n\n` +
                `STRICT RULES:\n` +
                `- DO NOT change or invent personal information: name, email, phone, location, links.\n` +
                `- DO NOT change company names, job titles, employment dates, or school names.\n` +
                `- DO NOT invent new experiences or degrees that aren't in the original resume.\n` +
                `- DO NOT use placeholder text like "[Name]" or "Your Name". Use the actual data provided.\n` +
                `- ENHANCE the "summary" to be a compelling, keyword-rich professional profile (150-200 words).\n` +
                `- REWRITE the "description" for each experience to highlight achievements using action verbs and keywords from the job description. Quantify where possible.\n` +
                `- OPTIMIZE the "skills" list by prioritizing relevant skills from the job description.\n` +
                `- ENSURE all sections of a professional CV are present: Personal Info, Summary, Experience, Education, Skills, Projects, Certifications, and Languages.\n\n` +
                `ORIGINAL RESUME DATA:\n${JSON.stringify(resume)}\n\n` +
                `TARGET JOB DESCRIPTION:\n${jobDescription}\n\n` +
                `Return ONLY a valid JSON object with this exact structure:\n` +
                `{\n` +
                `  "match": <number 0-100>,\n` +
                `  "skills": ["skill1", "skill2", ...],\n` +
                `  "keywords": ["keyword1", "keyword2", ...],\n` +
                `  "tips": "Brief advice on how to further improve.",\n` +
                `  "updatedResume": {\n` +
                `    "personalInfo": { "name": "...", "title": "...", "email": "...", "phone": "...", "summary": "..." },\n` +
                `    "education": [{ "school": "...", "degree": "...", "year": "..." }],\n` +
                `    "experience": [{ "company": "...", "role": "...", "duration": "...", "description": "..." }],\n` +
                `    "skills": [...],\n` +
                `    "projects": [{ "name": "...", "description": "...", "link": "..." }],\n` +
                `    "certifications": [{ "name": "...", "url": "..." }],\n` +
                `    "languages": ["Language (Level)", ...],\n` +
                `    "hobbies": [...]\n` +
                `  }\n` +
                `}`;

        } else if (type === "ats") {
            const resumeData = typeof prompt === 'object' ? prompt.resume : prompt;
            const targetJD   = typeof prompt === 'object' ? prompt.jobDescription : "";
            
            enhancedPrompt =
                `Analyze the following resume against the provided job description as an advanced ATS system.\n\n` +
                `RESUME DATA:\n${JSON.stringify(resumeData)}\n\n` +
                `JOB DESCRIPTION:\n${targetJD || "Compare against general industry standards"}\n\n` +
                `Provide a professional, honest evaluation. Do not give everyone the same score. Be critical and specific.\n\n` +
                `Return ONLY a valid JSON object with this structure:\n` +
                `{\n` +
                `  "score": <number 0-100>,\n` +
                `  "analysis": "A brief overall assessment.",\n` +
                `  "missingKeywords": ["keyword1", "keyword2", ...],\n` +
                `  "recommendations": ["point1", "point2", ...],\n` +
                `  "strengths": ["strength1", "strength2", ...]\n` +
                `}`;
        }

        // ── 5. Call Gemini (queued, auto-retry, fallback on failure) ───────
        let aiContent: string;
        const usedFallback = false;

        try {
            aiContent = await generateAIContent(enhancedPrompt, requestLabel);
        } catch (aiError: unknown) {
            const isQuota = aiError instanceof GeminiQuotaError ||
                (aiError as Error)?.message?.startsWith("QUOTA_EXHAUSTED");

            if (isQuota) {
                console.warn(`[generate] ⚠ Quota exhausted after retries — activating fallback for ${requestLabel}`);
            } else {
                console.error(`[generate] ✗ Unexpected AI error:`, (aiError as Error)?.message);
            }

            // Return field‑specific fallback for interview when Gemini fails
            if (type === "interview") {
                const fallbackQuestions = getFieldFallbackQuestions(interviewField);
                return NextResponse.json({ content: fallbackQuestions, isFallback: true });
            }

            // Return generic fallback content for other types
            return NextResponse.json({
                ...getFallback(type, section),
                elapsed: Date.now() - t0,
            });
        }

        // ── 6. Post-process: interview & tailoring return JSON objects ─────
        if (type === "interview" || type === "interview-analysis") {
            try {
                const clean   = aiContent.replace(/^```json\s*/i, "").replace(/\s*```$/, "").trim();
                const parsed = JSON.parse(clean);
                // If Gemini returned an empty array, fallback to field‑specific questions
                if (type === "interview" && Array.isArray(parsed) && parsed.length === 0) {
                    const fallbackQuestions = getFieldFallbackQuestions(interviewField);
                    return NextResponse.json({ content: fallbackQuestions, isFallback: true });
                }
                console.log(`[generate] ✓ ${type} done in ${Date.now() - t0}ms`);
                return NextResponse.json({ content: parsed });
            } catch {
                console.warn(`[generate] ⚠ ${type} JSON parse failed — using fallback`);
            if (type === "interview-analysis") {
                    return NextResponse.json({ content: { weakTopics: [], summary: "Review your incorrect answers to identify improvement areas." }, isFallback: true });
                }
                return NextResponse.json({ content: getFieldFallbackQuestions(interviewField), isFallback: true });
            }
        }

        if (type === "tailoring" || type === "ats") {
            try {
                const clean  = aiContent.replace(/^```json\s*/i, "").replace(/\s*```$/, "").trim();
                const parsed = JSON.parse(clean);
                console.log(`[generate] ✓ ${type} done in ${Date.now() - t0}ms`);
                return NextResponse.json({ content: parsed });
            } catch {
                console.warn(`[generate] ⚠ ${type} JSON parse failed — using fallback`);
                return NextResponse.json({ content: type === "tailoring" ? FALLBACK_TAILORING : FALLBACK_ATS_ANALYSIS, isFallback: true });
            }
        }

        console.log(`[generate] ✓ Done in ${Date.now() - t0}ms  fallback=${usedFallback}`);
        return NextResponse.json({ content: aiContent });

    } catch (error: unknown) {
        // Last-resort catch — should never reach here, but protects the app
        console.error("[generate] ✗ Unhandled route error:", (error as Error)?.message);
        return NextResponse.json({
            content: FALLBACK_SUMMARY,
            isFallback: true,
            warning: "An unexpected error occurred. Showing sample content.",
        });
    }
}
