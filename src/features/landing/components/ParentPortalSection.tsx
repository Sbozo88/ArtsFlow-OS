import React from 'react';
import { FadeIn } from './FadeIn';

export const ParentPortalSection: React.FC = () => {
  return (
    <section className="py-24 bg-landing-surface overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          
          <div className="lg:w-1/2">
            <FadeIn>
              <h3 className="text-4xl md:text-5xl font-display font-bold text-landing-text-primary tracking-tight mb-6">
                Keep families connected.
              </h3>
              <p className="text-lg text-landing-text-secondary mb-8 max-w-lg">
                The Guardian Portal gives parents real-time access to everything they need. Say goodbye to lost paper letters and confusing payment links.
              </p>
              
              <ul className="space-y-4">
                {[
                  "Live schedule & attendance",
                  "Progress & assessment reports",
                  "Automated finance & payments",
                  "Secure document sharing",
                  "Digital event consent"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-landing-accent-blue"></div>
                    <span className="font-medium text-slate-700">{item}</span>
                  </li>
                ))}
              </ul>
            </FadeIn>
          </div>

          <div className="lg:w-1/2 w-full flex justify-center lg:justify-end">
            <FadeIn delay={200} className="relative">
              {/* Phone Mockup */}
              <div className="w-[300px] h-[600px] bg-landing-dark-island rounded-[40px] p-3 shadow-2xl shadow-slate-900/20 border-4 border-slate-800 relative z-10 overflow-hidden">
                {/* Screen */}
                <div className="w-full h-full bg-landing-bg rounded-[28px] overflow-hidden flex flex-col">
                  {/* Status Bar Fake */}
                  <div className="h-6 w-full bg-landing-surface"></div>
                  
                  {/* Portal Header */}
                  <div className="bg-landing-surface px-4 py-3 shadow-sm z-10 relative">
                    <div className="text-sm font-bold text-landing-text-primary">Guardian Portal</div>
                    <div className="text-xs text-landing-text-secondary">Welcome, Sarah</div>
                  </div>

                  {/* Portal Content Scroll */}
                  <div className="flex-1 p-4 flex flex-col gap-4 overflow-hidden">
                    {/* Fake learner card */}
                    <div className="bg-landing-surface rounded-xl shadow-sm border border-landing-border p-3">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-landing-text-secondary">LA</div>
                        <div>
                          <div className="text-sm font-bold text-landing-text-primary">Liam Adams</div>
                          <div className="text-xs text-landing-text-secondary">Junior Strings</div>
                        </div>
                      </div>
                      <div className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-1 rounded w-fit">
                        Present Today
                      </div>
                    </div>

                    {/* Fake Invoice */}
                    <div className="bg-landing-surface rounded-xl shadow-sm border border-landing-border p-3">
                       <div className="text-xs font-bold text-landing-text-primary mb-1">Outstanding Balance</div>
                       <div className="text-xl font-black text-rose-600 mb-2">R 1,250</div>
                       <div className="h-8 bg-landing-dark-island rounded-lg w-full flex items-center justify-center text-xs font-bold text-white">
                         Pay Now
                       </div>
                    </div>

                    {/* Fake Consent */}
                    <div className="bg-blue-50 rounded-xl shadow-sm border border-blue-100 p-3">
                       <div className="text-xs font-bold text-blue-900 mb-1">Action Required</div>
                       <div className="text-xs text-blue-700 mb-2">Spring Concert Consent</div>
                       <div className="h-8 bg-landing-surface border border-blue-200 rounded-lg w-full flex items-center justify-center text-xs font-bold text-blue-700">
                         Review
                       </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Decorative blobs behind phone */}
              <div className="absolute top-1/4 -right-12 w-32 h-32 bg-landing-accent-teal/20 rounded-full blur-2xl -z-10"></div>
              <div className="absolute bottom-1/4 -left-12 w-40 h-40 bg-blue-400/20 rounded-full blur-2xl -z-10"></div>
            </FadeIn>
          </div>

        </div>
      </div>
    </section>
  );
};
