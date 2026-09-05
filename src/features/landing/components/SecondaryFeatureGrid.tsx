import React from 'react';
import { FadeIn } from './FadeIn';
import { CheckCircle2, ArrowRight } from 'lucide-react';

export const SecondaryFeatureGrid: React.FC = () => {
  const pills = [
    "Multi-programme enrolment",
    "Real-time attendance",
    "Instrument tracking",
    "Parent portal"
  ];

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-16 items-center">
          
          <div className="lg:w-1/3">
            <FadeIn>
              <h3 className="text-3xl md:text-4xl font-display font-bold text-slate-900 tracking-tight mb-8">
                Built for real programme operations.
              </h3>
              <div className="space-y-4">
                {pills.map((pill, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-full py-3 px-5 w-fit">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    <span className="font-semibold text-slate-700">{pill}</span>
                  </div>
                ))}
              </div>
            </FadeIn>
          </div>

          <div className="lg:w-2/3 grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
            <FadeIn delay={100} className="h-full">
              <div className="bg-[#F7F8FA] p-8 rounded-[24px] h-full flex flex-col group hover:bg-blue-50 transition-colors duration-300">
                <div className="flex-1 mb-12">
                  <h4 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-blue-600 transition-colors">Resource Library</h4>
                  <p className="text-slate-600">Store and distribute sheet music, backing tracks, and curriculum documents securely to learners and staff.</p>
                </div>
                <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-blue-500 transition-colors" />
              </div>
            </FadeIn>
            
            <FadeIn delay={200} className="h-full">
              <div className="bg-[#F7F8FA] p-8 rounded-[24px] h-full flex flex-col group hover:bg-teal-50 transition-colors duration-300">
                <div className="flex-1 mb-12">
                  <h4 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-teal-600 transition-colors">Staff Collaboration</h4>
                  <p className="text-slate-600">Give educators access to their own timetables, registers, and student progress notes without exposing finance.</p>
                </div>
                <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-teal-500 transition-colors" />
              </div>
            </FadeIn>
            
            <FadeIn delay={300} className="h-full">
              <div className="bg-[#F7F8FA] p-8 rounded-[24px] h-full flex flex-col group hover:bg-purple-50 transition-colors duration-300">
                <div className="flex-1 mb-12">
                  <h4 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-purple-600 transition-colors">Automated Workflows</h4>
                  <p className="text-slate-600">Trigger automatic follow-ups for absent students, pending consent forms, and overdue invoices.</p>
                </div>
                <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-purple-500 transition-colors" />
              </div>
            </FadeIn>
            
            <FadeIn delay={400} className="h-full">
              <div className="bg-[#F7F8FA] p-8 rounded-[24px] h-full flex flex-col group hover:bg-emerald-50 transition-colors duration-300">
                <div className="flex-1 mb-12">
                  <h4 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-emerald-600 transition-colors">Smart Analytics</h4>
                  <p className="text-slate-600">Visualise attendance trends, revenue growth, and staff capacity through powerful management dashboards.</p>
                </div>
                <ArrowRight className="w-6 h-6 text-slate-300 group-hover:text-emerald-500 transition-colors" />
              </div>
            </FadeIn>
          </div>

        </div>
      </div>
    </section>
  );
};
