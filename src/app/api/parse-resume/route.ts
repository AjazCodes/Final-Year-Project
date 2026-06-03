import { NextRequest, NextResponse } from "next/server";
import { generateAIContent } from "@/lib/gemini";

// The default runtime is Node.js, we don't need to explicitly set it.
// Explicitly setting it has caused req.formData() parsing bugs in some Next.js versions.

export async function POST(req: NextRequest) {
    console.log("[parse-resume] Request received");
    try {
        const buffer = Buffer.from(await req.arrayBuffer());
        const data = new Uint8Array(buffer);
        const fileName = req.headers.get("x-file-name") || "resume.pdf";
        
        console.log("[parse-resume] File received via binary body:", fileName, "Size:", data.length);
        console.log("[parse-resume] Buffer created, length:", data.length);

        // --- pdf-parse v2: class-based API ---
        // Import the PDFParse class from the ESM entry
        let rawText = "";
        interface PDFParserInstance { getText: (params?: object) => Promise<{ text: string }>; destroy: () => Promise<void>; }
        let parser: PDFParserInstance | null = null;
        try {
            console.log("[parse-resume] Loading pdf-parse v2 PDFParse class...");
            const { PDFParse } = await import("pdf-parse") as { PDFParse: new (opts: object) => PDFParserInstance };
            
            if (typeof PDFParse !== "function") {
                console.error("[parse-resume] PDFParse is not a constructor:", typeof PDFParse);
                throw new Error("pdf-parse v2 PDFParse class not found in module exports.");
            }

            // Instantiate with the buffer data
            parser = new PDFParse({ data });
            console.log("[parse-resume] PDFParse instance created, extracting text...");
            
            if (!parser) {
                throw new Error("Failed to initialize PDF parser.");
            }
            
            const textResult = await parser.getText();
            rawText = textResult.text || "";
            console.log("[parse-resume] Text extracted, chars:", rawText.length);

        } catch (pdfError: unknown) {
            console.error("[parse-resume] pdf-parse error:", pdfError);
            const msg = (pdfError as Error).message || "Unknown error";
            return NextResponse.json({ 
                error: `PDF parsing failed: ${msg}. Try re-saving your PDF or using a different file.` 
            }, { status: 422 });
        } finally {
            if (parser) {
                try { await parser.destroy(); } catch { /* ignore cleanup error */ }
            }
        }

        if (!rawText.trim()) {
            return NextResponse.json({ 
                error: "No readable text found in the PDF. The file might be image-based or password-protected." 
            }, { status: 400 });
        }

        // Send extracted text to AI for structuring
        const prompt = `Act as an expert data extractor. I have parsed raw text from a user's resume PDF. 
        Extract the information and perfectly format it into the exact JSON schema provided below. 
        If information is missing (like hobbies or certifications), just return empty arrays. 
        Do not make up information.
        
        JSON SCHEMA REQUIRED:
        {
            "personalInfo": {
                "name": "string",
                "title": "string",
                "email": "string",
                "phone": "string",
                "summary": "string"
            },
            "education": [
                { "school": "string", "degree": "string", "year": "string" }
            ],
            "experience": [
                { "company": "string", "role": "string", "duration": "string", "description": "string" }
            ],
            "skills": ["string"],
            "certifications": [
                { "name": "string", "url": "string" }
            ],
            "hobbies": ["string"]
        }
        
        RAW RESUME TEXT:
        ${rawText.substring(0, 8000)}

        CRITICAL INSTRUCTION: Return ONLY valid JSON matching the schema. Do not wrap in markdown \`\`\`json.`;

        let content = await generateAIContent(prompt, "parse-resume");
        // Strip any markdown code fences the AI might add
        content = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();

        try {
            const jsonContent = JSON.parse(content);
            return NextResponse.json({ content: jsonContent });
        } catch {
            console.error("[parse-resume] Failed to parse AI JSON response:", content.substring(0, 200));
            return NextResponse.json({ 
                error: "The AI could not structure the resume data correctly. Please try again." 
            }, { status: 500 });
        }

    } catch (error: unknown) {
        console.error("[parse-resume] Unhandled error:", error);
        return NextResponse.json(
            { error: (error as Error).message || "An unexpected error occurred." },
            { status: 500 }
        );
    }
}
