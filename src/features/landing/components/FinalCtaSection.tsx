import React from 'react';
import { FadeIn } from './FadeIn';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const FinalCtaSection: React.FC = () => {
  return (
    <section className="py-24 bg-landing-surface px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <FadeIn>
          <div className="bg-landing-accent-blue rounded-[32px] p-12 md:p-20 text-center relative overflow-hidden shadow-xl shadow-blue-900/10">
            {/* Background texture and glow */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff1a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff1a_1px,transparent_1px)] bg-[size:24px_24px] opacity-30"></div>
            <div className="absolute -top-1/2 -right-1/4 w-[600px] h-[600px] bg-landing-accent-teal/40 blur-[100px] rounded-full pointer-events-none"></div>

            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-black text-white tracking-tight mb-6">
                Build a better-run<br />arts programme.
              </h2>
              <p className="text-xl text-blue-100 max-w-2xl mx-auto mb-10">
                Start your 14-day ArtsFlow Professional trial today.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link 
                  to="/start-trial" 
                  className="w-full sm:w-auto px-8 py-4 rounded-full text-base font-bold text-landing-accent-blue bg-landing-surface hover:bg-landing-bg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 group"
                >
                  Start Free Trial
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link 
                  to="/pricing" 
                  className="w-full sm:w-auto px-8 py-4 rounded-full text-base font-bold text-white bg-blue-700/50 hover:bg-blue-700 border border-blue-500 hover:border-blue-400 transition-all text-center"
                >
                  View Pricing
                </Link>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
};
