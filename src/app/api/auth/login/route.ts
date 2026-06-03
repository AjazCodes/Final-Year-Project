import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const body = await req.json();
        const { email, password } = body;

        if (!email || !password) {
            return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
        }

        // Create JWT
        const secret = new TextEncoder().encode(process.env.JWT_SECRET);
        const token = await new SignJWT({ userId: user._id.toString(), email: user.email })
            .setProtectedHeader({ alg: "HS256" })
            .setIssuedAt()
            .setExpirationTime("1d")
            .sign(secret);

        const response = NextResponse.json({
            message: "Login successful",
            user: { id: user._id, fullName: user.fullName, email: user.email }
        }, { status: 200 });

        // Set cookie
        response.cookies.set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
        });

        return response;
    } catch (error: unknown) {
        console.error("Login Error:", error);
        const err = error as Error;
        if (err.message && (err.message.includes('ECONNREFUSED') || err.message.includes('selection timeout'))) {
            return NextResponse.json({
                error: "Database connection failed. Please ensure MongoDB is running on port 27017."
            }, { status: 503 });
        }
        return NextResponse.json({ error: err.message || "Internal Server Error" }, { status: 500 });
    }
}
