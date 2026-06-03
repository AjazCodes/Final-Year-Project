import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { jwtVerify } from "jose";

export async function PUT(req: NextRequest) {
    try {
        const token = req.cookies.get("token")?.value;
        if (!token) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback_secret");
        const { payload } = await jwtVerify(token, secret);
        const userId = payload.userId as string;

        await connectDB();

        const body = await req.json();
        const { fullName, mobileNumber, currentPassword, newPassword } = body;

        const user = await User.findById(userId);
        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Update basic fields
        if (fullName) user.fullName = fullName;
        if (mobileNumber) user.mobileNumber = mobileNumber;

        // Handle password change
        if (newPassword) {
            if (!currentPassword) {
                return NextResponse.json({ error: "Current password is required to set a new password." }, { status: 400 });
            }
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if (!isMatch) {
                return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
            }
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(newPassword, salt);
        }

        await user.save();

        return NextResponse.json({
            message: "Profile updated successfully.",
            user: {
                fullName: user.fullName,
                email: user.email,
                mobileNumber: user.mobileNumber,
            }
        }, { status: 200 });

    } catch (error: unknown) {
        console.error("Update Profile Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
