"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
    LayoutDashboard,
    FileText,
    Zap,
    Mail,
    BookOpen,
    FileCheck,
    History,
    User,
    Settings,
    LogOut,
    Loader2
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
    { name: "Resume Builder", icon: FileText, href: "/tools/select-template?type=resume" },
    { name: "Resume Tailoring", icon: Zap, href: "/tools/resume-tailoring" },
    { name: "Cover Letter", icon: Mail, href: "/tools/cover-letter" },
    { name: "Interview Prep", icon: BookOpen, href: "/tools/interview-prep" },
    { name: "ATS Analyzer", icon: FileCheck, href: "/tools/ats-analyzer" },
    { name: "Saved Documents", icon: History, href: "/documents" },
];

const secondaryItems = [
    { name: "Profile", icon: User, href: "/profile" },
    { name: "Settings", icon: Settings, href: "/settings" },
];

export default function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        try {
            const res = await fetch("/api/auth/logout", { method: "POST" });
            if (res.ok) {
                router.push("/login");
                router.refresh();
            }
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            setIsLoggingOut(false);
        }
    };

    return (
        <aside className="w-64 h-screen sticky top-0 flex flex-col border-r border-white/40 shadow-xl" style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f8f9ff 100%)', backdropFilter: 'blur(12px)' }}>
            {/* Logo */}
            <div className="p-6 flex items-center gap-3 group cursor-pointer">
                <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"
                    style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}
                >
                    <span className="text-white font-black text-base">P</span>
                </div>
                <div>
                    <h1
                        className="font-extrabold text-sm tracking-tight"
                        style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
                    >
                        ProfileAI
                    </h1>
                    <span className="text-[10px] text-slate-400 font-medium">Career Intelligence</span>
                </div>
            </div>

            {/* Main Nav */}
            <nav className="flex-grow px-3 py-2 space-y-1 overflow-y-auto">
                <p className="px-3 text-[10px] font-bold text-slate-400 mb-3 uppercase tracking-widest">Main Menu</p>
                {menuItems.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(item.href.split('?')[0]);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                                isActive
                                    ? "text-white shadow-md"
                                    : "text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                            )}
                            style={isActive ? { background: 'linear-gradient(135deg, #4F46E5, #0D9488)' } : {}}
                        >
                            <item.icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-white" : "text-slate-400")} />
                            {item.name}
                        </Link>
                    );
                })}
            </nav>

            {/* Secondary Nav */}
            <div className="p-3 border-t border-slate-100 space-y-1">
                <p className="px-3 text-[10px] font-bold text-slate-400 mb-3 uppercase tracking-widest mt-1">Account</p>
                {secondaryItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                                isActive
                                    ? "text-white shadow-md"
                                    : "text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                            )}
                            style={isActive ? { background: 'linear-gradient(135deg, #4F46E5, #0D9488)' } : {}}
                        >
                            <item.icon className={cn("w-4 h-4", isActive ? "text-white" : "text-slate-400")} />
                            {item.name}
                        </Link>
                    );
                })}
                <button
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-500 transition-all mt-1 disabled:opacity-50"
                >
                    {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin text-slate-400" /> : <LogOut className="w-4 h-4 text-slate-400" />}
                    {isLoggingOut ? "Signing Out..." : "Sign Out"}
                </button>
            </div>
        </aside>
    );
}
