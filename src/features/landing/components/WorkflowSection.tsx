import React from 'react';
import { FadeIn } from './FadeIn';
import { ArrowRight } from 'lucide-react';

export const WorkflowSection: React.FC = () => {
  const steps = [
    "Register",
    "Enrol",
    "Teach",
    "Attend",
    "Assess",
    "Perform",
    "Report"
  ];

  return (
    <section className="py-24 bg-landing-surface overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-2 w-full">
            {steps.map((step, index) => (
              <React.Fragment key={step}>
                <div className="flex-1 min-w-[120px] bg-landing-bg border border-landing-border rounded-2xl py-4 px-6 text-center font-bold text-slate-700 shadow-sm whitespace-nowrap">
                  {step}
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden md:flex text-slate-300">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                )}
                {index < steps.length - 1 && (
                  <div className="md:hidden text-slate-300 rotate-90">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
};
