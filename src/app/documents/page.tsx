"use client";

import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { 
    FileText, 
    Mail, 
    Download, 
    Trash2, 
    ExternalLink, 
    Search,
    Calendar,
    Loader2,
    Sparkles,
    Edit2
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Document } from '@/types';

export default function DocumentsPage() {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'resume' | 'cover-letter'>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState('');

    useEffect(() => {
        fetchDocuments();
    }, []);

    const fetchDocuments = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/documents');
            const data = await res.json();
            if (res.ok) {
                setDocuments(data.documents || []);
            }
        } catch (error) {
            console.error("Failed to fetch documents:", error);
        } finally {
            setLoading(false);
        }
    };

    const deleteDocument = async (id: string) => {
        if (!confirm("Are you sure you want to delete this document?")) return;

        try {
            const res = await fetch(`/api/documents?id=${id}`, { method: 'DELETE' });
            if (res.ok) {
                setDocuments(documents.filter(doc => doc._id !== id));
            } else {
                alert("Failed to delete document");
            }
        } catch (error) {
            console.error("Delete failed:", error);
        }
    };

    const saveRename = async (id: string) => {
        if (!editingName.trim()) {
            setEditingId(null);
            return;
        }

        try {
            const res = await fetch('/api/documents', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, name: editingName })
            });

            if (res.ok) {
                const data = await res.json();
                setDocuments(documents.map(doc => doc._id === id ? data.document : doc));
            } else {
                alert("Failed to rename document");
            }
        } catch (error) {
            console.error("Rename failed:", error);
        } finally {
            setEditingId(null);
        }
    };

    const filteredDocs = documents.filter(doc => {
        const matchesType = filter === 'all' || doc.type === filter;
        const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesType && matchesSearch;
    });

    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar />

            <main className="flex-grow p-10 max-w-7xl mx-auto w-full">
                <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                        <div className="flex items-center gap-2 mb-2 text-primary">
                            <Sparkles className="w-5 h-5" />
                            <span className="text-xs font-black uppercase tracking-widest">Storage</span>
                        </div>
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Your Documents</h1>
                        <p className="text-slate-500 mt-2 font-medium">Manage and organize your career assets in one place.</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                            <input 
                                placeholder="Search documents..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-11 pr-6 py-3 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm font-medium w-64 shadow-sm"
                            />
                        </div>
                    </div>
                </header>

                {/* Filter Tabs */}
                <div className="flex items-center gap-2 mb-8 bg-white p-1.5 rounded-2xl border border-slate-200 w-fit shadow-sm">
                    {(['all', 'resume', 'cover-letter'] as const).map((type) => (
                        <button
                            key={type}
                            onClick={() => setFilter(type)}
                            className={cn(
                                "px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                                filter === type 
                                    ? "bg-slate-900 text-white shadow-md shadow-slate-200 scale-105" 
                                    : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                            )}
                        >
                            {type.replace('-', ' ')}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[2.5rem] border border-slate-200 border-dashed">
                        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Loading your documents...</p>
                    </div>
                ) : filteredDocs.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredDocs.map((doc) => (
                            <div key={doc._id} className="group bg-white rounded-[2rem] border border-slate-100 p-6 hover:shadow-2xl hover:shadow-primary/5 transition-all hover:-translate-y-1 relative">
                                <div className="flex items-start justify-between mb-6">
                                    <div className={cn(
                                        "w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg",
                                        doc.type === 'resume' ? "bg-blue-50 text-blue-600 shadow-blue-100" : "bg-purple-50 text-purple-600 shadow-purple-100"
                                    )}>
                                        {doc.type === 'resume' ? <FileText className="w-6 h-6" /> : <Mail className="w-6 h-6" />}
                                    </div>
                                    <div className="flex items-center gap-1">
                                         <button 
                                            onClick={() => { setEditingId(doc._id); setEditingName(doc.name); }}
                                            className={cn(
                                                "p-2 rounded-xl transition-all",
                                                editingId === doc._id ? "text-primary bg-primary/10" : "text-slate-300 hover:text-primary hover:bg-primary/5"
                                            )}
                                            title="Rename"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                         <button 
                                            onClick={() => deleteDocument(doc._id)}
                                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                            title="Delete"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1 mb-8">
                                    {editingId === doc._id ? (
                                        <input 
                                            autoFocus
                                            value={editingName}
                                            onChange={(e) => setEditingName(e.target.value)}
                                            onBlur={() => saveRename(doc._id)}
                                            onKeyDown={(e) => e.key === 'Enter' && saveRename(doc._id)}
                                            className="w-full px-3 py-1 bg-slate-50 border border-primary rounded-lg text-lg font-black text-slate-900 outline-none"
                                        />
                                    ) : (
                                        <h3 
                                            onClick={() => { setEditingId(doc._id); setEditingName(doc.name); }}
                                            className="text-lg font-black text-slate-900 group-hover:text-primary transition-colors truncate cursor-pointer hover:underline decoration-primary/30 underline-offset-4"
                                        >
                                            {doc.name}
                                        </h3>
                                    )}
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                            <Calendar className="w-3 h-3" />
                                            {doc.updatedAt ? new Date(doc.updatedAt).toLocaleDateString() : 'Recently'}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[10px] font-black text-primary uppercase tracking-widest">
                                            <div className="w-1 h-1 bg-primary rounded-full" />
                                            {doc.templateId} template
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <Link 
                                        href={`/tools/${doc.type}-builder?template=${doc.templateId}&id=${doc._id}`}
                                        className="flex-grow py-3 bg-slate-900 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-black transition-all shadow-lg shadow-slate-100"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                        Continue Editing
                                    </Link>
                                    {doc.pdfUrl && (
                                        <a 
                                            href={doc.pdfUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="p-3 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 transition-all border border-slate-100"
                                            title="Download PDF"
                                        >
                                            <Download className="w-4 h-4" />
                                        </a>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-200 border-dashed">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <FileText className="w-10 h-10 text-slate-300" />
                        </div>
                        <h3 className="text-xl font-black text-slate-900 mb-2">No documents found</h3>
                        <p className="text-slate-500 font-medium max-w-sm mx-auto mb-8">Start by creating a new resume or cover letter using our AI-powered tools.</p>
                        <div className="flex flex-wrap justify-center gap-4">
                            <Link href="/tools/select-template?type=resume" className="px-6 py-3 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:scale-105 transition-all">
                                Create Resume
                            </Link>
                            <Link href="/tools/select-template?type=cover-letter" className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-slate-100 hover:scale-105 transition-all">
                                Create Cover Letter
                            </Link>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
