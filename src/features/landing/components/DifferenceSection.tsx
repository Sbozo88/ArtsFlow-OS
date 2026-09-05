import React from 'react';
import { FadeIn } from './FadeIn';
import { ArrowRight, Sparkles } from 'lucide-react';

export const DifferenceSection: React.FC = () => {
  const oldTools = [
    "Spreadsheets",
    "Paper Registers",
    "WhatsApp",
    "Separate Payment Lists",
    "Event Forms",
    "Instrument Lists"
  ];

  return (
    <section className="py-32 bg-[#F7F8FA] border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <FadeIn>
          <h2 className="text-4xl md:text-5xl font-display font-black text-slate-900 tracking-tight mb-16 max-w-3xl mx-auto">
            Stop managing your programme across disconnected tools.
          </h2>
        </FadeIn>

        <div className="flex flex-col md:flex-row items-center justify-center gap-12 max-w-5xl mx-auto">
          
          <div className="flex-1 w-full relative h-[300px] flex items-center justify-center">
            {oldTools.map((tool, index) => {
              // Scatter them randomly but deterministically
              const positions = [
                { top: '10%', left: '10%', rotate: '-12deg' },
                { top: '20%', left: '60%', rotate: '8deg' },
                { top: '45%', left: '5%', rotate: '-4deg' },
                { top: '55%', left: '55%', rotate: '15deg' },
                { top: '75%', left: '15%', rotate: '-8deg' },
                { top: '80%', left: '70%', rotate: '6deg' },
              ];
              const pos = positions[index];
              return (
                <FadeIn 
                  key={tool} 
                  delay={index * 100}
                  className="absolute"
                  style={{ top: pos.top, left: pos.left, transform: `rotate(${pos.rotate})` }}
                >
                  <div className="bg-white border border-slate-200 shadow-sm rounded-lg px-4 py-2 text-sm font-semibold text-slate-500 whitespace-nowrap">
                    {tool}
                  </div>
                </FadeIn>
              );
            })}
          </div>

          <FadeIn className="hidden md:flex items-center justify-center text-slate-300">
            <ArrowRight className="w-10 h-10" />
          </FadeIn>
          <FadeIn className="md:hidden flex items-center justify-center text-slate-300 rotate-90">
            <ArrowRight className="w-10 h-10" />
          </FadeIn>

          <div className="flex-1 w-full flex items-center justify-center h-[300px]">
            <FadeIn delay={600} direction="left">
              <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xl shadow-blue-900/5 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-teal-50/50"></div>
                <div className="relative z-10 flex flex-col items-center justify-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20 group-hover:scale-105 transition-transform">
                    <Sparkles className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-2xl font-black text-slate-900 font-display">ArtsFlow OS</div>
                  <div className="text-sm font-medium text-slate-500">One connected platform</div>
                </div>
              </div>
            </FadeIn>
          </div>

        </div>
      </div>
    </section>
  );
};
