"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    User, Mail, Phone, Calendar, Lock, ArrowRight,
    Sparkles, Loader2, Eye, EyeOff, BrainCircuit, CheckCircle2
} from "lucide-react";

export default function RegisterPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [age, setAge] = useState<number | null>(null);
    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        mobileNumber: "",
        gender: "Male",
        dob: "",
        password: "",
        confirmPassword: "",
    });

    useEffect(() => {
        if (formData.dob) {
            const birthDate = new Date(formData.dob);
            const today = new Date();
            let calculatedAge = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                calculatedAge--;
            }
            setAge(calculatedAge > 0 ? calculatedAge : 0);
        }
    }, [formData.dob]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        if (formData.password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }
        setIsLoading(true);
        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });
            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (err) {
                console.error("Non-JSON response received:", text);
                throw new Error("Server returned an invalid response. Please check the terminal for Next.js errors.");
            }

            if (!res.ok) throw new Error(data.error || "Something went wrong");
            router.push("/login");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An unknown error occurred");
        } finally {
            setIsLoading(false);
        }
    };

    const passwordsMatch = formData.confirmPassword.length > 0 && formData.password === formData.confirmPassword;

    return (
        <div className="min-h-screen flex">
            {/* ── Left Panel — Branding ── */}
            <div
                className="hidden lg:flex lg:w-5/12 relative overflow-hidden flex-col justify-between p-14"
                style={{ background: "linear-gradient(135deg, #1E3A8A 0%, #1E40AF 45%, #0D9488 100%)" }}
            >
                {/* Decorative blobs */}
                <div
                    className="absolute top-[-100px] left-[-100px] w-[420px] h-[420px] rounded-full opacity-20"
                    style={{ background: "radial-gradient(circle, #60A5FA, transparent)", animation: "pulse 6s ease-in-out infinite" }}
                />
                <div
                    className="absolute bottom-[-80px] right-[-80px] w-[340px] h-[340px] rounded-full opacity-15"
                    style={{ background: "radial-gradient(circle, #2DD4BF, transparent)", animation: "pulse 9s ease-in-out infinite 3s" }}
                />

                {/* Logo */}
                <div className="relative z-10 flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-white font-black text-xl tracking-tight">ProfileAI</span>
                </div>

                {/* Center content */}
                <div className="relative z-10 space-y-10">
                    <div>
                        <h2 className="text-5xl font-black text-white leading-tight tracking-tight">
                            Start Your<br />
                            <span className="text-cyan-300">Dream Career.</span>
                        </h2>
                        <p className="mt-4 text-white/70 text-lg font-medium leading-relaxed max-w-xs">
                            Join thousands of professionals who use ProfileAI to land top jobs.
                        </p>
                    </div>

                    {/* Benefits */}
                    <div className="space-y-4">
                        {[
                            "Build an ATS-optimised resume in minutes",
                            "AI-powered cover letter generation",
                            "Tailor your resume to any job description",
                            "Practice interviews with real AI feedback",
                        ].map((text) => (
                            <div key={text} className="flex items-center gap-3">
                                <div className="w-6 h-6 bg-cyan-400/20 rounded-full flex items-center justify-center flex-shrink-0">
                                    <CheckCircle2 className="w-4 h-4 text-cyan-300" />
                                </div>
                                <p className="text-white/80 text-sm font-medium">{text}</p>
                            </div>
                        ))}
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4">
                        {[
                            { value: "10K+", label: "Users" },
                            { value: "95%", label: "Success Rate" },
                            { value: "Free", label: "To Start" },
                        ].map(({ value, label }) => (
                            <div key={label} className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/20">
                                <p className="text-white font-black text-xl">{value}</p>
                                <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-1">{label}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <p className="relative z-10 text-white/40 text-xs font-medium">
                    © 2025 ProfileAI. All rights reserved.
                </p>
            </div>

            {/* ── Right Panel — Form ── */}
            <div className="w-full lg:w-7/12 flex items-center justify-center p-6 bg-slate-50 overflow-y-auto">
                <div className="w-full max-w-xl py-8">

                    {/* Mobile logo */}
                    <div className="flex items-center gap-2 mb-8 lg:hidden">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                            style={{ background: "linear-gradient(135deg, #1E3A8A, #0D9488)" }}>
                            <Sparkles className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-black text-lg text-slate-900">ProfileAI</span>
                    </div>

                    <div className="mb-8">
                        <div className="flex items-center gap-2 mb-3">
                            <BrainCircuit className="w-5 h-5 text-blue-700" />
                            <span className="text-xs font-black uppercase tracking-widest text-blue-700">Get Started — It&apos;s Free</span>
                        </div>
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Create Account</h1>
                        <p className="text-slate-500 mt-2 font-medium">Fill in your details to join ProfileAI.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Error */}
                        {error && (
                            <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm font-medium">
                                <span className="text-red-500 mt-0.5 flex-shrink-0">⚠</span>
                                {error}
                            </div>
                        )}

                        {/* Full Name */}
                        <div>
                            <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Full Name</label>
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    name="fullName"
                                    type="text"
                                    placeholder="e.g. Amina Khan"
                                    required
                                    value={formData.fullName}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-4 py-4 rounded-2xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-slate-900 font-medium placeholder:text-slate-400 shadow-sm"
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div>
                            <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    name="email"
                                    type="email"
                                    placeholder="you@example.com"
                                    required
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-4 py-4 rounded-2xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-slate-900 font-medium placeholder:text-slate-400 shadow-sm"
                                />
                            </div>
                        </div>

                        {/* Mobile + Gender */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Mobile No.</label>
                                <div className="relative">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        name="mobileNumber"
                                        type="tel"
                                        placeholder="+92 300 0000000"
                                        required
                                        value={formData.mobileNumber}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-3 py-4 rounded-2xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-slate-900 font-medium placeholder:text-slate-400 shadow-sm text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Gender</label>
                                <select
                                    name="gender"
                                    value={formData.gender}
                                    onChange={handleChange}
                                    className="w-full px-4 py-4 rounded-2xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-slate-900 font-medium shadow-sm appearance-none cursor-pointer"
                                >
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                        </div>

                        {/* DOB + Age display */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Date of Birth</label>
                                <div className="relative">
                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input
                                        name="dob"
                                        type="date"
                                        required
                                        value={formData.dob}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-3 py-4 rounded-2xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-slate-900 font-medium shadow-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Your Age</label>
                                <div className="flex items-center h-[58px] px-5 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-2xl border border-blue-100 shadow-sm">
                                    {age !== null ? (
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-3xl font-black text-blue-700">{age}</span>
                                            <span className="text-sm font-bold text-blue-400">yrs</span>
                                        </div>
                                    ) : (
                                        <span className="text-slate-400 font-medium text-sm">Select your DOB</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Min. 6 characters"
                                    required
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-12 py-4 rounded-2xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-slate-900 font-medium placeholder:text-slate-400 shadow-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Confirm Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    name="confirmPassword"
                                    type={showConfirm ? "text" : "password"}
                                    placeholder="Re-enter your password"
                                    required
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    className={`w-full pl-12 pr-12 py-4 rounded-2xl border bg-white focus:ring-2 focus:border-transparent outline-none transition-all text-slate-900 font-medium placeholder:text-slate-400 shadow-sm ${
                                        formData.confirmPassword.length > 0
                                            ? passwordsMatch
                                                ? "border-emerald-400 focus:ring-emerald-400"
                                                : "border-red-300 focus:ring-red-400"
                                            : "border-slate-200 focus:ring-blue-500"
                                    }`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                    {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                            {formData.confirmPassword.length > 0 && (
                                <p className={`text-xs font-bold mt-1.5 ${passwordsMatch ? "text-emerald-600" : "text-red-500"}`}>
                                    {passwordsMatch ? "✓ Passwords match" : "✗ Passwords do not match"}
                                </p>
                            )}
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-4 rounded-2xl font-black text-white flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed text-base mt-2"
                            style={{ background: "linear-gradient(135deg, #1E3A8A, #0D9488)" }}
                        >
                            {isLoading ? (
                                <><Loader2 className="w-5 h-5 animate-spin" /> Creating account...</>
                            ) : (
                                <>Create Account <ArrowRight className="w-5 h-5" /></>
                            )}
                        </button>

                        {/* Divider */}
                        <div className="flex items-center gap-4 my-2">
                            <div className="h-px flex-grow bg-slate-200" />
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">or</span>
                            <div className="h-px flex-grow bg-slate-200" />
                        </div>

                        {/* Login link */}
                        <p className="text-center text-slate-500 text-sm font-medium">
                            Already have an account?{" "}
                            <Link href="/login" className="font-black text-blue-700 hover:text-blue-900 transition-colors hover:underline">
                                Sign in →
                            </Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
}
