import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { jwtVerify } from "jose";

export async function GET(req: NextRequest) {
    try {
        const token = req.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback_secret");
        const { payload } = await jwtVerify(token, secret);
        const userId = payload.userId as string;

        console.log(`[auth/me] Found token for userId: ${userId}`);

        if (typeof userId !== "string") {
            return NextResponse.json({ error: "Invalid session format. Please log out and log in again." }, { status: 401 });
        }

        await connectDB();
        const user = await User.findById(userId).select("-password");

        if (!user) {
            console.warn(`[auth/me] User with ID ${userId} not found in database. Clearing session.`);
            const response = NextResponse.json({ error: "User not found" }, { status: 404 });
            // Clear the invalid token cookie
            response.cookies.delete("token");
            return response;
        }

        return NextResponse.json({ user }, { status: 200 });
    } catch (error: unknown) {
        console.error("[auth/me] Error verifying token:", (error as Error).message);
        const response = NextResponse.json({ error: "Invalid token" }, { status: 401 });
        // Optional: clear token on verification failure
        // response.cookies.delete("token");
        return response;
    }
}
