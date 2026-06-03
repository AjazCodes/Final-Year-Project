"use client";

import { useState, useRef, Suspense, useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import html2canvas from 'html2canvas-pro';
import jsPDF from 'jspdf';
import {
    ChevronLeft,
    Sparkles,
    Download,
    Loader2,
    Briefcase,
    User,
    Plus,
    Trash2,
    Save,
    Check,
    AlertCircle,
    Clock,
    Edit2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ResumeData } from '@/types';

function CoverLetterBuilder() {
    const searchParams = useSearchParams();
    const templateId = searchParams.get("template") || "modern";
    const [isGenerating, setIsGenerating] = useState(false);
    const [generationError, setGenerationError] = useState<string | null>(null);
    const [retryCountdown, setRetryCountdown] = useState<number>(0);
    const countdownRef = useRef<NodeJS.Timeout | null>(null);

    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [letterDate, setLetterDate] = useState(() => new Date().toISOString().split('T')[0]);
    const [formData, setFormData] = useState<ResumeData & { jobTitle: string; companyName: string; jobDescription: string; generatedLetter: string }>({
        personalInfo: { name: "", title: "", email: "", phone: "", summary: "" },
        education: [{ school: "", degree: "", year: "" }],
        experience: [{ company: "", role: "", duration: "", description: "" }],
        skills: [""],
        certifications: [{ name: "", url: "" }],
        hobbies: [""],
        jobTitle: "",
        companyName: "",
        jobDescription: "",
        generatedLetter: ""
    });
    const [documentId, setDocumentId] = useState<string | null>(searchParams.get("id"));
    const [documentName, setDocumentName] = useState("My Cover Letter");

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handlePersonalInfoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({
            ...formData,
            personalInfo: { ...formData.personalInfo, [e.target.name]: e.target.value }
        });
    };

    const addSectionItem = (section: 'education' | 'experience' | 'skills' | 'certifications' | 'hobbies') => {
        if (section === 'education') {
            setFormData({ ...formData, education: [...formData.education, { school: "", degree: "", year: "" }] });
        } else if (section === 'experience') {
            setFormData({ ...formData, experience: [...formData.experience, { company: "", role: "", duration: "", description: "" }] });
        } else if (section === 'certifications') {
            setFormData({ ...formData, certifications: [...formData.certifications, { name: "", url: "" }] });
        } else {
            setFormData({ ...formData, [section]: [...(formData[section] as string[]), ""] });
        }
    };

    const removeSectionItem = (section: 'education' | 'experience' | 'skills' | 'certifications' | 'hobbies', index: number) => {
        const newData = { ...formData };
        const items = newData[section] as unknown[];
        items.splice(index, 1);
        setFormData(newData);
    };

    const saveDocument = useCallback(async () => {
        setIsSaving(true);
        try {
            const res = await fetch("/api/documents", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: documentId,
                    type: "cover-letter",
                    name: documentName,
                    content: formData,
                    templateId
                }),
            });
            const data = await res.json();
            if (res.ok) {
                if (!documentId) {
                    setDocumentId(data.document._id);
                    const newUrl = `${window.location.pathname}?template=${templateId}&id=${data.document._id}`;
                    window.history.replaceState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
                }
                setSaveSuccess(true);
                setTimeout(() => setSaveSuccess(false), 2000);
                return data.document._id;
            }
            return documentId;
        } catch (error) {
            console.error("Failed to save document:", error);
        } finally {
            setIsSaving(false);
        }
    }, [documentId, documentName, formData, templateId]);

    // Auto-save logic
    useEffect(() => {
        const timer = setTimeout(() => {
            if (formData.jobTitle || formData.companyName || formData.generatedLetter) {
                saveDocument();
            }
        }, 5000);
        return () => clearTimeout(timer);
    }, [formData, documentName, saveDocument]);

    // Load document
    useEffect(() => {
        if (documentId) {
            const loadDocument = async () => {
                try {
                    const res = await fetch(`/api/documents?id=${documentId}`);
                    const data = await res.json();
                    if (res.ok && data.documents && data.documents.length > 0) {
                        const doc = data.documents[0];
                        setFormData(doc.content);
                        setDocumentName(doc.name);
                    }
                } catch (error) {
                    console.error("Failed to load document:", error);
                }
            };
            loadDocument();
        }
    }, [documentId]);

    const letterRef = useRef<HTMLDivElement>(null);

    const exportPDF = async () => {
        if (!letterRef.current) {
            alert("Cover Letter preview not found. Please try again.");
            return;
        }

        try {
            setIsSaving(true);
            const currentDocId = await saveDocument();

            if (!currentDocId) {
                alert("Please save your document before exporting.");
                return;
            }

            // Small delay to ensure any pending renders are committed
            await new Promise(resolve => setTimeout(resolve, 500));

            const canvas = await html2canvas(letterRef.current, {
                scale: 2,
                useCORS: true,
                logging: true,
                backgroundColor: "#ffffff"
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

            const fileName = `Cover_Letter_${formData.companyName || 'ProfileAI'}.pdf`;
            pdf.save(fileName);

            // Upload to server
            const pdfBlob = pdf.output('blob');
            
            try {
                await fetch("/api/documents/upload", {
                    method: "POST",
                    headers: { 
                        "Content-Type": "application/pdf",
                        "x-document-id": currentDocId,
                        "x-file-name": encodeURIComponent(fileName)
                    },
                    body: pdfBlob,
                });
            } catch (uploadError) {
                console.error("Failed to upload PDF to server:", uploadError);
            }
        } catch (error: unknown) {
            console.error("PDF Export failed:", error);
            const msg = error instanceof Error ? error.message : String(error);
            alert(`Failed to download PDF. Error: ${msg}. Please try again.`);
        } finally {
            setIsSaving(false);
        }
    };

    // Clear the countdown timer on unmount
    useEffect(() => {
        return () => {
            if (countdownRef.current) clearInterval(countdownRef.current);
        };
    }, []);

    const startRetryCountdown = (seconds: number) => {
        setRetryCountdown(seconds);
        if (countdownRef.current) clearInterval(countdownRef.current);
        countdownRef.current = setInterval(() => {
            setRetryCountdown(prev => {
                if (prev <= 1) {
                    if (countdownRef.current) clearInterval(countdownRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const isQuotaError = useMemo(() => generationError?.includes('quota') || generationError?.includes('rate'), [generationError]);

    const handleGenerateAI = async () => {
        setIsGenerating(true);
        setGenerationError(null);

        const prompt = `You are a professional cover letter writer. Write a compelling, highly personalized cover letter body for the following applicant.

APPLICANT DETAILS:
- Name: ${formData.personalInfo.name || 'The Applicant'}
- Current Title: ${formData.personalInfo.title || 'Professional'}
- Summary: ${formData.personalInfo.summary || 'Experienced professional'}
- Experience: ${JSON.stringify(formData.experience)}
- Education: ${JSON.stringify(formData.education)}
- Skills: ${formData.skills.filter(Boolean).join(', ')}

JOB DETAILS:
- Target Role: ${formData.jobTitle || 'the advertised position'}
- Company: ${formData.companyName || 'the company'}
- Job Description: ${formData.jobDescription || 'Not provided'}

STRICT INSTRUCTIONS:
1. Write ONLY the body paragraphs of the cover letter (3-4 paragraphs).
2. Do NOT include a date, salutation (Dear...), closing (Sincerely, etc.) or signature - those are added separately.
3. First paragraph: Express strong interest in the role and company.
4. Second paragraph: Highlight the most relevant experience and achievements.
5. Third paragraph: Connect specific skills to the job requirements.
6. Final paragraph: Call to action - express enthusiasm for an interview.
7. Use the applicant's real information. No placeholders like [Name] or [Date].
8. Tone: formal, confident, and persuasive.`;

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, type: 'cover-letter' }),
            });
            const data = await response.json();
            if (response.ok && data.content) {
                setFormData(prev => ({ ...prev, generatedLetter: data.content }));
                setGenerationError(null);
            } else {
                const errMsg = data.error || `Server error (${response.status})`;
                setGenerationError(errMsg);
                // Extract countdown seconds from quota error messages
                const secondsMatch = errMsg.match(/(\d+)\s*second/i);
                if (secondsMatch) {
                    startRetryCountdown(parseInt(secondsMatch[1], 10));
                }
            }
        } catch (error) {
            console.error("AI Generation failed", error);
            setGenerationError("Network error. Please check your internet connection and try again.");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2FF 50%, #F0FDFA 100%)' }}>
            <header className="px-8 py-4 flex items-center justify-between sticky top-0 z-50 shadow-md" style={{ background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(79,70,229,0.15)' }}>
                <div className="flex items-center gap-6">
                    <Link href="/tools/select-template?type=cover-letter" className="p-2 hover:bg-indigo-50 rounded-full transition-colors">
                        <ChevronLeft className="w-6 h-6 text-indigo-500" />
                    </Link>
                    <div className="flex flex-col group relative">
                        <div className="flex items-center gap-2">
                            <input
                                value={documentName}
                                onChange={(e) => setDocumentName(e.target.value)}
                                className="font-black text-xl text-slate-900 tracking-tight bg-transparent border-none outline-none focus:ring-0 w-64 hover:bg-slate-50 rounded-lg transition-all"
                                placeholder="Cover Letter Name"
                            />
                            <Edit2 className="w-4 h-4 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <p className="text-[10px] font-bold text-primary uppercase tracking-widest flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> {templateId} Template
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <button
                        onClick={saveDocument}
                        disabled={isSaving}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-2xl border transition-all",
                            saveSuccess ? "bg-emerald-50 border-emerald-200 text-emerald-600" : "bg-slate-50 border-slate-100 hover:bg-slate-100"
                        )}
                    >
                        {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        ) : saveSuccess ? (
                            <Check className="w-4 h-4" />
                        ) : (
                            <Save className={cn("w-4 h-4", saveSuccess ? "text-emerald-500" : "text-slate-400")} />
                        )}
                        <span className={cn("text-xs font-bold", saveSuccess ? "text-emerald-600" : "text-slate-500")}>
                            {isSaving ? "Saving..." : saveSuccess ? "Saved!" : "Save Now"}
                        </span>
                    </button>
                    <button
                        onClick={exportPDF}
                        disabled={isSaving}
                        className="text-white px-6 py-2.5 rounded-2xl font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-lg hover:scale-105"
                        style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}
                    >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                        Download PDF
                    </button>
                </div>
            </header>

            <div className="flex flex-grow overflow-hidden">
                {/* Left: Input Form */}
                <div className="w-1/2 overflow-y-auto p-10 space-y-12 bg-white/70 border-r border-indigo-100" style={{ backdropFilter: 'blur(8px)' }}>
                    
                    {/* Job Details 第一位 */}
                    <section className="space-y-6">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                                <Briefcase className="w-5 h-5" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">Job Details</h2>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Target Job Title</label>
                                <input
                                    name="jobTitle"
                                    value={formData.jobTitle}
                                    onChange={handleChange}
                                    placeholder="e.g. Project Manager"
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Company Name</label>
                                <input
                                    name="companyName"
                                    value={formData.companyName}
                                    onChange={handleChange}
                                    placeholder="e.g. Microsoft"
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Letter Date</label>
                                <input
                                    type="date"
                                    value={letterDate}
                                    onChange={(e) => setLetterDate(e.target.value)}
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div className="col-span-2">
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Job Description <span className="text-indigo-400 normal-case font-medium">(Recommended for best personalization)</span></label>
                                <textarea
                                    name="jobDescription"
                                    value={formData.jobDescription}
                                    onChange={handleChange}
                                    rows={4}
                                    placeholder="Paste the full job description here for a highly tailored letter..."
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium resize-none text-sm"
                                />
                            </div>
                        </div>
                    </section>
                    
                    {/* User Profile Info Sync */}
                    <section className="space-y-6">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                                <User className="w-5 h-5" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">Your Background</h2>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                             <div className="col-span-2">
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Full Name</label>
                                <input
                                    name="name"
                                    value={formData.personalInfo.name}
                                    onChange={handlePersonalInfoChange}
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Current Title</label>
                                <input
                                    name="title"
                                    value={formData.personalInfo.title}
                                    onChange={handlePersonalInfoChange}
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Email</label>
                                <input
                                    name="email"
                                    value={formData.personalInfo.email}
                                    onChange={handlePersonalInfoChange}
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                        </div>
                    </section>

                    {/* Experience Section */}
                    <section className="space-y-6">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                                    <Briefcase className="w-5 h-5" />
                                </div>
                                <h2 className="text-xl font-bold text-slate-900">Experience</h2>
                            </div>
                            <button
                                onClick={() => addSectionItem('experience')}
                                className="p-2 hover:bg-slate-50 rounded-xl text-primary transition-all"
                            >
                                <Plus className="w-6 h-6" />
                            </button>
                        </div>

                        {formData.experience.map((exp, idx) => (
                            <div key={idx} className="p-6 rounded-3xl border border-slate-100 bg-slate-50/50 space-y-4 relative group">
                                <button
                                    onClick={() => removeSectionItem('experience', idx)}
                                    className="absolute -top-3 -right-3 w-8 h-8 bg-white shadow-md rounded-full flex items-center justify-center text-red-500 opacity-0 group-hover:opacity-100 transition-all border border-red-50"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                <div className="grid grid-cols-2 gap-4">
                                    <input
                                        placeholder="Company"
                                        value={exp.company}
                                        onChange={(e) => {
                                            const newExp = [...formData.experience];
                                            newExp[idx].company = e.target.value;
                                            setFormData({ ...formData, experience: newExp });
                                        }}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-medium text-sm"
                                    />
                                    <input
                                        placeholder="Role"
                                        value={exp.role}
                                        onChange={(e) => {
                                            const newExp = [...formData.experience];
                                            newExp[idx].role = e.target.value;
                                            setFormData({ ...formData, experience: newExp });
                                        }}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-medium text-sm"
                                    />
                                </div>
                            </div>
                        ))}
                    </section>

                    {/* Education Section */}
                    <section className="space-y-6">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                                    <Plus className="w-5 h-5" />
                                </div>
                                <h2 className="text-xl font-bold text-slate-900">Education</h2>
                            </div>
                            <button
                                onClick={() => addSectionItem('education')}
                                className="p-2 hover:bg-slate-50 rounded-xl text-primary transition-all"
                            >
                                <Plus className="w-6 h-6" />
                            </button>
                        </div>

                        {formData.education.map((edu, idx) => (
                            <div key={idx} className="p-6 rounded-3xl border border-slate-100 bg-slate-50/50 space-y-4 relative group">
                                <button
                                    onClick={() => removeSectionItem('education', idx)}
                                    className="absolute -top-3 -right-3 w-8 h-8 bg-white shadow-md rounded-full flex items-center justify-center text-red-500 opacity-0 group-hover:opacity-100 transition-all border border-red-50"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                <div className="grid grid-cols-2 gap-4">
                                    <input
                                        placeholder="School"
                                        value={edu.school}
                                        onChange={(e) => {
                                            const newEdu = [...formData.education];
                                            newEdu[idx].school = e.target.value;
                                            setFormData({ ...formData, education: newEdu });
                                        }}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-medium text-sm"
                                    />
                                    <input
                                        placeholder="Degree"
                                        value={edu.degree}
                                        onChange={(e) => {
                                            const newEdu = [...formData.education];
                                            newEdu[idx].degree = e.target.value;
                                            setFormData({ ...formData, education: newEdu });
                                        }}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-medium text-sm"
                                    />
                                </div>
                            </div>
                        ))}
                    </section>

                    {/* Skills Section */}
                    <section className="space-y-6">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                                <Sparkles className="w-5 h-5" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">Skills</h2>
                        </div>
                        <div className="flex flex-wrap gap-2 p-6 rounded-3xl border border-slate-100 bg-slate-50/50">
                            {formData.skills.map((skill, idx) => (
                                <div key={idx} className="relative group flex-grow min-w-[120px]">
                                    <input
                                        value={skill}
                                        onChange={(e) => {
                                            const newSkills = [...formData.skills];
                                            newSkills[idx] = e.target.value;
                                            setFormData({ ...formData, skills: newSkills });
                                        }}
                                        placeholder="Skill"
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                                    />
                                    <button
                                        onClick={() => removeSectionItem('skills', idx)}
                                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-white shadow-sm rounded-full flex items-center justify-center text-red-500 opacity-0 group-hover:opacity-100 transition-all border border-red-50"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                            <button
                                onClick={() => addSectionItem('skills')}
                                className="px-4 py-2 rounded-xl border border-dashed border-slate-300 text-slate-400 text-xs font-bold hover:border-primary hover:text-primary transition-all"
                            >
                                + Add Skill
                            </button>
                        </div>
                    </section>

                    <button
                        onClick={handleGenerateAI}
                        disabled={isGenerating || retryCountdown > 0}
                        className="w-full py-5 bg-gradient-to-r from-primary to-blue-600 text-white rounded-[2rem] font-black text-lg flex items-center justify-center gap-3 shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isGenerating ? (
                            <><Loader2 className="w-6 h-6 animate-spin" /> Generating — please wait...</>
                        ) : retryCountdown > 0 ? (
                            <><Clock className="w-6 h-6" /> Retry in {retryCountdown}s</>
                        ) : (
                            <><Sparkles className="w-6 h-6" /> Generate Personalised Letter</>
                        )}
                    </button>

                    {generationError && (
                        <div className={`flex items-start gap-3 p-4 rounded-2xl text-sm font-medium ${
                            isQuotaError
                                ? 'bg-amber-50 border border-amber-200 text-amber-800'
                                : 'bg-red-50 border border-red-200 text-red-700'
                        }`}>
                            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                                <p className="font-bold mb-1">{isQuotaError ? 'API Quota Limit Reached' : 'Generation Failed'}</p>
                                <p className="text-xs leading-relaxed opacity-90">{generationError}</p>
                                {isQuotaError && retryCountdown === 0 && (
                                    <button
                                        onClick={handleGenerateAI}
                                        disabled={isGenerating || !formData.jobTitle}
                                        className="mt-2 px-4 py-1.5 bg-amber-600 text-white rounded-xl text-xs font-bold hover:bg-amber-700 transition-all disabled:opacity-50"
                                    >
                                        Try Again
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {formData.generatedLetter && (
                        <section className="space-y-4">
                            <label className="text-xs font-black uppercase tracking-widest text-slate-400 block">Edit Your Letter</label>
                            <textarea
                                name="generatedLetter"
                                value={formData.generatedLetter}
                                onChange={handleChange}
                                rows={15}
                                className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium text-sm leading-relaxed"
                            />
                        </section>
                    )}
                </div>

                <div className="w-1/2 overflow-y-auto flex justify-center py-10 px-8" style={{ background: 'linear-gradient(135deg, #EEF2FF 0%, #F0FDFA 100%)' }}>
                    <div ref={letterRef} className="w-[620px] min-h-[877px] bg-white shadow-2xl" style={{ fontFamily: 'Georgia, "Times New Roman", serif', borderRadius: '4px', overflow: 'hidden' }}>
                        {/* Professional Header Bar */}
                        <div style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)', padding: '32px 40px 28px' }}>
                            <h1 style={{ color: 'white', fontSize: '26px', fontWeight: '800', letterSpacing: '0.04em', margin: 0, fontFamily: 'Arial, sans-serif' }}>
                                {formData.personalInfo.name || 'Your Full Name'}
                            </h1>
                            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '13px', marginTop: '4px', fontFamily: 'Arial, sans-serif', fontStyle: 'italic' }}>
                                {formData.personalInfo.title || 'Professional Title'}
                            </p>
                            <div style={{ display: 'flex', gap: '24px', marginTop: '14px', flexWrap: 'wrap' }}>
                                {formData.personalInfo.email && (
                                    <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '11px', fontFamily: 'Arial, sans-serif' }}>✉ {formData.personalInfo.email}</span>
                                )}
                                {formData.personalInfo.phone && (
                                    <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '11px', fontFamily: 'Arial, sans-serif' }}>✆ {formData.personalInfo.phone}</span>
                                )}
                            </div>
                        </div>

                        {/* Accent Line */}
                        <div style={{ height: '4px', background: 'linear-gradient(90deg, #4F46E5, #0D9488, #34D399)' }} />

                        {/* Letter Body */}
                        <div style={{ padding: '36px 40px 40px' }}>
                            {/* Date */}
                            <p style={{ fontSize: '12px', color: '#64748B', marginBottom: '28px', fontFamily: 'Arial, sans-serif' }}>
                                {letterDate ? new Date(letterDate + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                            </p>

                            {/* Recipient Block */}
                            {(formData.companyName || formData.jobTitle) && (
                                <div style={{ marginBottom: '24px', paddingLeft: '16px', borderLeft: '3px solid #4F46E5' }}>
                                    <p style={{ fontWeight: '700', fontSize: '13px', color: '#1E293B', fontFamily: 'Arial, sans-serif' }}>Hiring Manager</p>
                                    {formData.companyName && <p style={{ fontSize: '13px', color: '#475569', fontFamily: 'Arial, sans-serif' }}>{formData.companyName}</p>}
                                </div>
                            )}

                            {/* Re: Line */}
                            {formData.jobTitle && (
                                <div style={{ marginBottom: '24px', background: '#F8FAFC', borderRadius: '6px', padding: '10px 16px', border: '1px solid #E2E8F0' }}>
                                    <p style={{ fontSize: '12px', color: '#4F46E5', fontWeight: '700', fontFamily: 'Arial, sans-serif' }}>
                                        Re: Application for {formData.jobTitle}{formData.companyName ? ` at ${formData.companyName}` : ''}
                                    </p>
                                </div>
                            )}

                            {/* Salutation */}
                            <p style={{ fontSize: '14px', color: '#1E293B', marginBottom: '18px', fontFamily: 'Georgia, serif' }}>Dear Hiring Manager,</p>

                            {/* Letter Content */}
                            {formData.generatedLetter ? (
                                <div style={{ fontSize: '13.5px', lineHeight: '1.85', color: '#334155', whiteSpace: 'pre-wrap', fontFamily: 'Georgia, serif' }}>
                                    {formData.generatedLetter}
                                </div>
                            ) : (
                                <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                                    <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'linear-gradient(135deg, #EEF2FF, #F0FDFA)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                                        <span style={{ fontSize: '24px' }}>✦</span>
                                    </div>
                                    <p style={{ color: '#94A3B8', fontSize: '13px', fontFamily: 'Arial, sans-serif', fontStyle: 'italic' }}>Fill in your details and click</p>
                                    <p style={{ color: '#4F46E5', fontSize: '14px', fontWeight: '700', fontFamily: 'Arial, sans-serif', marginTop: '4px' }}>"Generate Personalised Letter"</p>
                                    <p style={{ color: '#94A3B8', fontSize: '12px', fontFamily: 'Arial, sans-serif', marginTop: '4px' }}>to create your professional cover letter</p>
                                </div>
                            )}

                            {/* Closing & Signature */}
                            {formData.generatedLetter && (
                                <div style={{ marginTop: '32px' }}>
                                    <p style={{ fontSize: '13.5px', color: '#1E293B', marginBottom: '4px', fontFamily: 'Georgia, serif' }}>Sincerely,</p>
                                    <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '2px solid', borderImage: 'linear-gradient(90deg, #4F46E5, #0D9488) 1' }}>
                                        <p style={{ fontSize: '15px', fontWeight: '700', color: '#1E293B', fontFamily: 'Georgia, serif' }}>{formData.personalInfo.name || 'Your Name'}</p>
                                        <p style={{ fontSize: '12px', color: '#64748B', fontFamily: 'Arial, sans-serif' }}>{formData.personalInfo.title || ''}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function CoverLetterBuilderPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        }>
            <CoverLetterBuilder />
        </Suspense>
    );
}
