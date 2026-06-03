"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Sidebar from "@/components/Sidebar";
import {
    Check,
    ArrowRight,
    Sparkles,
    Monitor,
    Briefcase,
    Zap,
    Palette
} from "lucide-react";
import { cn } from "@/lib/utils";

const templates = [
    {
        id: "modern",
        name: "Modern Template",
        description: "Sleek, professional, and perfect for tech roles.",
        icon: Monitor,
        color: "bg-blue-500",
        preview: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?q=80&w=2070&auto=format&fit=crop"
    },
    {
        id: "corporate",
        name: "Corporate Template",
        description: "Classic layout for banking, finance, and legal.",
        icon: Briefcase,
        color: "bg-slate-800",
        preview: "https://images.unsplash.com/photo-1512418490979-92798ccc1380?q=80&w=2070&auto=format&fit=crop"
    },
    {
        id: "minimal",
        name: "Minimal Template",
        description: "Clean design focusing on your core achievements.",
        icon: Zap,
        color: "bg-emerald-500",
        preview: "https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?q=80&w=2000&auto=format&fit=crop"
    },
    {
        id: "creative",
        name: "Creative Template",
        description: "Bold and unique for design and marketing roles.",
        icon: Palette,
        color: "bg-purple-500",
        preview: "https://images.unsplash.com/photo-1626125345510-4603468ecd18?q=80&w=2070&auto=format&fit=crop"
    }
];

function TemplateSelection() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const type = searchParams.get("type") || "resume"; // resume or cover-letter
    const [selectedTemplate, setSelectedTemplate] = useState("modern");

    const handleContinue = () => {
        const path = type === "resume" ? "/tools/resume-builder" : "/tools/cover-letter";
        router.push(`${path}?template=${selectedTemplate}`);
    };

    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar />

            <main className="flex-grow p-10 max-w-7xl mx-auto">
                <header className="mb-12">
                    <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-5 h-5 text-primary" />
                        <span className="text-xs font-black uppercase tracking-widest text-primary">Step 1: Choose Design</span>
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                        Select a {type === "resume" ? "Resume" : "Cover Letter"} Template
                    </h1>
                    <p className="text-slate-500 mt-2 font-medium">Choose a template that best represents your professional style.</p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {templates.map((template) => (
                        <div
                            key={template.id}
                            onClick={() => setSelectedTemplate(template.id)}
                            className={cn(
                                "group cursor-pointer relative rounded-[2.5rem] bg-white border-2 transition-all p-4 flex flex-col h-full",
                                selectedTemplate === template.id
                                    ? "border-primary shadow-2xl shadow-primary/10 scale-[1.05]"
                                    : "border-transparent hover:border-slate-200 shadow-sm"
                            )}
                        >
                            <div className="aspect-[3/4] rounded-[2rem] overflow-hidden mb-6 relative">
                                <Image
                                    src={template.preview}
                                    alt={template.name}
                                    fill
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    className="object-cover group-hover:scale-110 transition-transform duration-700"
                                />
                                {selectedTemplate === template.id && (
                                    <div className="absolute inset-0 bg-primary/20 backdrop-blur-sm flex items-center justify-center">
                                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-xl">
                                            <Check className="w-8 h-8 text-primary" />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-start gap-4 flex-grow">
                                <div className={cn(
                                    "w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0",
                                    template.color
                                )}>
                                    <template.icon className="w-6 h-6" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-bold text-slate-900">{template.name}</h3>
                                    <p className="text-slate-400 text-xs font-medium leading-relaxed">{template.description}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-16 flex justify-center">
                    <button
                        onClick={handleContinue}
                        className="bg-slate-900 text-white px-10 py-5 rounded-[2rem] font-black flex items-center gap-3 shadow-2xl shadow-slate-200 hover:bg-black hover:scale-105 active:scale-95 transition-all"
                    >
                        Use Selected Template <ArrowRight className="w-6 h-6" />
                    </button>
                </div>
            </main>
        </div>
    );
}

export default function TemplateSelectionPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <Sparkles className="w-10 h-10 animate-pulse text-primary" />
            </div>
        }>
            <TemplateSelection />
        </Suspense>
    );
}
