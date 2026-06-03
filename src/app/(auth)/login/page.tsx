"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, ArrowRight, Sparkles, Loader2, Eye, EyeOff, BrainCircuit, FileText, Target } from "lucide-react";

export default function LoginPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({ email: "", password: "" });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);
        try {
            const res = await fetch("/api/auth/login", {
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

            if (!res.ok) throw new Error(data.error || "Login failed");
            router.push("/dashboard");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An unknown error occurred");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Left Panel — Branding */}
            <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-14"
                style={{ background: "linear-gradient(135deg, #1E3A8A 0%, #1E40AF 40%, #0D9488 100%)" }}>
                {/* Animated blobs */}
                <div className="absolute top-[-80px] left-[-80px] w-96 h-96 rounded-full opacity-20"
                    style={{ background: "radial-gradient(circle, #60A5FA, transparent)", animation: "pulse 6s ease-in-out infinite" }} />
                <div className="absolute bottom-[-60px] right-[-60px] w-80 h-80 rounded-full opacity-15"
                    style={{ background: "radial-gradient(circle, #2DD4BF, transparent)", animation: "pulse 8s ease-in-out infinite 2s" }} />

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
                            Your Career,<br />
                            <span className="text-cyan-300">Supercharged.</span>
                        </h2>
                        <p className="mt-4 text-white/70 text-lg font-medium leading-relaxed max-w-sm">
                            AI-powered tools to build, tailor, and land your dream job — faster than ever.
                        </p>
                    </div>

                    {/* Feature pills */}
                    <div className="space-y-4">
                        {[
                            { icon: FileText, label: "AI Resume Builder", desc: "Create stunning resumes in minutes" },
                            { icon: Target, label: "Resume Tailoring", desc: "Match any job description instantly" },
                            { icon: BrainCircuit, label: "Interview Prep", desc: "Practice with AI-generated questions" },
                        ].map(({ icon: Icon, label, desc }) => (
                            <div key={label} className="flex items-center gap-4 bg-white/10 backdrop-blur-sm rounded-2xl px-5 py-4 border border-white/20">
                                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                                    <Icon className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <p className="text-white font-bold text-sm">{label}</p>
                                    <p className="text-white/60 text-xs mt-0.5">{desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bottom quote */}
                <p className="relative z-10 text-white/40 text-xs font-medium">
                    © 2025 ProfileAI. All rights reserved.
                </p>
            </div>

            {/* Right Panel — Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-slate-50">
                <div className="w-full max-w-md">
                    {/* Mobile logo */}
                    <div className="flex items-center gap-2 mb-10 lg:hidden">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                            style={{ background: "linear-gradient(135deg, #1E3A8A, #0D9488)" }}>
                            <Sparkles className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-black text-lg text-slate-900">ProfileAI</span>
                    </div>

                    <div className="mb-10">
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Welcome back</h1>
                        <p className="text-slate-500 mt-2 font-medium">Sign in to continue building your career.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Error */}
                        {error && (
                            <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm font-medium">
                                <span className="text-red-500 mt-0.5">⚠</span>
                                {error}
                            </div>
                        )}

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

                        {/* Password */}
                        <div>
                            <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="••••••••"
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

                        {/* Forgot password */}
                        <div className="flex justify-end">
                            <Link href="/forgot-password" className="text-xs font-bold text-blue-700 hover:text-blue-900 transition-colors">
                                Forgot Password?
                            </Link>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-4 rounded-2xl font-black text-white flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed text-base"
                            style={{ background: "linear-gradient(135deg, #1E3A8A, #0D9488)" }}
                        >
                            {isLoading ? (
                                <><Loader2 className="w-5 h-5 animate-spin" /> Signing in...</>
                            ) : (
                                <>Sign In <ArrowRight className="w-5 h-5" /></>
                            )}
                        </button>

                        {/* Divider */}
                        <div className="flex items-center gap-4 my-2">
                            <div className="h-px flex-grow bg-slate-200" />
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">or</span>
                            <div className="h-px flex-grow bg-slate-200" />
                        </div>

                        {/* Register link */}
                        <p className="text-center text-slate-500 text-sm font-medium">
                            Don&apos;t have an account?{" "}
                            <Link href="/register" className="font-black text-blue-700 hover:text-blue-900 transition-colors hover:underline">
                                Create one free →
                            </Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
}
