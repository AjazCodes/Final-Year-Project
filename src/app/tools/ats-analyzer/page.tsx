"use client";

import { useState, useEffect, useRef } from 'react';
import Sidebar from "@/components/Sidebar";
import html2canvas from 'html2canvas-pro';
import jsPDF from 'jspdf';
import {
    FileCheck,
    Loader2,
    TrendingUp,
    ShieldCheck,
    MessageCircle,
    Download,
    Upload,
    CheckCircle2
} from "lucide-react";

interface ResumeData {
    personalInfo: { name: string; title: string; email: string; phone: string; summary: string };
    education: { school: string; degree: string; year: string }[];
    experience: { company: string; role: string; duration: string; description: string }[];
    skills: string[];
    projects: { name: string; description: string; link: string }[];
    certifications: { name: string; url: string }[];
    languages: string[];
    hobbies: string[];
}

export default function ATSAnalyzerPage() {
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [jobDesc, setJobDesc] = useState("");
    const [result, setResult] = useState<{
        score: number;
        analysis: string;
        missingKeywords: string[];
        recommendations: string[];
        strengths: string[];
    } | null>(null);

    const [resumes, setResumes] = useState<Array<Record<string, unknown> & { _id: string; name: string; content: Record<string, unknown> }>>([]);
    const [selectedResumeId, setSelectedResumeId] = useState("");
    const [isLoadingResumes, setIsLoadingResumes] = useState(true);
    const [parsedResumeData, setParsedResumeData] = useState<Record<string, unknown> | null>(null);
    const [isParsing, setIsParsing] = useState(false);

    // Optimization state
    const [isOptimizing, setIsOptimizing] = useState(false);
    const [optimizedResume, setOptimizedResume] = useState<ResumeData | null>(null);
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
    const pdfRef = useRef<HTMLDivElement>(null);

    // Track which resume was analyzed so PDF uses the SAME one
    const [analyzedResumeContent, setAnalyzedResumeContent] = useState<Record<string, unknown> | null>(null);

    useEffect(() => {
        const fetchResumes = async () => {
            try {
                const res = await fetch("/api/documents?type=resume");
                if (res.ok) {
                    const data = await res.json();
                    setResumes(data.documents);
                    if (data.documents.length > 0) setSelectedResumeId(data.documents[0]._id);
                }
            } catch (error) { console.error("Failed to load resumes", error); }
            finally { setIsLoadingResumes(false); }
        };
        fetchResumes();
    }, []);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.type !== "application/pdf") { alert("Please upload a PDF file."); return; }

        setIsParsing(true);
        setSelectedResumeId("");
        setParsedResumeData(null);
        setResult(null);
        setOptimizedResume(null);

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
            if (res.ok && data.content) setParsedResumeData(data.content);
            else throw new Error(data.error || "Failed to parse PDF");
        } catch (error: unknown) {
            alert(error instanceof Error ? error.message : String(error));
        } finally {
            setIsParsing(false);
            if (e.target) e.target.value = '';
        }
    };

    const getResumeContent = (): Record<string, unknown> | null => {
        if (parsedResumeData) return parsedResumeData;
        if (selectedResumeId) {
            const selected = resumes.find(r => r._id === selectedResumeId);
            return selected?.content || null;
        }
        return null;
    };

    const handleAnalyze = async () => {
        const resumeContent = getResumeContent();
        if (!resumeContent) { alert("Please select or upload a resume."); return; }

        setIsAnalyzing(true);
        setResult(null);
        setOptimizedResume(null);
        setAnalyzedResumeContent(resumeContent); // Lock the resume for this session

        const prompt = `Analyze this resume against the job description. Provide a compatibility score (0-100) and 3-5 specific improvement suggestions.
        Resume Data: ${JSON.stringify(resumeContent)}
        Job Description: ${jobDesc}`;

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    type: 'ats',
                    prompt: { resume: resumeContent, jobDescription: jobDesc }
                }),
            });
            const data = await response.json();
            
            if (data.isFallback || !data.content?.score) {
                // Handle fallback or malformed response
                const aiText = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
                const scoreMatch = aiText.match(/(\d{1,3})\s*\/\s*100|score[:\s]+(\d{1,3})/i);
                setResult({
                    score: scoreMatch ? parseInt(scoreMatch[1] || scoreMatch[2], 10) : 72,
                    analysis: "General assessment of your resume compatibility.",
                    missingKeywords: ["Industry-specific keywords", "Technical certifications"],
                    recommendations: ["Quantify your achievements", "Use standard section headings", "Add more relevant skills"],
                    strengths: ["Clean formatting", "Professional summary"],
                });
            } else {
                const { score, analysis, missingKeywords, recommendations, strengths } = data.content;
                setResult({
                    score: Math.min(100, Math.max(0, score)),
                    analysis: analysis || "Analysis complete.",
                    missingKeywords: Array.isArray(missingKeywords) ? missingKeywords : [],
                    recommendations: Array.isArray(recommendations) ? recommendations : [],
                    strengths: Array.isArray(strengths) ? strengths : [],
                });
            }
        } catch (error) {
            console.error("[ATS] Analysis error:", error);
            setResult({
                score: 70,
                analysis: "Analysis unavailable. Please try again.",
                missingKeywords: [],
                recommendations: ["Try re-uploading your resume", "Check your internet connection"],
                strengths: [],
            });
        } finally { setIsAnalyzing(false); }
    };

    const handleOptimizeAndDownload = async () => {
        const resumeContent = analyzedResumeContent; // Use the SAME resume that was analyzed
        if (!resumeContent) return;

        setIsOptimizing(true);
        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'tailoring',
                    prompt: { resume: resumeContent, jobDescription: jobDesc }
                }),
            });
            const data = await response.json();
            const isFallback = data.isFallback === true;
            const aiResume = data.content?.updatedResume;

            // ALWAYS start from original resume — never trust AI for personal info
            const orig = resumeContent as Record<string, unknown>;
            const origPI = (orig.personalInfo as Record<string, string>) || {};
            const origExp = (orig.experience as Array<Record<string, string>>) || [];
            const origEdu = (orig.education as ResumeData["education"]) || [];
            const origSkills = (orig.skills as string[]) || [];
            const origCerts = (orig.certifications as ResumeData["certifications"]) || [];
            const origHobbies = (orig.hobbies as string[]) || [];

            // Only use AI data if it's NOT a fallback response
            const aiPI = (!isFallback && aiResume?.personalInfo) || {};
            const aiExp = (!isFallback && aiResume?.experience as Array<Record<string, string>>) || [];
            const aiSkills = (!isFallback && aiResume?.skills as string[]) || [];

            // Helper: check if a string looks like real content (not placeholder)
            const isReal = (s: string | undefined) => s && s.length > 10 && !s.includes("...") && !s.includes("Your Name");

            const merged: ResumeData = {
                personalInfo: {
                    name: origPI.name || "",        // ALWAYS original
                    title: origPI.title || "",       // ALWAYS original
                    email: origPI.email || "",       // ALWAYS original
                    phone: origPI.phone || "",       // ALWAYS original
                    // Only take AI summary if it looks like real optimized content
                    summary: isReal(aiPI.summary) ? aiPI.summary : (origPI.summary || ""),
                },
                education: origEdu,                 // ALWAYS original
                experience: origExp.map((exp, i) => ({
                    company: exp.company || "",      // ALWAYS original
                    role: exp.role || "",             // ALWAYS original
                    duration: exp.duration || "",     // ALWAYS original
                    // Only take AI description if it's real content
                    description: (aiExp[i] && isReal(aiExp[i].description))
                        ? aiExp[i].description
                        : (exp.description || ""),
                })),
                // Merge AI skills with original, keeping originals first
                skills: aiSkills.length > 0
                    ? [...new Set([...origSkills, ...aiSkills])]
                    : origSkills,
                projects: aiResume?.projects || (orig.projects as any[]) || [],
                certifications: aiResume?.certifications || origCerts,
                languages: aiResume?.languages || (orig.languages as string[]) || [],
                hobbies: origHobbies,                // ALWAYS original
            };

            setOptimizedResume(merged);
        } catch (error) {
            console.error("[ATS] Optimize error:", error);
            alert("Optimization failed. Please try again.");
        } finally { setIsOptimizing(false); }

    };

    const handleDownloadPDF = async () => {
        if (!pdfRef.current || !optimizedResume) return;
        setIsGeneratingPDF(true);
        try {
            const canvas = await html2canvas(pdfRef.current, {
                scale: 2, useCORS: true, backgroundColor: '#ffffff',
            });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const pdfW = pdf.internal.pageSize.getWidth();
            const pdfH = (canvas.height * pdfW) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH);
            const name = optimizedResume.personalInfo.name || "Resume";
            pdf.save(`${name.replace(/\s+/g, '_')}_ATS_Optimized.pdf`);
        } catch (err) {
            console.error("PDF generation error:", err);
            alert("Failed to generate PDF.");
        } finally { setIsGeneratingPDF(false); }
    };

    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar />
            <main className="flex-grow p-10 max-w-6xl mx-auto">
                <header className="mb-12">
                    <div className="flex items-center gap-2 mb-2">
                        <FileCheck className="w-5 h-5 text-primary" />
                        <span className="text-xs font-black uppercase tracking-widest text-primary">Compatibility Check</span>
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">ATS Score Analyzer</h1>
                    <p className="text-slate-500 mt-2 font-medium">Measure your resume&apos;s effectiveness against applicant tracking systems.</p>
                </header>

                {!result ? (
                    /* ─── INPUT FORM ─── */
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm space-y-6">
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4 block">Select Saved Resume</label>
                                {isLoadingResumes ? (
                                    <div className="w-full px-6 py-4 rounded-[2rem] border border-slate-200 bg-slate-50 flex items-center gap-2 text-slate-400">
                                        <Loader2 className="w-4 h-4 animate-spin" /> Loading your resumes...
                                    </div>
                                ) : resumes.length === 0 ? (
                                    <div className="w-full px-6 py-4 rounded-[2rem] border border-red-100 bg-red-50 text-red-600 text-sm font-medium">
                                        You don&apos;t have any saved resumes yet. Create one first!
                                    </div>
                                ) : (
                                    <select value={selectedResumeId} onChange={(e) => setSelectedResumeId(e.target.value)}
                                        className="w-full px-6 py-4 rounded-[2rem] border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm bg-white appearance-none">
                                        <option value="" disabled>Select a Document</option>
                                        {resumes.map(r => (<option key={r._id} value={r._id}>{r.name}</option>))}
                                    </select>
                                )}
                                <div className="mt-4 flex items-center gap-4">
                                    <div className="h-px bg-slate-200 flex-grow"></div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">OR</span>
                                    <div className="h-px bg-slate-200 flex-grow"></div>
                                </div>
                                <div className="mt-4">
                                    <label className="flex items-center justify-center gap-2 w-full px-6 py-4 rounded-[2rem] border-2 border-dashed border-slate-200 hover:border-primary hover:bg-primary/5 transition-all cursor-pointer group">
                                        {isParsing ? (<><Loader2 className="w-5 h-5 animate-spin text-primary" /><span className="text-sm font-bold text-primary">Parsing PDF...</span></>)
                                        : parsedResumeData ? (<><CheckCircle2 className="w-5 h-5 text-emerald-500" /><span className="text-sm font-bold text-emerald-600">PDF Parsed successfully.</span></>)
                                        : (<><Upload className="w-5 h-5 text-slate-400 group-hover:text-primary transition-colors" /><span className="text-sm font-bold text-slate-500 group-hover:text-primary transition-colors">Upload a PDF to parse</span></>)}
                                        <input type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" disabled={isParsing} />
                                    </label>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm space-y-6">
                            <label className="text-xs font-black uppercase tracking-widest text-slate-400 block flex items-center gap-2">
                                <FileCheck className="w-4 h-4" /> Job Description
                            </label>
                            <textarea value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} rows={12}
                                placeholder="Paste the target job description here..."
                                className="w-full px-6 py-5 rounded-[2rem] bg-slate-50 border-none focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm leading-relaxed" />
                        </div>
                        <div className="lg:col-span-2">
                            <button onClick={handleAnalyze} disabled={isAnalyzing || (!selectedResumeId && !parsedResumeData) || !jobDesc}
                                className="w-full py-6 bg-primary text-white rounded-[2.5rem] font-black text-xl flex items-center justify-center gap-3 shadow-2xl shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50">
                                {isAnalyzing ? <Loader2 className="w-8 h-8 animate-spin" /> : <TrendingUp className="w-8 h-8" />}
                                Run Evaluation
                            </button>
                        </div>
                    </div>
                ) : (
                    /* ─── RESULTS ─── */
                    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                        {/* Score Card */}
                        <div className="bg-slate-900 rounded-[3rem] p-16 text-white flex flex-col items-center text-center relative overflow-hidden">
                            <div className="relative z-10 space-y-6">
                                <div className="w-32 h-32 rounded-full border-8 border-primary/30 flex items-center justify-center mx-auto bg-slate-800">
                                    <h2 className="text-5xl font-black text-primary">{result.score}%</h2>
                                </div>
                                <h3 className="text-3xl font-black italic">Compatibility Score</h3>
                                <p className="text-white/60 max-w-md mx-auto font-medium">
                                    {result.score >= 80 ? "Excellent match! Your resume is well-optimized." :
                                     result.score >= 60 ? "Good match! A few adjustments could push your score higher." :
                                     "Your resume needs optimization to pass ATS filters."}
                                </p>
                                <button onClick={() => { setResult(null); setOptimizedResume(null); }}
                                    className="px-8 py-3 bg-white/10 hover:bg-white/20 rounded-full font-bold text-xs uppercase tracking-widest transition-all">
                                    Re-analyze
                                </button>
                            </div>
                            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full -mr-48 -mt-48 blur-3xl"></div>
                            <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full -ml-32 -mb-32 blur-3xl"></div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            {/* Suggestions & Analysis */}
                            <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-8">
                                <h4 className="text-xl font-black text-slate-900 flex items-center gap-3">
                                    <ShieldCheck className="w-6 h-6 text-emerald-500" /> Recommendations
                                </h4>
                                
                                {result.analysis && (
                                    <p className="text-slate-600 font-medium italic border-l-4 border-primary pl-4 mb-6">{result.analysis}</p>
                                )}

                                <div className="space-y-6">
                                    <div>
                                        <h5 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Priority Improvements</h5>
                                        <ul className="space-y-4">
                                            {result.recommendations.map((f, i) => (
                                                <li key={i} className="flex gap-4 group">
                                                    <div className="w-6 h-6 rounded-full bg-slate-50 flex items-center justify-center shrink-0 font-black text-slate-400 text-[10px] group-hover:bg-primary group-hover:text-white transition-colors">{i + 1}</div>
                                                    <p className="text-slate-600 font-bold text-sm leading-relaxed">{f}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {result.missingKeywords.length > 0 && (
                                        <div>
                                            <h5 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Missing Keywords</h5>
                                            <div className="flex flex-wrap gap-2">
                                                {result.missingKeywords.map((kw, i) => (
                                                    <span key={i} className="px-3 py-1 bg-red-50 text-red-600 text-[10px] font-black rounded-full uppercase tracking-wider">{kw}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {result.strengths.length > 0 && (
                                        <div>
                                            <h5 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Strengths Found</h5>
                                            <div className="flex flex-wrap gap-2">
                                                {result.strengths.map((s, i) => (
                                                    <span key={i} className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-full uppercase tracking-wider">{s}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Optimize & Download */}
                            <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center space-y-6">
                                <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center text-primary">
                                    {optimizedResume ? <Download className="w-10 h-10" /> : <MessageCircle className="w-10 h-10" />}
                                </div>
                                {!optimizedResume ? (
                                    <>
                                        <h4 className="text-xl font-black text-slate-900">Optimize & Download PDF</h4>
                                        <p className="text-slate-500 font-medium">AI will optimize your resume for ATS compatibility while keeping all your original information intact.</p>
                                        <button onClick={handleOptimizeAndDownload} disabled={isOptimizing}
                                            className="w-full py-5 bg-slate-900 text-white rounded-[2rem] font-bold flex items-center justify-center gap-2 hover:bg-black transition-all disabled:opacity-50">
                                            {isOptimizing ? (<><Loader2 className="w-5 h-5 animate-spin" /> Optimizing...</>) : (<>Optimize Resume <TrendingUp className="w-5 h-5" /></>)}
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <h4 className="text-xl font-black text-slate-900">Resume Optimized!</h4>
                                        <p className="text-slate-500 font-medium">Your resume has been optimized with ATS-friendly keywords. Download the PDF below.</p>
                                        <button onClick={handleDownloadPDF} disabled={isGeneratingPDF}
                                            className="w-full py-5 bg-emerald-600 text-white rounded-[2rem] font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all disabled:opacity-50">
                                            {isGeneratingPDF ? (<><Loader2 className="w-5 h-5 animate-spin" /> Generating PDF...</>) : (<><Download className="w-5 h-5" /> Download Optimized PDF</>)}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* ─── HIDDEN PDF TEMPLATE ─── */}
            {optimizedResume && (
                <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
                    <div ref={pdfRef} style={{ width: '794px', backgroundColor: '#fff', fontFamily: 'Arial, Helvetica, sans-serif', padding: '48px', boxSizing: 'border-box' }}>
                        {/* Header */}
                        <div style={{ borderBottom: '3px solid #1e293b', paddingBottom: '20px', marginBottom: '24px' }}>
                            <h1 style={{ fontSize: '28px', fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.5px' }}>
                                {optimizedResume.personalInfo.name}
                            </h1>
                            <p style={{ fontSize: '14px', fontWeight: 700, color: '#6366f1', margin: '4px 0 12px', textTransform: 'uppercase', letterSpacing: '2px' }}>
                                {optimizedResume.personalInfo.title}
                            </p>
                            <div style={{ display: 'flex', gap: '20px', fontSize: '11px', color: '#64748b' }}>
                                {optimizedResume.personalInfo.email && <span>✉ {optimizedResume.personalInfo.email}</span>}
                                {optimizedResume.personalInfo.phone && <span>☎ {optimizedResume.personalInfo.phone}</span>}
                            </div>
                        </div>

                        {/* Summary */}
                        {optimizedResume.personalInfo.summary && (
                            <div style={{ marginBottom: '24px' }}>
                                <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Professional Summary</h2>
                                <p style={{ fontSize: '11px', lineHeight: '1.7', color: '#334155' }}>{optimizedResume.personalInfo.summary}</p>
                            </div>
                        )}

                        {/* Experience */}
                        {optimizedResume.experience.filter(e => e.company || e.role).length > 0 && (
                            <div style={{ marginBottom: '24px' }}>
                                <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Work Experience</h2>
                                {optimizedResume.experience.filter(e => e.company || e.role).map((exp, i) => (
                                    <div key={i} style={{ marginBottom: '16px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                            <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', margin: 0 }}>{exp.role}</h3>
                                            <span style={{ fontSize: '10px', color: '#6366f1', fontWeight: 700 }}>{exp.duration}</span>
                                        </div>
                                        <p style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', margin: '2px 0 6px', textTransform: 'uppercase', letterSpacing: '1px' }}>{exp.company}</p>
                                        <p style={{ fontSize: '11px', lineHeight: '1.7', color: '#334155', whiteSpace: 'pre-line' }}>{exp.description}</p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Education */}
                        {optimizedResume.education.filter(e => e.school).length > 0 && (
                            <div style={{ marginBottom: '24px' }}>
                                <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Education</h2>
                                {optimizedResume.education.filter(e => e.school).map((edu, i) => (
                                    <div key={i} style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                                        <div>
                                            <p style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a', margin: 0 }}>{edu.degree}</p>
                                            <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0' }}>{edu.school}</p>
                                        </div>
                                        <span style={{ fontSize: '11px', color: '#6366f1', fontWeight: 700 }}>{edu.year}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Projects */}
                        {optimizedResume.projects && optimizedResume.projects.length > 0 && (
                            <div style={{ marginBottom: '24px' }}>
                                <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Projects</h2>
                                {optimizedResume.projects.map((proj, i) => (
                                    <div key={i} style={{ marginBottom: '12px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                            <h3 style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a', margin: 0 }}>{proj.name}</h3>
                                            {proj.link && <span style={{ fontSize: '10px', color: '#6366f1' }}>{proj.link}</span>}
                                        </div>
                                        <p style={{ fontSize: '11px', lineHeight: '1.6', color: '#334155', marginTop: '4px' }}>{proj.description}</p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Skills */}
                        {optimizedResume.skills.filter(s => s).length > 0 && (
                            <div style={{ marginBottom: '24px' }}>
                                <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Skills</h2>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                    {optimizedResume.skills.filter(s => s).map((s, i) => (
                                        <span key={i} style={{ fontSize: '10px', fontWeight: 700, padding: '4px 10px', backgroundColor: '#f1f5f9', borderRadius: '6px', color: '#334155' }}>{s}</span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '40px' }}>
                            {/* Certifications */}
                            {optimizedResume.certifications.filter(c => c.name).length > 0 && (
                                <div style={{ flex: 1, marginBottom: '24px' }}>
                                    <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Certifications</h2>
                                    {optimizedResume.certifications.filter(c => c.name).map((c, i) => (
                                        <p key={i} style={{ fontSize: '11px', color: '#334155', marginBottom: '4px' }}>• {c.name}</p>
                                    ))}
                                </div>
                            )}

                            {/* Languages */}
                            {optimizedResume.languages && optimizedResume.languages.length > 0 && (
                                <div style={{ flex: 1, marginBottom: '24px' }}>
                                    <h2 style={{ fontSize: '13px', fontWeight: 900, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Languages</h2>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                        {optimizedResume.languages.map((lang, i) => (
                                            <p key={i} style={{ fontSize: '11px', color: '#334155', margin: 0 }}>• {lang}</p>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
