import { NextRequest, NextResponse } from "next/server";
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

        if (typeof userId !== "string") {
            return NextResponse.json({ error: "Invalid session format. Please log out and log in again." }, { status: 401 });
        }

        await connectDB();

        const body = await req.json();
        const { id, type, name, content, templateId } = body;

        if (id) {
            // Update existing document
            const updatedDoc = await Document.findOneAndUpdate(
                { _id: id, userId },
                { name, content, templateId, updatedAt: new Date() },
                { new: true }
            );
            if (!updatedDoc) {
                return NextResponse.json({ error: "Document not found" }, { status: 404 });
            }
            return NextResponse.json({ document: updatedDoc }, { status: 200 });
        } else {
            // Create new document
            const newDoc = new Document({
                userId,
                type: type || 'resume',
                name: name || 'Untitled Document',
                content,
                templateId: templateId || 'modern'
            });
            await newDoc.save();
            return NextResponse.json({ document: newDoc }, { status: 201 });
        }
    } catch (error: unknown) {
        console.error("Save Document Error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal Server Error" }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    try {
        const token = req.cookies.get("token")?.value;
        if (!token) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback_secret");
        const { payload } = await jwtVerify(token, secret);
        const userId = payload.userId as string;

        if (typeof userId !== "string") {
            return NextResponse.json({ error: "Invalid session format. Please log out and log in again." }, { status: 401 });
        }

        await connectDB();

        // Get query params for filtering
        const { searchParams } = new URL(req.url);
        const type = searchParams.get('type');

        const filter: Record<string, string> = { userId };
        if (type) filter.type = type;

        const documents = await Document.find(filter).sort({ updatedAt: -1 });

        return NextResponse.json({ documents }, { status: 200 });
    } catch (error: unknown) {
        console.error("Get Documents Error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const token = req.cookies.get("token")?.value;
        if (!token) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback_secret");
        const { payload } = await jwtVerify(token, secret);
        const userId = payload.userId as string;

        if (typeof userId !== "string") {
            return NextResponse.json({ error: "Invalid session format. Please log out and log in again." }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json({ error: "Document ID is required" }, { status: 400 });
        }

        await connectDB();

        const deletedDoc = await Document.findOneAndDelete({ _id: id, userId });

        if (!deletedDoc) {
            return NextResponse.json({ error: "Document not found or access denied" }, { status: 404 });
        }

        return NextResponse.json({ message: "Document deleted successfully" }, { status: 200 });
    } catch (error: unknown) {
        console.error("Delete Document Error:", error);
        return NextResponse.json({ error: (error as Error).message || "Internal Server Error" }, { status: 500 });
    }
}
