"use client";

import { useState, useEffect, useRef, Suspense, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import html2canvas from 'html2canvas-pro';
import jsPDF from 'jspdf';
import {
    ChevronLeft,
    User,
    Briefcase,
    Sparkles,
    Download,
    Plus,
    Trash2,
    Loader2,
    Save,
    Layout,
    Check,
    Zap,
    Edit2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ResumeData {
    personalInfo: {
        name: string;
        title: string;
        email: string;
        phone: string;
        summary: string;
    };
    education: {
        school: string;
        degree: string;
        year: string;
    }[];
    experience: {
        company: string;
        role: string;
        duration: string;
        description: string;
    }[];
    skills: string[];
    certifications: { name: string; url: string }[];
    hobbies: string[];
}

function ResumeBuilder() {
    const searchParams = useSearchParams();
    const [templateId, setTemplateId] = useState(searchParams.get("template") || "modern");
    const [documentId, setDocumentId] = useState<string | null>(searchParams.get("id"));
    const [isGenerating, setIsGenerating] = useState<string | null>(null);
    const [showTemplateGrid, setShowTemplateGrid] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [documentName, setDocumentName] = useState("Untitled Resume");

    // State for all resume fields
    const [resumeData, setResumeData] = useState<ResumeData>({
        personalInfo: { name: "", title: "", email: "", phone: "", summary: "" },
        education: [{ school: "", degree: "", year: "" }],
        experience: [{ company: "", role: "", duration: "", description: "" }],
        skills: [""],
        certifications: [{ name: "", url: "" }],
        hobbies: [""]
    });

    const handlePersonalInfoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setResumeData({
            ...resumeData,
            personalInfo: { ...resumeData.personalInfo, [e.target.name]: e.target.value }
        });
    };

    const handleGenerateAI = async (section: string, index?: number) => {
        setIsGenerating(section + (index !== undefined ? index : ""));

        let payload: { section: string; context: string | { role: string; company: string } } = { section: "general", context: "" };
        if (section === "summary") {
            payload = {
                section: "summary",
                context: `${resumeData.personalInfo.title || "Professional"} named ${resumeData.personalInfo.name}`
            };
        } else if (section === "experience") {
            const exp = resumeData.experience[index!];
            payload = {
                section: "experience",
                context: { role: exp.role, company: exp.company }
            };
        } else if (section === "skills") {
            payload = {
                section: "skills",
                context: resumeData.personalInfo.title || "Professional"
            };
        }

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: payload, type: 'resume' }),
            });
            const data = await response.json();
            if (data.content) {
                if (data.isFallback) console.info("[Resume Builder] Using fallback AI content.");
                if (section === "summary") {
                    setResumeData(prev => ({
                        ...prev,
                        personalInfo: { ...prev.personalInfo, summary: data.content }
                    }));
                } else if (section === "experience") {
                    const newExp = [...resumeData.experience];
                    newExp[index!].description = data.content;
                    setResumeData(prev => ({ ...prev, experience: newExp }));
                } else if (section === "skills") {
                    const skillArray = data.content.split(',').map((s: string) => s.trim()).filter((s: string) => s);
                    setResumeData(prev => ({ ...prev, skills: skillArray }));
                }
            } else {
                console.warn("[Resume Builder] AI returned no content:", data);
            }
        } catch (error) {
            console.error("[Resume Builder] Network error during AI generation:", error);
            // Silent failure — form state remains unchanged, no crash
        } finally {
            setIsGenerating(null);
        }
    };

    // Pre-populate user data from profile
    useEffect(() => {
        if (!documentId) {
            const fetchUserProfile = async () => {
                try {
                    const res = await fetch("/api/auth/me");
                    const data = await res.json();
                    if (res.ok && data.user) {
                        setResumeData(prev => ({
                            ...prev,
                            personalInfo: {
                                ...prev.personalInfo,
                                name: data.user.fullName || "",
                                email: data.user.email || ""
                            }
                        }));
                    }
                } catch (error) {
                    console.error("Failed to fetch user profile:", error);
                }
            };
            fetchUserProfile();
        }
    }, [documentId]);

    // Load document if ID exists
    useEffect(() => {
        if (documentId) {
            const loadDocument = async () => {
                try {
                    const res = await fetch(`/api/documents?id=${documentId}`);
                    const data = await res.json();
                    if (res.ok && data.documents && data.documents.length > 0) {
                        const doc = data.documents[0];
                        const content = doc.content;
                        // Migrate old string-based certifications to new object format
                        if (content.certifications && content.certifications.length > 0) {
                            content.certifications = content.certifications.map((cert: unknown) => {
                                if (typeof cert === 'string') {
                                    return { name: cert, url: "" };
                                }
                                return cert;
                            });
                        }
                        setResumeData(content);
                        setDocumentName(doc.name);
                    }
                } catch (error) {
                    console.error("Failed to load document:", error);
                }
            };
            loadDocument();
        }
    }, [documentId]);

    const saveDocument = useCallback(async () => {
        setIsSaving(true);
        try {
            const res = await fetch("/api/documents", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: documentId,
                    type: "resume",
                    name: documentName,
                    content: resumeData,
                    templateId
                }),
            });
            const data = await res.json();
            if (res.ok) {
                if (!documentId) {
                    setDocumentId(data.document._id);
                    // Update URL without refreshing
                    const newUrl = `${window.location.pathname}?template=${templateId}&id=${data.document._id}`;
                    window.history.replaceState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
                }

                // Show success feedback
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
    }, [documentId, documentName, resumeData, templateId]);

    // Auto-save logic
    useEffect(() => {
        const timer = setTimeout(() => {
            if (resumeData.personalInfo.name || resumeData.personalInfo.email || resumeData.personalInfo.phone || resumeData.hobbies.some(h => h)) {
                saveDocument();
            }
        }, 5000); // Auto-save after 5 seconds of inactivity

        return () => clearTimeout(timer);
    }, [resumeData, documentName, saveDocument]);

    const resumeRef = useRef<HTMLDivElement>(null);

    const exportPDF = async () => {
        if (!resumeRef.current) {
            alert("Resume preview not found. Please try again.");
            return;
        }

        try {
            setIsSaving(true);
            const currentDocId = await saveDocument(); // Save before export

            // Small delay to ensure any pending renders are committed
            await new Promise(resolve => setTimeout(resolve, 500));

            const canvas = await html2canvas(resumeRef.current, {
                scale: 2,
                useCORS: true,
                logging: true, // Enable logging for easier debugging if it fails
                backgroundColor: "#ffffff"
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

            // Generate Filename
            const fileName = `${documentName || 'Resume'}_ProfileAI.pdf`;

            // Save locally for user
            pdf.save(fileName);

            // Upload to server for storage
            if (currentDocId) {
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
                    // We don't alert here because the user already got their download
                }
            }
        } catch (error: unknown) {
            console.error("PDF Export failed:", error);
            const msg = error instanceof Error ? error.message : String(error);
            alert(`Failed to download PDF. Error: ${msg}. Please try again.`);
        } finally {
            setIsSaving(false);
        }
    };

    const addSectionItem = (section: 'education' | 'experience' | 'skills' | 'certifications' | 'hobbies') => {
        if (section === 'education') {
            setResumeData({ ...resumeData, education: [...resumeData.education, { school: "", degree: "", year: "" }] });
        } else if (section === 'experience') {
            setResumeData({ ...resumeData, experience: [...resumeData.experience, { company: "", role: "", duration: "", description: "" }] });
        } else if (section === 'certifications') {
            setResumeData({ ...resumeData, certifications: [...resumeData.certifications, { name: "", url: "" }] });
        } else {
            setResumeData({ ...resumeData, [section]: [...resumeData[section], ""] });
        }
    };

    const removeSectionItem = (section: 'education' | 'experience' | 'skills' | 'certifications' | 'hobbies', index: number) => {
        const newData = { ...resumeData };
        const items = newData[section] as unknown[];
        items.splice(index, 1);
        setResumeData(newData);
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
                <div className="flex items-center gap-6">
                    <Link href="/tools/select-template?type=resume" className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                        <ChevronLeft className="w-6 h-6 text-slate-600" />
                    </Link>
                    <div className="flex flex-col group relative">
                        <div className="flex items-center gap-2">
                            <input
                                value={documentName}
                                onChange={(e) => setDocumentName(e.target.value)}
                                className="font-black text-xl text-slate-900 tracking-tight bg-transparent border-none outline-none focus:ring-0 w-64 hover:bg-slate-50 rounded-lg transition-all"
                                placeholder="Resume Name"
                            />
                            <Edit2 className="w-4 h-4 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <p className="text-[10px] font-bold text-primary uppercase tracking-widest flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> {templateId} Template
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <button
                            onClick={() => setShowTemplateGrid(!showTemplateGrid)}
                            className="flex items-center gap-2 px-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-100 transition-all text-xs font-bold text-slate-600"
                        >
                            <Layout className="w-4 h-4 text-primary" />
                            Switch Design
                        </button>

                        {showTemplateGrid && (
                            <div className="absolute right-0 top-full mt-2 w-80 bg-white shadow-2xl rounded-3xl border border-slate-100 p-4 grid grid-cols-2 gap-3 z-[100]">
                                {["modern", "corporate", "minimal"].map((id) => (
                                    <button
                                        key={id}
                                        onClick={() => {
                                            setTemplateId(id);
                                            setShowTemplateGrid(false);
                                        }}
                                        className={cn(
                                            "p-3 rounded-2xl border-2 transition-all text-left group",
                                            templateId === id ? "border-primary bg-primary/5" : "border-slate-50 hover:border-slate-200 hover:bg-slate-50"
                                        )}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-primary transition-colors">{id}</span>
                                            {templateId === id && <Check className="w-3 h-3 text-primary" />}
                                        </div>
                                        <div className="h-16 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 group-hover:border-primary/20 transition-all">
                                            <div className={cn(
                                                "w-full h-full",
                                                id === "modern" ? "bg-gradient-to-br from-blue-50 to-white" :
                                                    id === "corporate" ? "bg-slate-50" : "bg-white"
                                            )} />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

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
                        className="bg-slate-900 text-white px-6 py-2.5 rounded-2xl font-bold flex items-center gap-2 hover:bg-black transition-all shadow-lg shadow-slate-200"
                    >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                        Download PDF
                    </button>
                </div>
            </header>

            <div className="flex flex-grow overflow-hidden">
                {/* Left: Input Form */}
                <div className="w-1/2 overflow-y-auto p-10 space-y-12 bg-white border-r border-slate-200">
                    {/* Personal Info */}
                    <section className="space-y-6">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                                <User className="w-5 h-5" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">Personal Information</h2>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="col-span-2">
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Full Name</label>
                                <input
                                    name="name"
                                    value={resumeData.personalInfo.name}
                                    onChange={handlePersonalInfoChange}
                                    placeholder="e.g. John Doe"
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Job Title</label>
                                <input
                                    name="title"
                                    value={resumeData.personalInfo.title}
                                    onChange={handlePersonalInfoChange}
                                    placeholder="e.g. Senior Software Engineer"
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Email Address</label>
                                <input
                                    name="email"
                                    value={resumeData.personalInfo.email}
                                    onChange={handlePersonalInfoChange}
                                    placeholder="john@example.com"
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2 block">Phone Number</label>
                                <input
                                    name="phone"
                                    value={resumeData.personalInfo.phone}
                                    onChange={handlePersonalInfoChange}
                                    placeholder="+1 (555) 123-4567"
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium"
                                />
                            </div>
                            <div className="col-span-2">
                                <div className="flex justify-between items-end mb-2">
                                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Professional Summary</label>
                                    <button
                                        onClick={() => handleGenerateAI("summary")}
                                        disabled={isGenerating === "summary"}
                                        className="text-xs font-bold text-primary flex items-center gap-1 hover:underline disabled:opacity-50"
                                    >
                                        {isGenerating === "summary" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                        Generate with AI
                                    </button>
                                </div>
                                <textarea
                                    name="summary"
                                    value={resumeData.personalInfo.summary}
                                    onChange={handlePersonalInfoChange}
                                    rows={4}
                                    placeholder="Briefly describe your professional background..."
                                    className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-primary outline-none transition-all font-medium resize-none"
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
                                <h2 className="text-xl font-bold text-slate-900">Work Experience</h2>
                            </div>
                            <button
                                onClick={() => addSectionItem('experience')}
                                className="p-2 hover:bg-slate-50 rounded-xl text-primary transition-all"
                            >
                                <Plus className="w-6 h-6" />
                            </button>
                        </div>

                        {resumeData.experience.map((exp, idx) => (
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
                                            const newExp = [...resumeData.experience];
                                            newExp[idx].company = e.target.value;
                                            setResumeData({ ...resumeData, experience: newExp });
                                        }}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-medium text-sm"
                                    />
                                    <input
                                        placeholder="Role"
                                        value={exp.role}
                                        onChange={(e) => {
                                            const newExp = [...resumeData.experience];
                                            newExp[idx].role = e.target.value;
                                            setResumeData({ ...resumeData, experience: newExp });
                                        }}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-medium text-sm"
                                    />
                                    <input
                                        placeholder="Dates (e.g. 2020 - Present)"
                                        value={exp.duration}
                                        onChange={(e) => {
                                            const newExp = [...resumeData.experience];
                                            newExp[idx].duration = e.target.value;
                                            setResumeData({ ...resumeData, experience: newExp });
                                        }}
                                        className="col-span-2 w-full px-4 py-2.5 rounded-xl border border-slate-200 font-medium text-sm"
                                    />
                                </div>
                                <div className="flex justify-between items-end mb-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Description</label>
                                    <button
                                        onClick={() => handleGenerateAI("experience", idx)}
                                        disabled={isGenerating === `experience${idx}`}
                                        className="text-[10px] font-bold text-primary flex items-center gap-1 hover:underline disabled:opacity-50"
                                    >
                                        {isGenerating === `experience${idx}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                        Generate Points
                                    </button>
                                </div>
                                <textarea
                                    placeholder="Describe your achievements..."
                                    value={exp.description}
                                    rows={3}
                                    onChange={(e) => {
                                        const newExp = [...resumeData.experience];
                                        newExp[idx].description = e.target.value;
                                        setResumeData({ ...resumeData, experience: newExp });
                                    }}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-medium text-sm resize-none"
                                />
                            </div>
                        ))}
                    </section>

                    {/* Skills Section */}
                    <section className="space-y-6">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <h2 className="text-xl font-bold text-slate-900">Skills & Expertise</h2>
                            </div>
                            <button
                                onClick={() => handleGenerateAI("skills")}
                                disabled={isGenerating === "skills"}
                                className="text-xs font-bold text-primary flex items-center gap-1 hover:underline disabled:opacity-50"
                            >
                                {isGenerating === "skills" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                AI Suggest Skills
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-3 p-6 rounded-3xl border border-slate-100 bg-slate-50/50">
                            {resumeData.skills.map((skill, idx) => (
                                <div key={idx} className="flex-grow min-w-[120px] relative group">
                                    <input
                                        placeholder="Skill name"
                                        value={skill}
                                        onChange={(e) => {
                                            const newSkills = [...resumeData.skills];
                                            newSkills[idx] = e.target.value;
                                            setResumeData({ ...resumeData, skills: newSkills });
                                        }}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold uppercase tracking-widest bg-white"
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
                                className="px-4 py-2 rounded-xl border border-dashed border-slate-300 text-slate-400 text-[10px] font-bold uppercase tracking-widest hover:border-primary hover:text-primary transition-all"
                            >
                                + Add Skill
                            </button>
                        </div>
                    </section>

                    {/* Certifications Section */}
                    <section className="space-y-6">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600">
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <h2 className="text-xl font-bold text-slate-900">Certifications</h2>
                            </div>
                            <button
                                onClick={() => addSectionItem('certifications')}
                                className="p-2 hover:bg-slate-50 rounded-xl text-primary transition-all"
                            >
                                <Plus className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            {resumeData.certifications.map((cert, idx) => (
                                <div key={idx} className="flex gap-2 group items-start">
                                    <div className="flex-grow space-y-2">
                                        <input
                                            placeholder="Certification name"
                                            value={cert.name || ""}
                                            onChange={(e) => {
                                                const newCerts = [...resumeData.certifications];
                                                newCerts[idx].name = e.target.value;
                                                setResumeData({ ...resumeData, certifications: newCerts });
                                            }}
                                            className="w-full px-4 py-3 rounded-xl border border-slate-200 font-medium text-sm"
                                        />
                                        <input
                                            placeholder="Link URL (Optional)"
                                            value={cert.url || ""}
                                            onChange={(e) => {
                                                const newCerts = [...resumeData.certifications];
                                                newCerts[idx].url = e.target.value;
                                                setResumeData({ ...resumeData, certifications: newCerts });
                                            }}
                                            className="w-full px-4 py-2 rounded-xl border border-slate-200 font-medium text-xs text-slate-500 bg-slate-50"
                                        />
                                    </div>
                                    <button
                                        onClick={() => removeSectionItem('certifications', idx)}
                                        className="p-2 mt-1 text-red-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100 flex-shrink-0"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Hobbies Section */}
                    <section className="space-y-6">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                                    <Zap className="w-5 h-5" />
                                </div>
                                <h2 className="text-xl font-bold text-slate-900">Hobbies</h2>
                            </div>
                            <button
                                onClick={() => addSectionItem('hobbies')}
                                className="p-2 hover:bg-slate-50 rounded-xl text-primary transition-all"
                            >
                                <Plus className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {resumeData.hobbies.map((hobby, idx) => (
                                <div key={idx} className="relative group">
                                    <input
                                        placeholder="Hobby"
                                        value={hobby}
                                        onChange={(e) => {
                                            const newHobbies = [...resumeData.hobbies];
                                            newHobbies[idx] = e.target.value;
                                            setResumeData({ ...resumeData, hobbies: newHobbies });
                                        }}
                                        className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium w-32"
                                    />
                                    <button
                                        onClick={() => removeSectionItem('hobbies', idx)}
                                        className="absolute -top-1 -right-1 w-4 h-4 bg-white shadow-sm rounded-full flex items-center justify-center text-red-500 opacity-0 group-hover:opacity-100 transition-all border border-red-50"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <div className="w-1/2 bg-slate-100 overflow-y-auto p-20 flex justify-center">
                    <div ref={resumeRef} className="w-[595px] min-h-[842px] bg-white shadow-2xl rounded-sm p-12 transition-all transform origin-top shadow-slate-300">
                        {/* Dynamic Template Content */}
                        <div className="w-full h-full font-sans transition-all duration-500" style={{ color: '#0f172a' }}>
                            {templateId === "modern" ? (
                                <div className="space-y-8 animate-in fade-in duration-700">
                                    {/* Premium Modern Header */}
                                    < div className="bg-slate-900 text-white p-8 rounded-2xl shadow-lg relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 -translate-y-1/2 translate-x-1/2"></div>
                                        <div className="relative z-10">
                                            <h1 className="text-5xl font-black tracking-tighter uppercase mb-3">{resumeData.personalInfo.name || "YOUR NAME"}</h1>
                                            <div className="inline-block bg-blue-600 text-white px-4 py-1.5 text-[10px] font-black tracking-[0.2em] transform -skew-x-12 uppercase">
                                                <span className="inline-block transform skew-x-12">{resumeData.personalInfo.title || "PROFESSIONAL TITLE"}</span>
                                            </div>
                                            <div className="flex flex-wrap gap-6 mt-6 text-[10px] font-bold tracking-widest text-slate-300">
                                                {resumeData.personalInfo.email && <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-blue-500 block" /> {resumeData.personalInfo.email}</span>}
                                                {resumeData.personalInfo.phone && <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-blue-500 block" /> {resumeData.personalInfo.phone}</span>}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-12 gap-8">
                                        <div className="col-span-8 space-y-8">
                                            <section>
                                                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] mb-4 flex items-center gap-3 text-blue-600">
                                                    Executive Summary <div className="h-px flex-grow bg-slate-100" />
                                                </h2>
                                                <p className="text-[11px] leading-relaxed font-medium whitespace-pre-wrap text-slate-600 pl-4 border-l-4 border-slate-100 py-1">
                                                    {resumeData.personalInfo.summary || "Summary..."}
                                                </p>
                                            </section>

                                            <section>
                                                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] mb-4 flex items-center gap-3 text-blue-600">
                                                    Experience <div className="h-px flex-grow bg-slate-100" />
                                                </h2>
                                                <div className="space-y-6">
                                                    {resumeData.experience.filter(e => e.company || e.role).map((exp, i) => (
                                                        <div key={i} className="relative pl-6">
                                                            <div className="absolute left-0 top-1.5 bottom-0 w-0.5 bg-slate-100 rounded-full" />
                                                            <div className="absolute left-[-3px] top-1.5 w-2 h-2 rounded-full bg-blue-500 ring-4 ring-white" />

                                                            <div className="flex justify-between items-baseline mb-1">
                                                                <div>
                                                                    <h4 className="font-black text-sm text-slate-900">{exp.role || "ROLE"}</h4>
                                                                    <p className="font-bold text-[10px] tracking-widest mt-0.5 uppercase text-slate-500">{exp.company || "COMPANY NAME"}</p>
                                                                </div>
                                                                <span className="text-[9px] font-black tabular-nums px-2 py-1 rounded-md bg-slate-100 text-slate-500">{exp.duration || "DATES"}</span>
                                                            </div>
                                                            <p className="text-[10px] leading-relaxed font-medium whitespace-pre-wrap text-slate-600 mt-2">
                                                                {exp.description}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </section>
                                        </div>

                                        <div className="col-span-4 space-y-12">
                                            <section>
                                                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] mb-4 text-blue-600">Skills</h2>
                                                <div className="flex flex-wrap gap-2">
                                                    {resumeData.skills.filter(s => s).map((s, i) => (
                                                        <span key={i} className="text-[9px] px-2.5 py-1.5 rounded-lg font-bold bg-slate-100 text-slate-700 transition-all hover:bg-slate-200">{s}</span>
                                                    ))}
                                                </div>
                                            </section>

                                            {resumeData.certifications.filter(c => c).length > 0 && (
                                                <section>
                                                    <h2 className="text-[10px] font-black uppercase tracking-[0.3em] mb-4 text-blue-600">Certs</h2>
                                                    <div className="space-y-2">
                                                        {resumeData.certifications.filter(c => c.name).map((c, i) => (
                                                            <div key={i} className="text-[9px] font-bold text-slate-700 p-2 rounded-lg border border-slate-100 bg-slate-50">
                                                                {c.url ? (
                                                                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 flex items-center justify-between transition-colors">
                                                                        {c.name} <span className="text-[8px] opacity-40">↗</span>
                                                                    </a>
                                                                ) : c.name}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </section>
                                            )}

                                            {resumeData.hobbies.filter(h => h).length > 0 && (
                                                <section>
                                                    <h2 className="text-[10px] font-black uppercase tracking-[0.3em] mb-4 text-blue-600">Interests</h2>
                                                    <div className="flex flex-wrap gap-2">
                                                        {resumeData.hobbies.filter(h => h).map((h, i) => (
                                                            <span key={i} className="text-[9px] font-bold px-2.5 py-1 rounded-full border border-slate-200 text-slate-500">{h}</span>
                                                        ))}
                                                    </div>
                                                </section>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : templateId === "corporate" ? (
                                <div className="space-y-12 text-center animate-in fade-in duration-700 bg-white p-8">
                                    {/* Corporate Elegant Header */}
                                    <div className="border-y-4 border-slate-900 py-10 relative">
                                        <div className="absolute top-1 left-0 right-0 border-t border-slate-300"></div>
                                        <div className="absolute bottom-1 left-0 right-0 border-b border-slate-300"></div>

                                        <h1 className="text-5xl font-serif font-black tracking-tight mb-4 uppercase text-slate-900">{resumeData.personalInfo.name || "YOUR NAME"}</h1>
                                        <div className="text-[11px] font-black tracking-[0.2em] uppercase flex items-center justify-center gap-4 text-slate-500">
                                            <span className="text-slate-800">{resumeData.personalInfo.title || "TITLE"}</span>
                                            {resumeData.personalInfo.email && <>
                                                <span className="text-slate-300">|</span>
                                                <span>{resumeData.personalInfo.email}</span>
                                            </>}
                                            {resumeData.personalInfo.phone && <>
                                                <span className="text-slate-300">|</span>
                                                <span>{resumeData.personalInfo.phone}</span>
                                            </>}
                                        </div>
                                    </div>

                                    <div className="text-left grid grid-cols-1 gap-12 max-w-2xl mx-auto pt-4">
                                        <section>
                                            <h2 className="text-xs font-black uppercase tracking-[0.3em] flex items-center gap-4 mb-6 text-slate-900">
                                                Professional Summary <div className="h-px flex-grow bg-slate-200" />
                                            </h2>
                                            <p className="text-[12px] leading-relaxed font-serif text-slate-700">
                                                {resumeData.personalInfo.summary || "Summary..."}
                                            </p>
                                        </section>

                                        <section>
                                            <h2 className="text-xs font-black uppercase tracking-[0.3em] flex items-center gap-4 mb-6 text-slate-900">
                                                Career History <div className="h-px flex-grow bg-slate-200" />
                                            </h2>
                                            <div className="space-y-8">
                                                {resumeData.experience.filter(e => e.company || e.role).map((exp, i) => (
                                                    <div key={i} className="group">
                                                        <div className="flex justify-between items-end mb-2 border-b border-slate-100 pb-2">
                                                            <div>
                                                                <h4 className="font-black text-sm uppercase text-slate-900">{exp.company || "COMPANY"}</h4>
                                                                <p className="font-semibold text-[11px] uppercase italic mt-1 text-slate-500">{exp.role || "ROLE"}</p>
                                                            </div>
                                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{exp.duration || "DATES"}</span>
                                                        </div>
                                                        <p className="text-[11px] leading-relaxed whitespace-pre-wrap font-serif text-slate-700 mt-3 pl-2 border-l-2 border-slate-200">
                                                            {exp.description}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </section>

                                        <div className="grid grid-cols-2 gap-12 pt-8">
                                            <section>
                                                <h2 className="text-xs font-black uppercase tracking-[0.3em] flex items-center gap-4 mb-6 text-slate-900">
                                                    Core Skills <div className="h-px flex-grow bg-slate-200" />
                                                </h2>
                                                <ul className="grid grid-cols-2 gap-y-3 gap-x-6">
                                                    {resumeData.skills.filter(s => s).map((s, i) => (
                                                        <li key={i} className="text-[11px] font-bold text-slate-700 flex items-center gap-3">
                                                            <div className="w-1.5 h-1.5 bg-slate-400 rounded-sm transform rotate-45" /> {s}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </section>

                                            {(resumeData.certifications.filter(c => c).length > 0 || resumeData.hobbies.filter(h => h).length > 0) && (
                                                <section className="space-y-10">
                                                    {resumeData.certifications.filter(c => c).length > 0 && (
                                                        <div>
                                                            <h2 className="text-xs font-black uppercase tracking-[0.3em] flex items-center gap-4 mb-6 text-slate-900">
                                                                Accolades <div className="h-px flex-grow bg-slate-200" />
                                                            </h2>
                                                            <div className="space-y-3">
                                                                {resumeData.certifications.filter(c => c.name).map((c, i) => (
                                                                    <div key={i} className="text-[11px] font-bold font-serif italic text-slate-700 flex items-center gap-2">
                                                                        <span className="text-slate-300">—</span>
                                                                        {c.url ? (
                                                                            <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors flex items-center gap-1">
                                                                                {c.name} <span className="text-[8px] opacity-40 not-italic">↗</span>
                                                                            </a>
                                                                        ) : c.name}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {resumeData.hobbies.filter(h => h).length > 0 && (
                                                        <div>
                                                            <h2 className="text-xs font-black uppercase tracking-[0.3em] flex items-center gap-4 mb-6 text-slate-900">
                                                                Passions <div className="h-px flex-grow bg-slate-200" />
                                                            </h2>
                                                            <div className="flex flex-wrap gap-x-4 gap-y-2">
                                                                {resumeData.hobbies.filter(h => h).map((h, i) => (
                                                                    <span key={i} className="text-[11px] font-medium font-serif italic text-slate-600">
                                                                        {h}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </section>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : templateId === "minimal" ? (
                                <div className="space-y-12 animate-in fade-in zoom-in-95 duration-700 bg-white p-8">
                                    <div className="max-w-2xl border-l-[6px] border-slate-900 pl-6 py-2">
                                        <div className="text-[9px] font-mono font-bold tracking-[0.5em] uppercase mb-4 flex items-center gap-4 text-slate-400">
                                            DOCUMENT <div className="w-12 h-px bg-slate-200" /> RESUME
                                        </div>
                                        <h1 className="text-6xl font-black tracking-tighter leading-[0.85] mb-4 text-slate-900">
                                            {resumeData.personalInfo.name?.split(' ')[0] || "FIRST"}
                                            <br />
                                            <span className="text-slate-400">{resumeData.personalInfo.name?.split(' ')[1] || "LAST"}</span>
                                        </h1>
                                        <p className="text-sm font-medium leading-relaxed text-slate-600 max-w-lg">
                                            {resumeData.personalInfo.summary || "Summary..."}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-12 gap-10 mt-12 pt-8 border-t-2 border-slate-100">
                                        <div className="col-span-8">
                                            <section className="space-y-8">
                                                <h2 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-900 border-b-2 border-slate-900 pb-2 inline-block">Chronicle</h2>
                                                <div className="space-y-10">
                                                    {resumeData.experience.filter(e => e.company || e.role).map((exp, i) => (
                                                        <div key={i} className="group flex flex-col gap-1">
                                                            <span className="text-[10px] font-mono font-bold tracking-widest text-slate-400">{exp.duration}</span>
                                                            <h4 className="font-black text-lg tracking-tight text-slate-900">{exp.role}</h4>
                                                            <p className="text-xs font-bold uppercase tracking-[0.2em] mb-3 text-slate-500">{exp.company}</p>
                                                            <p className="text-[11px] font-medium leading-relaxed max-w-md text-slate-600">{exp.description}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </section>
                                        </div>

                                        <div className="col-span-4 space-y-10 pl-6 border-l-2 border-slate-100">
                                            <section className="space-y-6">
                                                <h2 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-900">Coordinates</h2>
                                                <div className="space-y-6 text-xs font-black text-slate-800">
                                                    <div className="space-y-1 border-b border-slate-100 pb-3">
                                                        <p className="text-[8px] text-slate-400 uppercase tracking-widest font-mono">Electronic Mail</p>
                                                        <p>{resumeData.personalInfo.email}</p>
                                                    </div>
                                                    <div className="space-y-1 border-b border-slate-100 pb-3">
                                                        <p className="text-[8px] text-slate-400 uppercase tracking-widest font-mono">Direct Line</p>
                                                        <p>{resumeData.personalInfo.phone}</p>
                                                    </div>
                                                </div>
                                            </section>

                                            <section className="space-y-6">
                                                <h2 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-900">Arsenal</h2>
                                                <div className="flex flex-col gap-3">
                                                    {resumeData.skills.filter(s => s).map((s, i) => (
                                                        <span key={i} className="text-[10px] font-black border-b border-slate-200 pb-2 text-slate-700">{s}</span>
                                                    ))}
                                                </div>
                                            </section>

                                            {resumeData.certifications.filter(c => c).length > 0 && (
                                                <section className="space-y-6">
                                                    <h2 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-900">Badges</h2>
                                                    <div className="space-y-4">
                                                        {resumeData.certifications.filter(c => c.name).map((c, i) => (
                                                            <p key={i} className="text-[10px] font-bold leading-snug text-slate-600">
                                                                {c.url ? (
                                                                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:text-amber-600 transition-colors flex items-center gap-1 group">
                                                                        {c.name} <span className="text-[8px] opacity-0 group-hover:opacity-100 transition-opacity">↗</span>
                                                                    </a>
                                                                ) : c.name}
                                                            </p>
                                                        ))}
                                                    </div>
                                                </section>
                                            )}

                                            {resumeData.hobbies.filter(h => h).length > 0 && (
                                                <section className="space-y-6">
                                                    <h2 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-900">Passions</h2>
                                                    <div className="flex flex-col gap-3">
                                                        {resumeData.hobbies.filter(h => h).map((h, i) => (
                                                            <span key={i} className="text-[10px] font-bold border-b border-slate-200 pb-2 text-slate-600">{h}</span>
                                                        ))}
                                                    </div>
                                                </section>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="h-full flex flex-col font-sans animate-in fade-in zoom-in-105 duration-1000">
                                    <div className="flex-grow flex gap-0 rounded-3xl overflow-hidden border-8 border-slate-900 shadow-[0_30px_60px_rgba(0,0,0,0.3)] bg-white" style={{ minHeight: '800px' }}>
                                        <div className="w-[45%] bg-slate-900 p-12 text-white flex flex-col justify-between relative overflow-hidden">
                                            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-indigo-500/10 to-transparent" />
                                            <div className="relative z-10">
                                                <div className="w-16 h-16 bg-indigo-500 rounded-2xl flex items-center justify-center mb-12 rotate-3 shadow-xl shadow-indigo-500/20 mix-blend-screen">
                                                    <div style={{ width: '20px', height: '20px', backgroundColor: '#fff', mask: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 24 24\' stroke-width=\'1.5\' stroke=\'currentColor\'%3E%3Cpath stroke-linecap=\'round\' stroke-linejoin=\'round\' d=\'M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z\' /%3E%3C/svg%3E") no-repeat center' }} />
                                                </div>
                                                <h1 className="text-5xl font-black leading-[0.9] tracking-tighter mb-4 max-w-[90%]">
                                                    {resumeData.personalInfo.name?.split(' ')[0] || "YOUR"}<br />
                                                    <span className="text-indigo-400">{resumeData.personalInfo.name?.split(' ').slice(1).join(' ') || "NAME"}</span>
                                                </h1>
                                                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-12 inline-block px-3 py-1 bg-slate-800 rounded-lg">{resumeData.personalInfo.title || "CREATIVE"}</p>

                                                <div className="space-y-10">
                                                    <section>
                                                        <h3 className="text-[10px] font-black uppercase tracking-widest mb-4 text-indigo-400">Contact</h3>
                                                        <div className="text-[10px] font-bold space-y-3 text-slate-300">
                                                            <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-slate-600 block" /> {resumeData.personalInfo.email}</p>
                                                            <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-slate-600 block" /> {resumeData.personalInfo.phone}</p>
                                                        </div>
                                                    </section>

                                                    <section>
                                                        <h3 className="text-[10px] font-black uppercase tracking-widest mb-4 text-indigo-400">Expertise</h3>
                                                        <div className="flex flex-wrap gap-2">
                                                            {resumeData.skills.filter(s => s).map((s, i) => (
                                                                <span key={i} className="text-[9px] px-2.5 py-1.5 bg-slate-800/80 backdrop-blur-sm rounded-lg font-bold border border-slate-700/50 hover:bg-indigo-500/20 hover:border-indigo-500/50 transition-all">{s}</span>
                                                            ))}
                                                        </div>
                                                    </section>
                                                </div>
                                            </div>
                                            <div className="relative z-10 pt-10 border-t border-slate-800 mt-8">
                                                <p className="text-[8px] font-black uppercase tracking-widest text-slate-500 italic">ProfileAI // Avant-Garde Edition</p>
                                            </div>
                                        </div>

                                        <div className="w-[55%] bg-white p-12 overflow-y-auto">
                                            <section className="mb-10 relative">
                                                <div className="absolute -left-4 top-0 bottom-0 w-1 bg-gradient-to-b from-indigo-500 to-transparent rounded-full" />
                                                <h2 className="text-2xl font-black mb-4 tracking-tight text-slate-900">Vision</h2>
                                                <p className="text-[11px] font-medium leading-relaxed italic text-slate-600">
                                                    {resumeData.personalInfo.summary || "Summary..."}
                                                </p>
                                            </section>

                                            <section className="mb-8">
                                                <h2 className="text-2xl font-black mb-6 tracking-tight text-slate-900">Journey</h2>
                                                <div className="space-y-8">
                                                    {resumeData.experience.filter(e => e.company || e.role).map((exp, i) => (
                                                        <div key={i} className="relative group p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                                                            <div className="flex justify-between items-start mb-2">
                                                                <h4 className="font-black text-sm uppercase text-slate-900">{exp.role}</h4>
                                                                <span className="text-[8px] font-black px-2 py-1 rounded-md text-indigo-600 bg-indigo-50">{exp.duration}</span>
                                                            </div>
                                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-3">{exp.company}</p>
                                                            <p className="text-[10px] leading-relaxed font-medium text-slate-600">{exp.description}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </section>

                                            {resumeData.certifications.filter(c => c).length > 0 && (
                                                <section>
                                                    <h2 className="text-2xl font-black mb-6 tracking-tight" style={{ color: '#0f172a' }}>Milestones</h2>
                                                    <div className="grid grid-cols-1 gap-3">
                                                        {resumeData.certifications.filter(c => c.name).map((c, i) => (
                                                            <div key={i} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                                                <p className="text-[10px] font-black" style={{ color: '#0f172a' }}>
                                                                    {c.url ? (
                                                                        <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:underline text-blue-600 flex items-center gap-1">
                                                                            {c.name} <span className="text-[8px] opacity-50">↗</span>
                                                                        </a>
                                                                    ) : c.name}
                                                                </p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </section>
                                            )}

                                            {resumeData.hobbies.filter(h => h).length > 0 && (
                                                <section className="mt-12">
                                                    <h2 className="text-2xl font-black mb-6 tracking-tight" style={{ color: '#0f172a' }}>Passions</h2>
                                                    <div className="flex flex-wrap gap-2">
                                                        {resumeData.hobbies.filter(h => h).map((h, i) => (
                                                            <span key={i} className="text-[10px] font-bold italic" style={{ color: '#64748b' }}>#{h}</span>
                                                        ))}
                                                    </div>
                                                </section>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div >
        </div >
    );
}

export default function ResumeBuilderPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        }>
            <ResumeBuilder />
        </Suspense>
    );
}
