import React from 'react';
import { FadeIn } from './FadeIn';

export const TrustStrip: React.FC = () => {
  const categories = [
    "Schools",
    "Music Academies",
    "Dance Schools",
    "Community Arts",
    "Arts NGOs",
    "After-School Programmes"
  ];

  return (
    <section className="py-12 border-b border-landing-border bg-landing-surface overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <FadeIn>
          <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-8">
            Built for arts education organisations
          </p>
          <div className="flex flex-wrap justify-center items-center gap-x-12 gap-y-6 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
            {categories.map((category) => (
              <div 
                key={category}
                className="text-lg md:text-xl font-display font-bold text-landing-text-primary"
              >
                {category}
              </div>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
};
