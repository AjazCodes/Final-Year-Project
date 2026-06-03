import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import connectDB from "@/lib/mongodb";
import Document from "@/models/Document";
import { jwtVerify } from "jose";

export async function POST(req: NextRequest) {
    try {
        const token = req.cookies.get("token")?.value;
        if (!token) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback_secret");
        const { payload } = await jwtVerify(token, secret);
        const userId = payload.userId as string;

        const buffer = Buffer.from(await req.arrayBuffer());
        const documentId = req.headers.get("x-document-id");
        const fileName = req.headers.get("x-file-name");

        if (!buffer.length || !documentId) {
            return NextResponse.json({ error: "File data and documentId are required" }, { status: 400 });
        }

        const finalFileName = fileName || `${documentId}_${Date.now()}.pdf`;

        await connectDB();

        // Verify document belongs to user
        const document = await Document.findOne({ _id: documentId, userId });
        if (!document) {
            return NextResponse.json({ error: "Document not found or access denied" }, { status: 404 });
        }

        const filename = finalFileName.endsWith(".pdf") ? finalFileName : `${finalFileName}_${Date.now()}.pdf`;
        const relativePath = `/documents/pdfs/${filename}`;
        const uploadDir = path.join(process.cwd(), "public", "documents", "pdfs");

        // Ensure directory exists
        await mkdir(uploadDir, { recursive: true });

        const absolutePath = path.join(uploadDir, filename);
        await writeFile(absolutePath, buffer);

        // Update document with PDF URL
        document.pdfUrl = relativePath;
        await document.save();

        return NextResponse.json({
            message: "PDF uploaded successfully",
            pdfUrl: relativePath
        }, { status: 200 });

    } catch (error: unknown) {
        console.error("PDF Upload Error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal Server Error" }, { status: 500 });
    }
}
