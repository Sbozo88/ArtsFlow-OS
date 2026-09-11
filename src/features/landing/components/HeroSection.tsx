import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, CheckCircle2, ArrowRight } from 'lucide-react';
import { FadeIn } from './FadeIn';

export const HeroSection: React.FC = () => {
  return (
    <section id="product" className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
      {/* Background glow and subtle grid */}
      <div className="absolute inset-0 bg-landing-bg -z-20"></div>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] -z-10 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,#000_70%,transparent_100%)]"></div>
      
      {/* Soft blue radial glow behind hero */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-blue-400/20 rounded-full blur-[120px] -z-10 pointer-events-none opacity-60"></div>

      {/* Floating abstract UI elements at edges (desktop only) */}
      <div className="hidden lg:block absolute left-[-100px] top-[20%] w-64 bg-landing-surface/70 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-white rotate-[-6deg] opacity-70">
         <div className="flex items-center gap-3 mb-3">
           <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
             <CheckCircle2 className="w-4 h-4 text-emerald-600" />
           </div>
           <div>
             <div className="text-sm font-bold text-landing-text-primary">Attendance</div>
             <div className="text-xs text-landing-text-secondary">Junior Strings - 96%</div>
           </div>
         </div>
         <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
           <div className="h-full bg-emerald-500 w-[96%]"></div>
         </div>
      </div>

      <div className="hidden lg:block absolute right-[-80px] top-[40%] w-64 bg-landing-surface/70 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-white rotate-[4deg] opacity-70">
         <div className="flex items-center justify-between mb-2">
           <div className="text-sm font-bold text-landing-text-primary">Term 3 Invoices</div>
           <div className="text-xs font-semibold text-emerald-600">Paid</div>
         </div>
         <div className="text-xl font-black text-landing-text-primary mb-1">R 45,200</div>
         <div className="text-xs text-landing-text-secondary">Auto-reconciled today</div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <FadeIn>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-landing-surface border border-landing-border text-landing-text-secondary shadow-sm mb-8">
            <Shield className="w-3.5 h-3.5 text-landing-accent-blue" />
            <span>Built for modern arts programmes</span>
          </div>
        </FadeIn>

        <FadeIn delay={100}>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-display font-bold text-landing-text-primary tracking-tight leading-[1.1] max-w-4xl mx-auto">
            Simplify, organise and grow <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-landing-accent-blue to-landing-accent-teal">your entire arts programme.</span>
          </h1>
        </FadeIn>

        <FadeIn delay={200}>
          <p className="mt-6 text-lg sm:text-xl text-landing-text-secondary max-w-2xl mx-auto leading-relaxed">
            Manage learners, teachers, attendance, music, dance, payments, performances and families with one connected platform.
          </p>
        </FadeIn>

        <FadeIn delay={300}>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              to="/start-trial" 
              className="w-full sm:w-auto px-8 py-4 rounded-full text-base font-semibold text-white bg-landing-accent-blue hover:bg-blue-700 shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] transition-all flex items-center justify-center gap-2 group"
            >
              Start Free Trial
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a 
              href="#features" 
              className="w-full sm:w-auto px-8 py-4 rounded-full text-base font-semibold text-slate-700 bg-landing-surface border border-landing-border hover:border-slate-300 hover:bg-landing-bg transition-all flex items-center justify-center"
            >
              Explore ArtsFlow
            </a>
          </div>
          <p className="mt-4 text-xs font-medium text-landing-text-secondary">
            14-day Professional trial · No card required
          </p>
        </FadeIn>

        {/* Large Product Showcase */}
        <FadeIn delay={500} duration={800} className="mt-20 relative mx-auto max-w-5xl">
          <div className="relative rounded-[24px] md:rounded-[32px] p-2 bg-landing-surface/50 backdrop-blur-sm border border-landing-border shadow-2xl shadow-blue-900/5 group perspective-1000">
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-100/40 via-transparent to-teal-50/40 rounded-[24px] md:rounded-[32px] pointer-events-none"></div>
            
            {/* The actual mockup image or structural representation */}
            <div className="bg-landing-bg rounded-[20px] md:rounded-[28px] border border-landing-border overflow-hidden shadow-inner transition-transform duration-700 ease-out group-hover:rotate-x-[2deg] group-hover:scale-[1.01] origin-bottom relative aspect-[16/10] sm:aspect-[16/9] flex flex-col">
               {/* Faux browser header */}
               <div className="h-12 border-b border-landing-border bg-landing-surface flex items-center px-4 gap-2">
                 <div className="flex gap-1.5">
                   <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                   <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                   <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                 </div>
                 <div className="mx-auto h-6 w-48 bg-slate-100 rounded-md"></div>
               </div>
               
               {/* Faux Dashboard UI */}
               <div className="flex-1 p-4 sm:p-6 md:p-8 bg-landing-bg/50 flex flex-col gap-6">
                 {/* Top Stats */}
                 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                   {[1,2,3,4].map(i => (
                     <div key={i} className="bg-landing-surface p-4 rounded-xl border border-landing-border shadow-sm">
                       <div className="w-8 h-8 rounded-lg bg-blue-50 mb-3"></div>
                       <div className="h-3 w-16 bg-slate-200 rounded mb-2"></div>
                       <div className="h-6 w-12 bg-landing-dark-surface rounded"></div>
                     </div>
                   ))}
                 </div>
                 {/* Main Content Area */}
                 <div className="flex-1 flex gap-6">
                   <div className="flex-[2] bg-landing-surface rounded-xl border border-landing-border shadow-sm p-5 flex flex-col">
                     <div className="h-4 w-32 bg-slate-200 rounded mb-6"></div>
                     <div className="flex-1 space-y-4">
                       {[1,2,3].map(i => (
                         <div key={i} className="h-12 w-full bg-landing-bg rounded-lg border border-landing-border flex items-center px-4 gap-4">
                           <div className="w-8 h-8 rounded-full bg-slate-200"></div>
                           <div className="space-y-2 flex-1">
                             <div className="h-2 w-24 bg-slate-300 rounded"></div>
                             <div className="h-2 w-16 bg-slate-200 rounded"></div>
                           </div>
                         </div>
                       ))}
                     </div>
                   </div>
                   <div className="flex-1 bg-landing-surface rounded-xl border border-landing-border shadow-sm p-5 hidden md:block">
                     <div className="h-4 w-24 bg-slate-200 rounded mb-6"></div>
                     <div className="w-full aspect-square rounded-full border-[16px] border-landing-border relative">
                       <div className="absolute inset-0 rounded-full border-[16px] border-blue-500 border-l-transparent border-b-transparent rotate-45"></div>
                     </div>
                   </div>
                 </div>
               </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
};
