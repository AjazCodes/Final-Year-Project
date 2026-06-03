"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import {
    Plus,
    FileText,
    Zap,
    ArrowUpRight,
    TrendingUp,
    Loader2,
    Sparkles
} from "lucide-react";

export default function DashboardPage() {
    const [user, setUser] = useState<{ fullName: string; email: string } | null>(null);
    const [documents, setDocuments] = useState<{ _id: string; name: string; type: string; templateId?: string; content: unknown; updatedAt: string }[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const userRes = await fetch("/api/auth/me");
                const userData = await userRes.json();
                if (userRes.ok) setUser(userData.user);

                const docRes = await fetch("/api/documents");
                const docData = await docRes.json();
                if (docRes.ok) setDocuments(docData.documents);
            } catch (error) {
                console.error("Error fetching dashboard data:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const getRelativeTime = (date: string) => {
        const now = new Date();
        const updatedAt = new Date(date);
        const diffInSeconds = Math.floor((now.getTime() - updatedAt.getTime()) / 1000);
        if (diffInSeconds < 60) return "Just now";
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} mins ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
        return updatedAt.toLocaleDateString();
    };

    return (
        <div className="flex min-h-screen text-slate-900" style={{ background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2FF 50%, #F0FDFA 100%)' }}>
            <Sidebar />

            <main className="flex-grow p-8 md:p-10 max-w-7xl">
                {/* Header */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fade-in">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900 animate-fade-in-up">
                            Your <span className="text-gradient">Dashboard</span>
                        </h1>
                        {isLoading ? (
                            <div className="flex items-center gap-2 text-slate-500 mt-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span className="text-sm">Loading workspace...</span>
                            </div>
                        ) : (
                            <p className="text-slate-600 mt-2 text-sm">
                                Welcome back, <span className="font-semibold text-indigo-600">{user?.fullName?.split(' ')[0] || 'User'}</span>! Ready to advance your career?
                            </p>
                        )}
                    </div>
                    <Link
                        href="/tools/select-template?type=resume"
                        className="text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg hover:shadow-indigo-200 hover:scale-105 transition-all flex items-center gap-2 text-sm"
                        style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}
                    >
                        <Plus className="w-4 h-4" /> New Document
                    </Link>
                </header>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 animate-fade-in" style={{ animationDelay: '0.1s' }}>
                    {[
                        {
                            label: "Profile Completion",
                            value: documents.length > 0 ? "100%" : "0%",
                            icon: FileText,
                            gradient: "from-indigo-500 to-indigo-700",
                            bg: "from-indigo-50 to-indigo-100/50"
                        },
                        {
                            label: "AI Suggestions",
                            value: documents.length > 0 ? "5 Active" : "None",
                            icon: Zap,
                            gradient: "from-teal-500 to-teal-700",
                            bg: "from-teal-50 to-teal-100/50"
                        },
                        {
                            label: "Interview Score",
                            value: "7.8/10",
                            icon: TrendingUp,
                            gradient: "from-violet-500 to-violet-700",
                            bg: "from-violet-50 to-violet-100/50"
                        }
                    ].map((stat, i) => (
                        <div
                            key={i}
                            className={`glass rounded-2xl p-6 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all bg-gradient-to-br ${stat.bg}`}
                        >
                            <div className="flex justify-between items-start mb-4">
                                <p className="text-sm font-medium text-slate-600">{stat.label}</p>
                                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-md`}>
                                    <stat.icon className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <h3 className="text-3xl font-black text-slate-900">{stat.value}</h3>
                        </div>
                    ))}
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Recent Documents */}
                    <div className="lg:col-span-8 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                        <div className="glass rounded-2xl shadow-lg overflow-hidden">
                            <div className="px-6 py-5 border-b border-white/50 flex justify-between items-center">
                                <h3 className="text-base font-bold text-slate-900">Recent Documents</h3>
                                <Link href="/documents" className="text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1">
                                    View All <ArrowUpRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>

                            <div>
                                {isLoading ? (
                                    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                                        <Loader2 className="w-6 h-6 animate-spin mb-2" />
                                        <span className="text-sm">Loading documents...</span>
                                    </div>
                                ) : documents.length > 0 ? (
                                    <div className="divide-y divide-white/30">
                                        {documents.slice(0, 5).map((doc) => (
                                            <Link
                                                key={doc._id}
                                                href={`/tools/resume-builder?template=${doc.templateId || 'modern'}&id=${doc._id}`}
                                                className="flex items-center justify-between px-6 py-4 hover:bg-white/50 transition-colors group"
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}>
                                                        <FileText className="w-4 h-4 text-white" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors">{doc.name}</h4>
                                                        <div className="flex gap-2 mt-0.5 items-center">
                                                            <span className="text-[10px] uppercase font-bold text-indigo-400 bg-indigo-50 px-1.5 py-0.5 rounded">{doc.type}</span>
                                                            <span className="text-[10px] text-slate-400">• {getRelativeTime(doc.updatedAt)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                                            </Link>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-md" style={{ background: 'linear-gradient(135deg, #EEF2FF, #F0FDFA)' }}>
                                            <FileText className="w-7 h-7 text-indigo-400" />
                                        </div>
                                        <p className="text-sm font-semibold text-slate-700 mb-1">No documents yet</p>
                                        <p className="text-slate-500 text-xs mb-4">Create your first resume to see it here.</p>
                                        <Link
                                            href="/tools/select-template?type=resume"
                                            className="text-sm font-semibold text-white px-5 py-2.5 rounded-xl shadow hover:shadow-indigo-200 hover:scale-105 transition-all"
                                            style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}
                                        >
                                            Get Started
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Quick AI Tools */}
                    <div className="lg:col-span-4 animate-fade-in" style={{ animationDelay: '0.3s' }}>
                        <div className="rounded-2xl p-6 shadow-xl text-white flex flex-col h-full" style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}>
                            <div className="flex items-center gap-2 mb-4">
                                <Sparkles className="w-4 h-4 text-indigo-200" />
                                <span className="text-xs font-bold uppercase tracking-widest text-indigo-200">AI Feature</span>
                            </div>
                            <h3 className="text-xl font-black mb-3">ATS Score Analyzer</h3>
                            <p className="text-indigo-100 text-sm mb-8 leading-relaxed">
                                Ensure your resume bypasses Applicant Tracking Systems with our comprehensive AI analysis.
                            </p>

                            <div className="mt-auto space-y-3">
                                <Link
                                    href="/tools/ats-analyzer"
                                    className="w-full bg-white text-indigo-600 font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-indigo-50 hover:scale-105 transition-all shadow-md"
                                >
                                    Analyze Resume <ArrowUpRight className="w-4 h-4" />
                                </Link>
                                <Link
                                    href="/tools/interview-prep"
                                    className="w-full border border-white/30 text-white font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-colors"
                                >
                                    Practice Interview
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
