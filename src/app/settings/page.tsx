"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import {
    Settings,
    User,
    Lock,
    Loader2,
    Check,
    AlertCircle,
    Mail,
    Phone,
} from "lucide-react";

interface UserProfile {
    fullName: string;
    email: string;
    mobileNumber: string;
    gender: string;
    dob: string;
}

export default function SettingsPage() {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loadingUser, setLoadingUser] = useState(true);

    // Profile fields
    const [fullName, setFullName] = useState("");
    const [mobileNumber, setMobileNumber] = useState("");

    // Password fields
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    // Status states
    const [profileStatus, setProfileStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
    const [profileMessage, setProfileMessage] = useState("");
    const [passwordStatus, setPasswordStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
    const [passwordMessage, setPasswordMessage] = useState("");

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const res = await fetch("/api/auth/me");
                const data = await res.json();
                if (res.ok) {
                    setUser(data.user);
                    setFullName(data.user.fullName || "");
                    setMobileNumber(data.user.mobileNumber || "");
                }
            } finally {
                setLoadingUser(false);
            }
        };
        fetchUser();
    }, []);

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setProfileStatus("saving");
        setProfileMessage("");
        try {
            const res = await fetch("/api/auth/update-profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fullName, mobileNumber }),
            });
            const data = await res.json();
            if (res.ok) {
                setProfileStatus("success");
                setProfileMessage("Profile updated successfully!");
                setUser(prev => prev ? { ...prev, fullName, mobileNumber } : prev);
            } else {
                setProfileStatus("error");
                setProfileMessage(data.error || "Update failed.");
            }
        } catch {
            setProfileStatus("error");
            setProfileMessage("Network error. Please try again.");
        }
        setTimeout(() => setProfileStatus("idle"), 3000);
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setPasswordStatus("error");
            setPasswordMessage("New passwords do not match.");
            return;
        }
        if (newPassword.length < 6) {
            setPasswordStatus("error");
            setPasswordMessage("New password must be at least 6 characters.");
            return;
        }
        setPasswordStatus("saving");
        setPasswordMessage("");
        try {
            const res = await fetch("/api/auth/update-profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ currentPassword, newPassword }),
            });
            const data = await res.json();
            if (res.ok) {
                setPasswordStatus("success");
                setPasswordMessage("Password changed successfully!");
                setCurrentPassword("");
                setNewPassword("");
                setConfirmPassword("");
            } else {
                setPasswordStatus("error");
                setPasswordMessage(data.error || "Password change failed.");
            }
        } catch {
            setPasswordStatus("error");
            setPasswordMessage("Network error. Please try again.");
        }
        setTimeout(() => setPasswordStatus("idle"), 3500);
    };

    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar />

            <main className="flex-grow p-10 max-w-3xl mx-auto">
                {/* Header */}
                <div className="mb-10">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center">
                            <Settings className="w-5 h-5 text-primary" />
                        </div>
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Settings</h1>
                    </div>
                    <p className="text-slate-400 font-medium text-sm ml-[52px]">Manage your account information and security.</p>
                </div>

                {loadingUser ? (
                    <div className="flex items-center justify-center h-48">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="space-y-8">

                        {/* ── Account Info Card ── */}
                        <form onSubmit={handleSaveProfile}>
                            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-10 space-y-6">
                                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                                    <User className="w-5 h-5 text-primary" /> Account Information
                                </h2>

                                {/* Read-only: Email */}
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 flex items-center gap-1">
                                        <Mail className="w-3 h-3" /> Email Address
                                    </label>
                                    <input
                                        value={user?.email || ""}
                                        disabled
                                        className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 bg-slate-50 text-slate-400 font-medium text-sm cursor-not-allowed"
                                    />
                                    <p className="text-[11px] text-slate-400 mt-1 ml-1">Email cannot be changed.</p>
                                </div>

                                {/* Editable: Full Name */}
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 flex items-center gap-1">
                                        <User className="w-3 h-3" /> Full Name
                                    </label>
                                    <input
                                        value={fullName}
                                        onChange={e => setFullName(e.target.value)}
                                        placeholder="Your full name"
                                        required
                                        className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm"
                                    />
                                </div>

                                {/* Editable: Phone */}
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 flex items-center gap-1">
                                        <Phone className="w-3 h-3" /> Mobile Number
                                    </label>
                                    <input
                                        value={mobileNumber}
                                        onChange={e => setMobileNumber(e.target.value)}
                                        placeholder="e.g. +92 300 1234567"
                                        className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm"
                                    />
                                </div>

                                {/* Status banner */}
                                {profileStatus !== "idle" && (
                                    <StatusBanner status={profileStatus} message={profileMessage} />
                                )}

                                <button
                                    type="submit"
                                    disabled={profileStatus === "saving"}
                                    className="w-full py-4 bg-primary text-white rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-primary/90 transition-all disabled:opacity-50"
                                >
                                    {profileStatus === "saving" ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                                    ) : profileStatus === "success" ? (
                                        <><Check className="w-4 h-4" /> Saved!</>
                                    ) : (
                                        "Save Changes"
                                    )}
                                </button>
                            </div>
                        </form>

                        {/* ── Change Password Card ── */}
                        <form onSubmit={handleChangePassword}>
                            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-10 space-y-6">
                                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                                    <Lock className="w-5 h-5 text-primary" /> Change Password
                                </h2>

                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                                        Current Password
                                    </label>
                                    <input
                                        type="password"
                                        value={currentPassword}
                                        onChange={e => setCurrentPassword(e.target.value)}
                                        required
                                        placeholder="Enter current password"
                                        className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                                        New Password
                                    </label>
                                    <input
                                        type="password"
                                        value={newPassword}
                                        onChange={e => setNewPassword(e.target.value)}
                                        required
                                        placeholder="Min. 6 characters"
                                        className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                                        Confirm New Password
                                    </label>
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={e => setConfirmPassword(e.target.value)}
                                        required
                                        placeholder="Re-enter new password"
                                        className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm"
                                    />
                                </div>

                                {/* Status banner */}
                                {passwordStatus !== "idle" && (
                                    <StatusBanner status={passwordStatus} message={passwordMessage} />
                                )}

                                <button
                                    type="submit"
                                    disabled={passwordStatus === "saving"}
                                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-black transition-all disabled:opacity-50"
                                >
                                    {passwordStatus === "saving" ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" /> Changing...</>
                                    ) : passwordStatus === "success" ? (
                                        <><Check className="w-4 h-4" /> Password Changed!</>
                                    ) : (
                                        "Change Password"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </main>
        </div>
    );
}

// Reusable status banner
function StatusBanner({ status, message }: { status: string; message: string }) {
    const isSuccess = status === "success";
    return (
        <div className={`flex items-center gap-3 p-4 rounded-2xl text-sm font-medium ${
            isSuccess
                ? "bg-emerald-50 border border-emerald-200 text-emerald-700"
                : "bg-red-50 border border-red-200 text-red-700"
        }`}>
            {isSuccess
                ? <Check className="w-4 h-4 flex-shrink-0" />
                : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            {message}
        </div>
    );
}
