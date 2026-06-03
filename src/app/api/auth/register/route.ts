import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const body = await req.json();
        const { fullName, email, mobileNumber, gender, dob, password } = body;

        // Basic validation
        if (!fullName || !email || !mobileNumber || !gender || !dob || !password) {
            return NextResponse.json({ error: "All fields are required" }, { status: 400 });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return NextResponse.json({ error: "User already exists" }, { status: 400 });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        const newUser = new User({
            fullName,
            email,
            mobileNumber,
            gender,
            dob: new Date(dob),
            password: hashedPassword
        });

        await newUser.save();

        return NextResponse.json({ message: "User registered successfully" }, { status: 201 });
    } catch (error: unknown) {
        console.error("Registration Error:", error);
        const err = error as Error;
        if (err.message && (err.message.includes('ECONNREFUSED') || err.message.includes('selection timeout'))) {
            return NextResponse.json({
                error: "Database connection failed. Please ensure MongoDB is running on port 27017."
            }, { status: 503 });
        }
        return NextResponse.json({ error: err.message || "Internal Server Error" }, { status: 500 });
    }
}
