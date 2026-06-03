"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from "@/components/Sidebar";
import {
    Zap,
    Sparkles,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Target,
    Upload
} from "lucide-react";

export default function ResumeTailoringPage() {
    const router = useRouter();
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isApplying, setIsApplying] = useState(false);
    const [jobDescription, setJobDescription] = useState("");
    const [resumes, setResumes] = useState<Array<Record<string, unknown> & { _id: string, name: string, templateId: string, content: Record<string, unknown> }>>([]);
    const [selectedResumeId, setSelectedResumeId] = useState("");
    const [isLoadingResumes, setIsLoadingResumes] = useState(true);
    const [parsedResumeData, setParsedResumeData] = useState<Record<string, unknown> | null>(null); // For uploaded PDFs
    const [isParsing, setIsParsing] = useState(false);

    const [analysis, setAnalysis] = useState<{
        skills: string[];
        keywords: string[];
        tips: string;
        match: number;
        updatedResume?: Record<string, unknown>;
    } | null>(null);

    useEffect(() => {
        const fetchResumes = async () => {
            try {
                const res = await fetch("/api/documents?type=resume");
                if (res.ok) {
                    const data = await res.json();
                    setResumes(data.documents);
                    if (data.documents.length > 0) {
                        setSelectedResumeId(data.documents[0]._id);
                    }
                }
            } catch (error) {
                console.error("Failed to load resumes", error);
            } finally {
                setIsLoadingResumes(false);
            }
        };
        fetchResumes();
    }, []);

    const handleAnalyze = async () => {
        if (!selectedResumeId && !parsedResumeData) {
            alert("Please select a saved resume or upload a PDF to tailor.");
            return;
        }

        let resumeContentToAnalyze = parsedResumeData;

        if (selectedResumeId && !parsedResumeData) {
            const selectedResume = resumes.find(r => r._id === selectedResumeId);
            if (!selectedResume) return;
            resumeContentToAnalyze = selectedResume.content;
        }

        if (!resumeContentToAnalyze) return;

        setIsAnalyzing(true);
        const prompt = {
            resume: resumeContentToAnalyze,
            jobDescription
        };

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, type: 'tailoring' }),
            });
            const data = await response.json();

            if (data.content && !data.error) {
                setAnalysis({
                    skills: data.content.skills || [],
                    keywords: data.content.keywords || [],
                    tips: data.content.tips || "",
                    match: data.content.match || 0,
                    updatedResume: data.content.updatedResume
                });
            } else {
                throw new Error(data.error || "Failed to generate analysis");
            }
        } catch (error: unknown) {
            console.error(error);
            const msg = error instanceof Error ? error.message : String(error);
            alert(`Analysis failed: ${msg}`);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleApplyImprovements = async () => {
        if (!analysis?.updatedResume) return;

        let nameToSave = "Tailored Uploaded Resume";
        let templateToSave = "modern";

        if (selectedResumeId && !parsedResumeData) {
            const selectedResume = resumes.find(r => r._id === selectedResumeId);
            if (selectedResume) {
                nameToSave = `${selectedResume.name} (Tailored)`;
                templateToSave = selectedResume.templateId;
            }
        }

        setIsApplying(true);
        try {
            const res = await fetch("/api/documents", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: parsedResumeData ? null : selectedResumeId, // Create new if uploaded, update if selected
                    type: "resume",
                    name: nameToSave,
                    content: analysis.updatedResume,
                    templateId: templateToSave
                }),
            });

            if (res.ok) {
                const data = await res.json();
                router.push(`/tools/resume-builder?template=${templateToSave}&id=${data.document._id}`);
            } else {
                const errData = await res.json();
                throw new Error(errData.error || "Failed to save improvements");
            }
        } catch (error: unknown) {
            console.error("Failed to apply improvements:", error);
            const msg = error instanceof Error ? error.message : String(error);
            alert(`Could not apply improvements: ${msg}`);
        } finally {
            setIsApplying(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.type !== "application/pdf") {
            alert("Please upload a PDF file.");
            return;
        }

        setIsParsing(true);
        setSelectedResumeId(""); // Clear selection when uploading
        setParsedResumeData(null);
        setAnalysis(null); // Clear previous analysis

        try {
            const res = await fetch("/api/parse-resume", {
                method: "POST",
                headers: { 
                    "Content-Type": "application/pdf",
                    "x-file-name": encodeURIComponent(file.name)
                },
                body: file
            });
            const data = await res.json();

            if (res.ok && data.content) {
                setParsedResumeData(data.content);
            } else {
                throw new Error(data.error || "Failed to parse PDF");
            }
        } catch (error: unknown) {
            console.error("PDF Parsing error:", error);
            const msg = error instanceof Error ? error.message : String(error);
            alert(msg);
        } finally {
            setIsParsing(false);
            if (e.target) e.target.value = ''; // Reset input
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar />

            <main className="flex-grow p-10 max-w-6xl mx-auto">
                <header className="mb-12">
                    <div className="flex items-center gap-2 mb-2">
                        <Target className="w-5 h-5 text-primary" />
                        <span className="text-xs font-black uppercase tracking-widest text-primary">Tailoring Tool</span>
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Resume Tailoring</h1>
                    <p className="text-slate-500 mt-2 font-medium">Align your resume with specific job requirements using AI.</p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-12 space-y-8">
                        <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-100 space-y-6">
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4 block">Select Resume to Tailor</label>
                                {isLoadingResumes ? (
                                    <div className="w-full px-6 py-4 rounded-[2rem] border border-slate-200 bg-slate-50 flex items-center gap-2 text-slate-400">
                                        <Loader2 className="w-4 h-4 animate-spin" /> Loading your resumes...
                                    </div>
                                ) : resumes.length === 0 ? (
                                    <div className="w-full px-6 py-4 rounded-[2rem] border border-red-100 bg-red-50 text-red-600 text-sm font-medium">
                                        You don&apos;t have any saved resumes yet. Create one in the Resume Builder first!
                                    </div>
                                ) : (
                                    <select
                                        value={selectedResumeId}
                                        onChange={(e) => setSelectedResumeId(e.target.value)}
                                        className="w-full px-6 py-4 rounded-[2rem] border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm bg-white appearance-none"
                                    >
                                        <option value="" disabled>Select a Document</option>
                                        {resumes.map(r => (
                                            <option key={r._id} value={r._id}>{r.name}</option>
                                        ))}
                                    </select>
                                )}

                                <div className="mt-4 flex items-center gap-4">
                                    <div className="h-px bg-slate-200 flex-grow"></div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">OR</span>
                                    <div className="h-px bg-slate-200 flex-grow"></div>
                                </div>

                                <div className="mt-4">
                                    <label className="flex items-center justify-center gap-2 w-full px-6 py-4 rounded-[2rem] border-2 border-dashed border-slate-200 hover:border-primary hover:bg-primary/5 transition-all cursor-pointer group">
                                        {isParsing ? (
                                            <>
                                                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                                                <span className="text-sm font-bold text-primary">Parsing PDF Document with AI...</span>
                                            </>
                                        ) : parsedResumeData ? (
                                            <>
                                                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                                <span className="text-sm font-bold text-emerald-600">PDF Parsed successfully. Ready to tailor.</span>
                                            </>
                                        ) : (
                                            <>
                                                <Upload className="w-5 h-5 text-slate-400 group-hover:text-primary transition-colors" />
                                                <span className="text-sm font-bold text-slate-500 group-hover:text-primary transition-colors">Upload a PDF to parse</span>
                                            </>
                                        )}
                                        <input
                                            type="file"
                                            accept=".pdf"
                                            onChange={handleFileUpload}
                                            className="hidden"
                                            disabled={isParsing}
                                        />
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4 block">Job Description</label>
                                <textarea
                                    value={jobDescription}
                                    onChange={(e) => setJobDescription(e.target.value)}
                                    rows={8}
                                    placeholder="Paste the job description you want to target..."
                                    className="w-full px-6 py-5 rounded-[2rem] border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm leading-relaxed max-w-full"
                                />
                            </div>

                            <button
                                onClick={handleAnalyze}
                                disabled={isAnalyzing || !jobDescription}
                                className="mt-8 w-full py-5 bg-slate-900 text-white rounded-[2rem] font-black text-lg flex items-center justify-center gap-3 hover:bg-black transition-all shadow-xl disabled:opacity-50"
                            >
                                {isAnalyzing ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
                                Analyze & Suggest Improvements
                            </button>
                        </div>

                        {analysis && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center justify-between">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-1">Tailoring Analysis</h2>
                                        <p className="text-sm font-medium text-slate-500">Based on your selected resume and the provided Job Description</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="w-12 h-12 bg-blue-50 rounded-[1.5rem] flex items-center justify-center text-blue-600 mb-6">
                                            <CheckCircle2 className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-slate-900 mb-4 text-lg">Missing Skills</h3>
                                        {analysis.skills?.length > 0 ? (
                                            <ul className="space-y-3">
                                                {analysis.skills.map((s: string, i: number) => (
                                                    <li key={i} className="text-sm font-bold text-slate-600 flex items-center gap-3">
                                                        <div className="w-1.5 h-1.5 bg-blue-400 rounded-full flex-shrink-0"></div> {s}
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-sm font-medium text-slate-500">Your resume covers all major skills mentioned!</p>
                                        )}
                                    </div>

                                    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="w-12 h-12 bg-amber-50 rounded-[1.5rem] flex items-center justify-center text-amber-600 mb-6">
                                            <Zap className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-slate-900 mb-4 text-lg">Keywords Needed</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {analysis.keywords?.map((k: string, i: number) => (
                                                <span key={i} className="text-[10px] bg-slate-100 px-3 py-1.5 rounded-full font-black text-slate-600 uppercase tracking-widest border border-slate-200">{k}</span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="w-12 h-12 bg-emerald-50 rounded-[1.5rem] flex items-center justify-center text-emerald-600 mb-6">
                                            <AlertCircle className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-slate-900 mb-4 text-lg">ATS Optimization Tips</h3>
                                        <p className="text-sm font-medium text-slate-600 leading-relaxed italic border-l-4 border-emerald-100 pl-4 py-1">
                                            &quot;{analysis.tips}&quot;
                                        </p>
                                    </div>
                                </div>

                                {analysis.updatedResume && (
                                    <div className="bg-primary/5 border border-primary/20 p-10 rounded-[3rem] shadow-sm flex flex-col items-start gap-6">
                                        <div className="w-full">
                                            <h3 className="text-2xl font-black text-slate-900 mb-2 flex items-center gap-3">
                                                <Sparkles className="w-6 h-6 text-primary" /> Tailored Resume Generated
                                            </h3>
                                            <p className="text-sm font-medium text-slate-600 mb-8">
                                                ProfileAI has rewritten your resume to naturally incorporate the missing keywords and align perfectly with the job description.
                                            </p>

                                            {/* Preview Section */}
                                            <div className="bg-white rounded-[2rem] p-8 border border-primary/10 shadow-sm mb-8">
                                                <h4 className="text-xs font-black uppercase tracking-widest text-primary mb-4">Preview: Optimized Summary</h4>
                                                <p className="text-slate-700 text-sm leading-relaxed italic">
                                                    &quot;{String((analysis.updatedResume.personalInfo as Record<string, unknown>)?.summary || 'Optimization applied successfully.')}&quot;
                                                </p>
                                            </div>
                                        </div>

                                        <div className="w-full flex justify-end">
                                            <button
                                                onClick={handleApplyImprovements}
                                                disabled={isApplying}
                                                className="px-10 py-5 bg-primary text-white rounded-[2.5rem] font-black text-lg shadow-xl shadow-primary/30 hover:shadow-2xl hover:-translate-y-1 transition-all flex items-center gap-3"
                                            >
                                                {isApplying ? <Loader2 className="w-6 h-6 animate-spin" /> : <CheckCircle2 className="w-6 h-6" />}
                                                View & Download Tailored Resume
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
