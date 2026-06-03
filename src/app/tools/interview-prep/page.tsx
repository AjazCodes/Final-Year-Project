"use client";

import { useState } from "react";
import Sidebar from "@/components/Sidebar";
import {
    Play, RotateCcw, ChevronRight, Loader2,
    Brain, Trophy, AlertTriangle, CheckCircle,
    Lightbulb, Target, BookOpen, ArrowRight
} from "lucide-react";

type Question = {
    id: number;
    text: string;
    options?: string[];
    correctAnswer?: string;
};

type WeakTopic = {
    topic: string;
    advice: string;
};

type ResultData = {
    score: number;
    total: number;
    percentage: number;
    rating: string;
    ratingColor: string;
    ratingBg: string;
    weakTopics: WeakTopic[];
    aiSummary: string;
};

function getRating(percentage: number): { rating: string; ratingColor: string; ratingBg: string } {
    if (percentage >= 90) return { rating: "Excellent", ratingColor: "text-emerald-700", ratingBg: "bg-emerald-50 border-emerald-200" };
    if (percentage >= 75) return { rating: "Good", ratingColor: "text-blue-700", ratingBg: "bg-blue-50 border-blue-200" };
    if (percentage >= 55) return { rating: "Average", ratingColor: "text-amber-700", ratingBg: "bg-amber-50 border-amber-200" };
    return { rating: "Needs Improvement", ratingColor: "text-red-700", ratingBg: "bg-red-50 border-red-200" };
}

export default function InterviewPrepPage() {
    const [field, setField] = useState("");
    const [fieldInput, setFieldInput] = useState("");
    const [fieldSubmitted, setFieldSubmitted] = useState(false);
    const [isStarted, setIsStarted] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentStep, setCurrentStep] = useState(0);
    const [answers, setAnswers] = useState<string[]>([]);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [showResults, setShowResults] = useState(false);
    const [resultData, setResultData] = useState<ResultData | null>(null);
    const [fieldError, setFieldError] = useState("");
    const [level, setLevel] = useState<"Beginner" | "Intermediate" | "Advanced" | null>(null);

    const handleFieldSubmit = () => {
        if (!fieldInput.trim()) {
            setFieldError("Please enter your target interview field.");
            return;
        }
        const trimmed = fieldInput.trim();
        setField(trimmed);
        setFieldSubmitted(true);
        setFieldError("");
    };
    const handleLevelClick = (selectedLevel: "Beginner" | "Intermediate" | "Advanced") => {
        setLevel(selectedLevel);
        startInterview(selectedLevel, fieldInput.trim());
    };

    const startInterview = async (selectedLevel: "Beginner" | "Intermediate" | "Advanced", interviewField: string) => {
        setLevel(selectedLevel);
        setIsGenerating(true);
        setIsStarted(true);
        try {
            const response = await fetch("/api/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt: { level: selectedLevel, field: interviewField },
                    type: "interview",
                }),
            });
            const data = await response.json();
            if (data.content && Array.isArray(data.content) && data.content.length > 0) {
                setQuestions(data.content);
            } else {
                setIsStarted(false);
            }
        } catch {
            setIsStarted(false);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleNext = async () => {
        if (!selectedAnswer) return;

        const newAnswers = [...answers, selectedAnswer];
        setAnswers(newAnswers);
        setSelectedAnswer(null);

        if (currentStep < questions.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            // All answered — calculate and get AI analysis
            setIsAnalyzing(true);
            setShowResults(true);
            await computeResults(newAnswers);
            setIsAnalyzing(false);
        }
    };

    const computeResults = async (finalAnswers: string[]) => {
        let score = 0;
        const wrongTopics: { question: string; correct: string; given: string }[] = [];

        questions.forEach((q, i) => {
            if (q.correctAnswer === finalAnswers[i]) {
                score++;
            } else {
                wrongTopics.push({
                    question: q.text,
                    correct: q.correctAnswer ?? "",
                    given: finalAnswers[i] ?? "No answer",
                });
            }
        });

        const total = questions.length;
        const percentage = Math.round((score / total) * 100);
        const { rating, ratingColor, ratingBg } = getRating(percentage);

        // Get AI weak topic analysis
        let weakTopics: WeakTopic[] = [];
        let aiSummary = "";

        try {
            const res = await fetch("/api/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt: {
                        field,
                        level,
                        score,
                        total,
                        percentage,
                        wrongTopics,
                    },
                    type: "interview-analysis",
                }),
            });
            const data = await res.json();
            if (data.content && data.content.weakTopics) {
                weakTopics = data.content.weakTopics;
                aiSummary = data.content.summary ?? "";
            }
        } catch {
            // fallback weak topics
            weakTopics = wrongTopics.slice(0, 3).map((w) => ({
                topic: w.question.slice(0, 60) + "...",
                advice: `Review the concept: "${w.correct}" — this is a key area in ${field} interviews.`,
            }));
            aiSummary = `You scored ${score}/${total} (${percentage}%). Focus on the topics listed below to improve your ${field} interview performance.`;
        }

        setResultData({ score, total, percentage, rating, ratingColor, ratingBg, weakTopics, aiSummary });
    };

    const resetAll = () => {
        setField("");
        setFieldInput("");
        setLevel(null);
        setIsStarted(false);
        setIsGenerating(false);
        setIsAnalyzing(false);
        setQuestions([]);
        setCurrentStep(0);
        setAnswers([]);
        setSelectedAnswer(null);
        setShowResults(false);
        setResultData(null);
        setFieldError("");
    };

    // ── RESULT SCREEN ────────────────────────────────────────────────────────
    if (showResults) {
        return (
            <div className="flex min-h-screen bg-slate-50">
                <Sidebar />
                <main className="flex-grow p-6 md:p-10 max-w-4xl mx-auto">
                    {isAnalyzing ? (
                        <div className="bg-white rounded-[3rem] p-24 shadow-sm border border-slate-100 flex flex-col items-center justify-center space-y-6 mt-16">
                            <Loader2 className="w-12 h-12 text-primary animate-spin" />
                            <p className="text-slate-400 font-bold uppercase tracking-[0.15em]">AI is analyzing your performance...</p>
                        </div>
                    ) : resultData && (
                        <div className="space-y-8">
                            {/* Header */}
                            <div className="bg-white rounded-[2.5rem] p-10 shadow-md border border-slate-100 text-center space-y-4">
                                <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mx-auto">
                                    <Trophy className="w-10 h-10" />
                                </div>
                                <h2 className="text-4xl font-black text-slate-900">Session Complete!</h2>
                                <p className="text-slate-500 font-medium">
                                    Field: <span className="text-primary font-bold">{field}</span> &nbsp;|&nbsp; Level: <span className="font-bold">{level}</span>
                                </p>

                                {/* Score + Rating */}
                                <div className={`inline-flex items-center gap-4 px-8 py-4 rounded-2xl border-2 ${resultData.ratingBg} mt-2`}>
                                    <span className={`text-5xl font-black ${resultData.ratingColor}`}>
                                        {resultData.score}/{resultData.total}
                                    </span>
                                    <div className="text-left">
                                        <p className={`text-xl font-black ${resultData.ratingColor}`}>{resultData.rating}</p>
                                        <p className={`text-sm font-bold ${resultData.ratingColor} opacity-75`}>{resultData.percentage}% correct</p>
                                    </div>
                                </div>

                                {/* Stars */}
                                <div className="flex justify-center gap-1 mt-2">
                                    {[1, 2, 3, 4, 5].map((s) => (
                                        <span key={s} className={`text-2xl ${s <= Math.round(resultData.percentage / 20) ? "text-amber-400" : "text-slate-200"}`}>★</span>
                                    ))}
                                </div>
                            </div>

                            {/* AI Summary */}
                            {resultData.aiSummary && (
                                <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                                            <Brain className="w-5 h-5 text-primary" />
                                        </div>
                                        <h3 className="text-lg font-black text-slate-900">AI Performance Summary</h3>
                                    </div>
                                    <p className="text-slate-600 leading-relaxed font-medium">{resultData.aiSummary}</p>
                                </div>
                            )}

                            {/* Weak Topics */}
                            {resultData.weakTopics.length > 0 && (
                                <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
                                            <AlertTriangle className="w-5 h-5 text-amber-500" />
                                        </div>
                                        <h3 className="text-lg font-black text-slate-900">
                                            Topics to Strengthen in <span className="text-primary">{field}</span>
                                        </h3>
                                    </div>
                                    <div className="space-y-4">
                                        {resultData.weakTopics.map((wt, i) => (
                                            <div key={i} className="flex gap-4 p-4 bg-amber-50/60 rounded-2xl border border-amber-100">
                                                <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                                                    <BookOpen className="w-4 h-4 text-amber-600" />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-800 text-sm">{wt.topic}</p>
                                                    <p className="text-slate-500 text-sm mt-1">{wt.advice}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* All-correct celebration */}
                            {resultData.weakTopics.length === 0 && (
                                <div className="bg-emerald-50 border border-emerald-200 rounded-[2rem] p-8 flex items-center gap-4">
                                    <CheckCircle className="w-10 h-10 text-emerald-500 shrink-0" />
                                    <div>
                                        <p className="font-black text-emerald-800 text-lg">Outstanding Performance!</p>
                                        <p className="text-emerald-700 text-sm mt-1">You answered everything correctly. You are ready for the real {field} interview!</p>
                                    </div>
                                </div>
                            )}

                            {/* Improvement tip */}
                            {resultData.percentage < 90 && (
                                <div className="bg-blue-50 border border-blue-100 rounded-[2rem] p-6 flex items-start gap-4">
                                    <Lightbulb className="w-8 h-8 text-blue-500 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-bold text-blue-800">Pro Tip</p>
                                        <p className="text-blue-700 text-sm mt-1">
                                            Practice the weak topics above, then retake this session to track your improvement. Consistent practice is key to {field} interview success.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Retake button */}
                            <button
                                onClick={resetAll}
                                className="bg-slate-900 text-white px-10 py-5 rounded-[2rem] font-black flex items-center justify-center gap-3 mx-auto hover:bg-primary transition-colors"
                            >
                                <RotateCcw className="w-5 h-5" /> Retake Practice
                            </button>
                        </div>
                    )}
                </main>
            </div>
        );
    }

    // ── QUIZ SCREEN ──────────────────────────────────────────────────────────
    if (isStarted) {
        return (
            <div className="flex min-h-screen bg-slate-50">
                <Sidebar />
                <main className="flex-grow p-6 md:p-10 max-w-4xl mx-auto">
                    <div className="space-y-8">
                        {/* Progress bar */}
                        <div className="flex justify-between items-center bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm">
                            <div className="flex items-center gap-3">
                                <span className="bg-primary text-white text-xs font-black px-3 py-1 rounded-full">{level}</span>
                                <span className="text-slate-500 text-sm font-bold">{field}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-bold text-slate-500">
                                    {isGenerating ? "Loading..." : `${currentStep + 1} / ${questions.length}`}
                                </span>
                                <div className="w-40 h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-primary transition-all duration-500"
                                        style={{ width: questions.length ? `${((currentStep + 1) / questions.length) * 100}%` : "0%" }}
                                    />
                                </div>
                            </div>
                        </div>

                        {isGenerating ? (
                            <div className="bg-white rounded-[3rem] p-24 shadow-sm border border-slate-100 flex flex-col items-center justify-center space-y-6">
                                <Loader2 className="w-12 h-12 text-primary animate-spin" />
                                <p className="text-slate-400 font-bold uppercase tracking-[0.15em]">
                                    AI is preparing your <span className="text-primary">{field}</span> questions...
                                </p>
                            </div>
                        ) : (
                            <div className="bg-white rounded-[3rem] p-10 md:p-14 shadow-2xl border border-slate-100 space-y-8">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                                        <Target className="w-5 h-5 text-primary" />
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-900 leading-snug italic">
                                        &ldquo;{questions[currentStep]?.text}&rdquo;
                                    </h3>
                                </div>

                                <div className="grid grid-cols-1 gap-3">
                                    {questions[currentStep]?.options?.map((option, i) => (
                                        <button
                                            key={i}
                                            onClick={() => setSelectedAnswer(option)}
                                            className={`w-full text-left p-5 rounded-2xl border-2 transition-all flex justify-between items-center group
                                                ${selectedAnswer === option
                                                    ? "border-primary bg-primary/5 shadow-md"
                                                    : "border-slate-100 hover:border-primary/50 hover:bg-primary/3"
                                                }`}
                                        >
                                            <span className={`font-semibold ${selectedAnswer === option ? "text-primary" : "text-slate-700"}`}>
                                                {option}
                                            </span>
                                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all shrink-0
                                                ${selectedAnswer === option
                                                    ? "bg-primary border-primary"
                                                    : "border-slate-200 group-hover:border-primary/50"
                                                }`}>
                                                {selectedAnswer === option && <CheckCircle className="w-4 h-4 text-white" />}
                                            </div>
                                        </button>
                                    ))}
                                </div>

                                <div className="flex justify-end">
                                    <button
                                        onClick={handleNext}
                                        disabled={!selectedAnswer}
                                        className={`flex items-center gap-2 px-8 py-4 rounded-2xl font-black transition-all
                                            ${selectedAnswer
                                                ? "bg-primary text-white hover:bg-primary/90 shadow-lg"
                                                : "bg-slate-100 text-slate-400 cursor-not-allowed"
                                            }`}
                                    >
                                        {currentStep < questions.length - 1 ? "Next" : "Submit"} <ArrowRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        );
    }

    // ── START SCREEN ─────────────────────────────────────────────────────────
    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar />
            <main className="flex-grow p-6 md:p-10 max-w-4xl mx-auto">
                <div className="space-y-12">
                    <header className="text-center">
                        <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center text-primary mx-auto mb-6">
                            <Brain className="w-10 h-10" />
                        </div>
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight italic">AI Interview Trainer</h1>
                        <p className="text-slate-500 mt-3 text-lg font-medium max-w-xl mx-auto">
                            Enter your target field and select a difficulty level. AI will generate personalized questions and analyze your performance.
                        </p>
                    </header>

                    {/* Field input */}
                    <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm space-y-4">
                        <label className="block font-black text-slate-800 text-lg">
                            <span className="flex items-center gap-2 mb-3">
                                <Target className="w-5 h-5 text-primary" />
                                What field are you preparing for?
                            </span>
                        </label>
                        <input
                            type="text"
                            value={fieldInput}
                            onChange={(e) => { setFieldInput(e.target.value); setFieldError(""); }}
                            onKeyDown={(e) => { if (e.key === "Enter" && fieldInput.trim()) handleFieldSubmit(); }}
                            placeholder="e.g. Software Engineering, Data Science, Product Management, Finance..."
                            className={`w-full px-6 py-4 rounded-2xl border-2 text-slate-800 font-medium focus:outline-none focus:border-primary transition-colors
                                ${fieldError ? "border-red-400 bg-red-50" : "border-slate-200 bg-slate-50"}`}
                        />
                        
                    </div>

                {/* Proceed button */}
                {!fieldSubmitted && (
                    <button
                        onClick={handleFieldSubmit}
                        className="bg-primary text-white px-6 py-3 rounded-[2rem] mt-4 hover:bg-primary/90 transition-colors"
                    >
                        Proceed
                    </button>
                )}

                {/* Level cards */}
                {fieldSubmitted && (
                    <div>
                        <p className="text-slate-500 font-bold text-sm uppercase tracking-widest mb-5 text-center">Select Difficulty Level</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {[
                                { level: "Beginner", desc: "Foundational concepts for entry-level roles.", icon: "🌱" },
                                { level: "Intermediate", desc: "Architecture and problem-solving focus.", icon: "🚀" },
                                { level: "Advanced", desc: "Expert patterns and system design.", icon: "🏆" },
                            ].map((l) => (
                                <button
                                    key={l.level}
                                    onClick={() => handleLevelClick(l.level as "Beginner" | "Intermediate" | "Advanced")}
                                    className="bg-white p-8 rounded-[2.5rem] border-2 border-slate-100 shadow-sm hover:shadow-xl hover:border-primary transition-all text-left group"
                                >
                                    <div className="text-3xl mb-4">{l.icon}</div>
                                    <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-white transition-all">
                                        <Play className="w-5 h-5 text-slate-400 group-hover:text-white" />
                                    </div>
                                    <h3 className="text-xl font-black text-slate-900 mb-1">{l.level}</h3>
                                    <p className="text-slate-400 text-sm font-medium">{l.desc}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                    {/* How it works */}
                    <div className="bg-gradient-to-br from-primary/5 to-blue-50 rounded-[2rem] p-8 border border-primary/10">
                        <p className="font-black text-slate-800 mb-4 flex items-center gap-2">
                            <Lightbulb className="w-5 h-5 text-primary" /> How it works
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            {[
                                { step: "1", text: "Enter your target interview field" },
                                { step: "2", text: "AI generates field-specific questions" },
                                { step: "3", text: "Get your score, rating & weak topic analysis" },
                            ].map((s) => (
                                <div key={s.step} className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-black text-sm shrink-0">{s.step}</div>
                                    <p className="text-slate-600 font-medium">{s.text}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
