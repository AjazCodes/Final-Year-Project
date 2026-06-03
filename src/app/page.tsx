import Link from 'next/link';
import { ArrowRight, FileText, Briefcase, UserCheck, Sparkles } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col pt-16 overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2FF 50%, #F0FDFA 100%)' }}>

      {/* Animated Background Blobs */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] w-96 h-96 rounded-full opacity-30 animate-pulse-slow" style={{ background: 'radial-gradient(circle, #4F46E5, transparent)' }} />
        <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full opacity-20 animate-pulse-slow" style={{ background: 'radial-gradient(circle, #0D9488, transparent)', animationDelay: '2s' }} />
        <div className="absolute top-[40%] left-[50%] w-64 h-64 rounded-full opacity-10 animate-float" style={{ background: 'radial-gradient(circle, #818CF8, transparent)' }} />
      </div>

      {/* Glassmorphism Header */}
      <header className="fixed top-0 w-full z-50 glass border-b border-white/40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg" style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}>
              <span className="text-white font-black text-base">P</span>
            </div>
            <span className="text-xl font-extrabold tracking-tight" style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>ProfileAI</span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <Link href="#features" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">Features</Link>
            <Link href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">How it Works</Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">
              Log in
            </Link>
            <Link
              href="/register"
              className="text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg hover:shadow-indigo-200 hover:scale-105 transition-all"
              style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-grow z-10">
        {/* Hero Section */}
        <section className="px-4 py-32 md:py-48 max-w-5xl mx-auto flex flex-col items-center text-center">
          <div className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-8 shadow-md" style={{ background: 'linear-gradient(135deg, #EEF2FF, #F0FDFA)', border: '1px solid rgba(79,70,229,0.2)', color: '#4F46E5' }}>
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Career Intelligence Platform
            </div>
          </div>

          <h1 className="animate-slide-up text-5xl md:text-7xl font-black tracking-tight leading-[1.08] mb-8 text-slate-900" style={{ animationDelay: '0.2s' }}>
            Build your career<br className="hidden md:block" />
            <span className="text-gradient"> with precision.</span>
          </h1>

          <p className="animate-slide-up text-lg md:text-xl text-slate-600 mb-12 max-w-2xl leading-relaxed" style={{ animationDelay: '0.3s' }}>
            Generate ATS-optimized resumes, craft tailored cover letters, and master your interviews with AI tools built for modern professionals.
          </p>

          <div className="animate-slide-up flex flex-col sm:flex-row gap-4 w-full sm:w-auto" style={{ animationDelay: '0.4s' }}>
            <Link
              href="/register"
              className="text-white px-8 py-4 rounded-xl font-semibold shadow-xl hover:shadow-indigo-300 hover:scale-105 transition-all flex items-center justify-center gap-2 group"
              style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}
            >
              Start Building Free <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="#features"
              className="glass text-slate-700 border border-white/50 px-8 py-4 rounded-xl font-semibold hover:shadow-md transition-all flex items-center justify-center"
            >
              Explore Features
            </Link>
          </div>

          {/* Stats Row */}
          <div className="animate-fade-in mt-20 grid grid-cols-3 gap-8 max-w-lg" style={{ animationDelay: '0.6s' }}>
            {[
              { value: '10k+', label: 'Resumes Created' },
              { value: '95%', label: 'ATS Pass Rate' },
              { value: '3x', label: 'More Interviews' },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <p className="text-3xl font-black text-gradient">{s.value}</p>
                <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-32 relative z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-20 animate-slide-up">
              <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4 text-slate-900">
                Everything you need to <span className="text-gradient">land the job.</span>
              </h2>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto">A powerful suite of AI tools engineered to accelerate every step of your job search.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {/* Feature 1 */}
              <div className="glass rounded-2xl p-8 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all animate-slide-up group" style={{ animationDelay: '0.1s' }}>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-md group-hover:scale-110 transition-transform" style={{ background: 'linear-gradient(135deg, #4F46E5, #818CF8)' }}>
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-slate-900">Resume Builder</h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Automatically structure and format ATS-friendly resumes. Tailor your experience precisely to every job description you target.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="glass rounded-2xl p-8 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all animate-slide-up group" style={{ animationDelay: '0.2s' }}>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-md group-hover:scale-110 transition-transform" style={{ background: 'linear-gradient(135deg, #0D9488, #34D399)' }}>
                  <Briefcase className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-slate-900">Smart Cover Letters</h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Generate compelling, personalized cover letters instantly by matching your background directly to job requirements.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="glass rounded-2xl p-8 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all animate-slide-up group" style={{ animationDelay: '0.3s' }}>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-md group-hover:scale-110 transition-transform" style={{ background: 'linear-gradient(135deg, #7C3AED, #A78BFA)' }}>
                  <UserCheck className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-slate-900">Interview Prep</h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Conduct realistic AI mock interviews. Get structured, actionable feedback on your technical knowledge and behavioral delivery.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-32 relative z-10">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-4xl font-black tracking-tight mb-16 text-slate-900">
              Up and running in <span className="text-gradient">3 steps.</span>
            </h2>
            <div className="grid md:grid-cols-3 gap-12">
              {[
                { step: '01', title: 'Create Your Profile', desc: 'Enter your experience, skills, and career goals once.' },
                { step: '02', title: 'Generate with AI', desc: 'Let our AI craft perfectly tailored documents in seconds.' },
                { step: '03', title: 'Land the Interview', desc: 'Apply with confidence and ace your interviews.' },
              ].map((item, i) => (
                <div key={i} className="animate-slide-up" style={{ animationDelay: `${i * 0.15}s` }}>
                  <div className="text-5xl font-black text-gradient mb-4 opacity-60">{item.step}</div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-24 z-10 relative">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <div className="rounded-3xl p-12 shadow-2xl text-white" style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}>
              <h2 className="text-4xl font-black mb-4">Ready to accelerate your career?</h2>
              <p className="text-indigo-100 mb-8 text-lg">Join thousands of professionals who already use ProfileAI to land their dream roles.</p>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-white text-indigo-600 font-bold px-8 py-4 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all group"
              >
                Get Started for Free <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="py-12 border-t border-white/40 glass z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)' }}>
              <span className="text-white font-bold text-xs">P</span>
            </div>
            <span className="text-sm font-bold tracking-tight text-gradient">ProfileAI</span>
          </div>
          <p className="text-sm text-slate-500">© {new Date().getFullYear()} ProfileAI. All rights reserved.</p>
          <div className="flex gap-6 text-sm">
            <Link href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Privacy</Link>
            <Link href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Terms</Link>
            <Link href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
