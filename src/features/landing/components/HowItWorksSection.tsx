import React from 'react';
import { FadeIn } from './FadeIn';

export const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      number: "01",
      title: "Set up your organisation",
      description: "Create your academy profile, add branding, and define your core settings."
    },
    {
      number: "02",
      title: "Add programmes, staff and learners",
      description: "Import your existing data or build your curriculum structure from scratch."
    },
    {
      number: "03",
      title: "Run sessions, attendance and operations",
      description: "Teachers log in, mark registers, and track daily progress effortlessly."
    },
    {
      number: "04",
      title: "Track progress, performances and growth",
      description: "Use powerful analytics to monitor attendance trends and revenue."
    }
  ];

  return (
    <section id="how-it-works" className="py-24 bg-landing-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <FadeIn>
            <h2 className="text-sm font-bold text-landing-accent-blue uppercase tracking-widest mb-3">How It Works</h2>
            <h3 className="text-4xl font-display font-bold text-landing-text-primary tracking-tight">
              Four steps to a better-run academy.
            </h3>
          </FadeIn>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <FadeIn key={step.number} delay={index * 150} className="relative">
              {/* Connecting line for desktop */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-[60%] w-[80%] h-[1px] bg-slate-200 -z-10"></div>
              )}
              
              <div className="bg-landing-surface p-8 rounded-[24px] border border-landing-border shadow-sm h-full flex flex-col items-start relative z-10">
                <div className="w-16 h-16 rounded-full bg-landing-bg border border-landing-border flex items-center justify-center text-xl font-black text-slate-300 mb-6 font-display">
                  {step.number}
                </div>
                <h4 className="text-lg font-bold text-landing-text-primary mb-3">{step.title}</h4>
                <p className="text-landing-text-secondary text-sm leading-relaxed">{step.description}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
};
