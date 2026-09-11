import React from 'react';
import { FadeIn } from './FadeIn';
import { Music, Activity, Calendar, Zap, LineChart } from 'lucide-react';

export const DarkPremiumSection: React.FC = () => {
  return (
    <section className="py-24 bg-landing-surface relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* The Feature Island Container */}
        <div className="bg-slate-950 rounded-[40px] p-8 md:p-16 lg:p-24 relative overflow-hidden">
          
          {/* Subtle Grid & Light Trails */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:40px_40px]"></div>
          <div className="absolute -top-1/2 -right-1/4 w-[800px] h-[800px] bg-landing-accent-blue/20 blur-[120px] rounded-full pointer-events-none"></div>
          <div className="absolute -bottom-1/2 -left-1/4 w-[600px] h-[600px] bg-landing-accent-teal/10 blur-[100px] rounded-full pointer-events-none"></div>

          <div className="relative z-10">
            <FadeIn>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-black text-white tracking-tight mb-16 max-w-3xl">
                Everything connected.<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">From rehearsal to performance.</span>
              </h2>
            </FadeIn>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FadeIn delay={100} className="lg:col-span-2">
                <div className="bg-landing-surface/5 border border-white/10 rounded-[24px] p-8 h-full backdrop-blur-sm hover:bg-landing-surface/10 transition-colors group">
                  <div className="w-12 h-12 rounded-full bg-landing-accent-blue/20 flex items-center justify-center mb-6 border border-blue-500/30">
                    <Music className="w-6 h-6 text-blue-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Music Operations</h3>
                  <p className="text-slate-400 text-lg">Manage ensembles, instruments, repertoire, practice and assessment in one central hub.</p>
                </div>
              </FadeIn>

              <FadeIn delay={200}>
                <div className="bg-landing-surface/5 border border-white/10 rounded-[24px] p-8 h-full backdrop-blur-sm hover:bg-landing-surface/10 transition-colors group">
                  <div className="w-12 h-12 rounded-full bg-rose-500/20 flex items-center justify-center mb-6 border border-rose-500/30">
                    <Activity className="w-6 h-6 text-rose-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Dance Operations</h3>
                  <p className="text-slate-400 text-lg">Manage classes, choreography, levels, rehearsal and assessment.</p>
                </div>
              </FadeIn>

              <FadeIn delay={300}>
                <div className="bg-landing-surface/5 border border-white/10 rounded-[24px] p-8 h-full backdrop-blur-sm hover:bg-landing-surface/10 transition-colors group">
                  <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center mb-6 border border-amber-500/30">
                    <Calendar className="w-6 h-6 text-amber-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Performance Operations</h3>
                  <p className="text-slate-400 text-lg">Coordinate participants, consent, transport, schedules and attendance.</p>
                </div>
              </FadeIn>

              <FadeIn delay={400}>
                <div className="bg-landing-surface/5 border border-white/10 rounded-[24px] p-8 h-full backdrop-blur-sm hover:bg-landing-surface/10 transition-colors group">
                  <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center mb-6 border border-purple-500/30">
                    <Zap className="w-6 h-6 text-purple-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Automation</h3>
                  <p className="text-slate-400 text-lg">Turn attendance, consent and payment signals into timely follow-ups.</p>
                </div>
              </FadeIn>

              <FadeIn delay={500}>
                <div className="bg-landing-surface/5 border border-white/10 rounded-[24px] p-8 h-full backdrop-blur-sm hover:bg-landing-surface/10 transition-colors group">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mb-6 border border-emerald-500/30">
                    <LineChart className="w-6 h-6 text-emerald-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">Programme Analytics</h3>
                  <p className="text-slate-400 text-lg">See attendance, finance and programme activity in one management view.</p>
                </div>
              </FadeIn>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
