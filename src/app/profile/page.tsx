"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import {
    User,
    Mail,
    Phone,
    CalendarDays,
    Users,
    Briefcase,
    Award,
    Loader2,
    ShieldAlert,
    Sparkles
} from "lucide-react";

interface UserProfile {
    fullName: string;
    email: string;
    mobileNumber: string;
    gender: string;
    dob: string;
    age?: number;
    skills: string[];
    experience: {
        company: string;
        role: string;
        duration: string;
        description: string;
    }[];
    education: {
        degree: string;
        institution: string;
        year: string;
    }[];
    certifications: string[];
    hobbies: string[];
}

export default function ProfilePage() {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const res = await fetch("/api/auth/me");
                const data = await res.json();
                if (res.ok) {
                    setUser(data.user);
                } else {
                    setError(data.error || "Failed to load profile.");
                }
            } catch {
                setError("Network error. Please try again.");
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, []);

    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar />

            <main className="flex-grow p-10 max-w-5xl mx-auto">
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-10 h-10 animate-spin text-primary" />
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center h-64 gap-4 text-slate-500">
                        <ShieldAlert className="w-12 h-12 text-red-400" />
                        <p className="font-bold text-lg">{error}</p>
                    </div>
                ) : user ? (
                    <div className="space-y-8">

                        {/* ── Profile Header ── */}
                        <div className="bg-white rounded-[3rem] shadow-sm border border-slate-100 overflow-hidden">
                            <div className="h-36 bg-gradient-to-r from-primary to-blue-600" />
                            <div className="px-12 pb-10 relative">
                                {/* Avatar */}
                                <div className="-mt-16 mb-6 w-32 h-32 rounded-[2rem] bg-white p-2 shadow-2xl">
                                    <div className="w-full h-full bg-primary/10 rounded-[1.5rem] flex items-center justify-center">
                                        <User className="w-16 h-16 text-primary" />
                                    </div>
                                </div>

                                <h1 className="text-4xl font-black text-slate-900 tracking-tight">{user.fullName}</h1>
                                <p className="text-sm font-bold text-primary mt-1 uppercase tracking-widest">
                                    ProfileAI Member
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                            {/* ── Left: About + Experience + Certifications ── */}
                            <div className="lg:col-span-8 space-y-8">

                                {/* About / Personal Info */}
                                <section className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm">
                                    <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                                        <User className="w-5 h-5 text-primary" /> Personal Information
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <InfoRow icon={<Mail className="w-4 h-4" />} label="Email" value={user.email} />
                                        <InfoRow icon={<Phone className="w-4 h-4" />} label="Phone" value={user.mobileNumber} />
                                        <InfoRow icon={<Users className="w-4 h-4" />} label="Gender" value={user.gender} />
                                        <InfoRow
                                            icon={<CalendarDays className="w-4 h-4" />}
                                            label="Date of Birth"
                                            value={
                                                user.dob
                                                    ? `${new Date(user.dob).toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" })}${user.age ? `  (${user.age} yrs)` : ""}`
                                                    : "—"
                                            }
                                        />
                                    </div>
                                </section>

                                {/* Experience */}
                                <section className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm">
                                    <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                                        <Briefcase className="w-5 h-5 text-primary" /> Experience
                                    </h3>
                                    {user.experience && user.experience.length > 0 ? (
                                        <div className="space-y-8">
                                            {user.experience.map((exp, i) => (
                                                <div key={i} className="flex gap-5">
                                                    <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center shrink-0">
                                                        <Briefcase className="w-6 h-6 text-primary" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-slate-900">{exp.role || "—"}</h4>
                                                        <p className="text-sm font-bold text-primary">{exp.company || "—"}</p>
                                                        {exp.duration && (
                                                            <p className="text-xs text-slate-400 font-medium mt-0.5">{exp.duration}</p>
                                                        )}
                                                        {exp.description && (
                                                            <p className="text-sm text-slate-500 mt-2 leading-relaxed">{exp.description}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm italic text-slate-400">No experience entries added during registration.</p>
                                    )}
                                </section>

                                {/* Education */}
                                <section className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm">
                                    <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                                        <Award className="w-5 h-5 text-primary" /> Education
                                    </h3>
                                    {user.education && user.education.length > 0 ? (
                                        <div className="space-y-6">
                                            {user.education.map((edu, i) => (
                                                <div key={i} className="flex gap-5">
                                                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                                                        <Award className="w-5 h-5 text-primary" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-slate-900">{edu.degree || "—"}</h4>
                                                        <p className="text-sm font-bold text-primary">{edu.institution || "—"}</p>
                                                        {edu.year && (
                                                            <p className="text-xs text-slate-400 font-medium mt-0.5">{edu.year}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm italic text-slate-400">No education entries added during registration.</p>
                                    )}
                                </section>

                                {/* Certifications */}
                                <section className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm">
                                    <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                                        <Award className="w-5 h-5 text-primary" /> Certifications
                                    </h3>
                                    {user.certifications && user.certifications.length > 0 ? (
                                        <ul className="space-y-3">
                                            {user.certifications.map((cert, i) => (
                                                <li key={i} className="flex items-center gap-3">
                                                    <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                                                    <span className="text-sm font-medium text-slate-700">{cert}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-sm italic text-slate-400">No certifications added during registration.</p>
                                    )}
                                </section>
                            </div>

                            {/* ── Right: Skills ── */}
                            <div className="lg:col-span-4 space-y-8">
                                <section className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm">
                                    <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                                        <Award className="w-5 h-5 text-primary" /> Skills
                                    </h3>
                                    {user.skills && user.skills.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {user.skills.map((skill, i) => (
                                                <span
                                                    key={i}
                                                    className="px-4 py-2 bg-primary/5 border border-primary/20 rounded-xl text-xs font-bold text-primary"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm italic text-slate-400">No skills added during registration.</p>
                                    )}
                                </section>

                                {/* Hobbies */}
                                <section className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm">
                                    <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                                        <Sparkles className="w-5 h-5 text-primary" /> Hobbies
                                    </h3>
                                    {user.hobbies && user.hobbies.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {user.hobbies.map((hobby, i) => (
                                                <span
                                                    key={i}
                                                    className="px-4 py-2 bg-purple-50 border border-purple-200 rounded-xl text-xs font-bold text-purple-700"
                                                >
                                                    {hobby}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm italic text-slate-400">No hobbies added during registration.</p>
                                    )}
                                </section>
                            </div>
                        </div>
                    </div>
                ) : null}
            </main>
        </div>
    );
}

// Small helper component for label+value rows
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="flex items-start gap-3">
            <div className="mt-0.5 text-primary">{icon}</div>
            <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
                <p className="font-bold text-slate-800 text-sm mt-0.5">{value || "—"}</p>
            </div>
        </div>
    );
}
