import React from 'react';
import { FadeIn } from './FadeIn';
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { STANDARD_TEST_PRICES } from '../../../config/planPricesRegistry';

export const PricingSection: React.FC = () => {
  const starterPrice = STANDARD_TEST_PRICES.find(p => p.planCode === 'starter');
  const proPrice = STANDARD_TEST_PRICES.find(p => p.planCode === 'professional');

  const formatPrice = (cents: number | undefined) => {
    if (!cents) return '—';
    return `R${(cents / 100).toLocaleString()}`;
  };

  return (
    <section id="pricing" className="py-24 bg-landing-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <FadeIn>
            <h2 className="text-sm font-bold text-landing-accent-blue uppercase tracking-widest mb-3">Pricing</h2>
            <h3 className="text-4xl font-display font-bold text-landing-text-primary tracking-tight">
              Simple, transparent pricing.
            </h3>
          </FadeIn>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Starter Plan */}
          <FadeIn delay={100} className="h-full">
            <div className="bg-landing-surface rounded-[32px] p-8 border border-landing-border shadow-sm flex flex-col h-full">
              <div className="mb-8">
                <h4 className="text-2xl font-bold text-landing-text-primary mb-2">Starter</h4>
                <p className="text-landing-text-secondary">Manage your arts programme.</p>
              </div>
              <div className="mb-8">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-landing-text-primary">{formatPrice(starterPrice?.monthlyAmount)}</span>
                  <span className="text-landing-text-secondary font-medium">/month</span>
                </div>
                <div className="text-sm text-landing-text-secondary mt-1">{formatPrice(starterPrice?.annualAmount)}/year</div>
              </div>
              
              <ul className="space-y-4 mb-8 flex-1">
                {[
                  "100 active learners",
                  "10 staff",
                  "Music",
                  "Dance",
                  "Attendance",
                  "Guardian Portal",
                  "Core Finance"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-slate-300" />
                    <span className="text-slate-700">{feature}</span>
                  </li>
                ))}
              </ul>
              
              <Link to="/start-trial" className="w-full py-4 rounded-xl font-bold text-landing-text-primary bg-slate-100 hover:bg-slate-200 transition-colors text-center">
                Start Free Trial
              </Link>
            </div>
          </FadeIn>

          {/* Professional Plan */}
          <FadeIn delay={200} className="h-full">
            <div className="bg-landing-surface rounded-[32px] p-8 border-2 border-blue-500 shadow-xl shadow-blue-900/5 flex flex-col h-full relative">
              <div className="absolute top-0 right-8 -translate-y-1/2">
                <div className="bg-landing-accent-blue text-white text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wide">
                  Most Popular
                </div>
              </div>

              <div className="mb-8">
                <h4 className="text-2xl font-bold text-landing-text-primary mb-2">Professional</h4>
                <p className="text-landing-text-secondary">Run your complete arts operation.</p>
              </div>
              <div className="mb-8">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-landing-text-primary">{formatPrice(proPrice?.monthlyAmount)}</span>
                  <span className="text-landing-text-secondary font-medium">/month</span>
                </div>
                <div className="text-sm text-landing-text-secondary mt-1">{formatPrice(proPrice?.annualAmount)}/year</div>
              </div>
              
              <ul className="space-y-4 mb-8 flex-1">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-landing-accent-blue" />
                  <span className="text-landing-text-primary font-medium">Everything in Starter, plus:</span>
                </li>
                {[
                  "500 learners",
                  "50 staff",
                  "Events",
                  "Consent",
                  "Transport",
                  "Automation",
                  "Advanced Analytics"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-landing-accent-blue" />
                    <span className="text-slate-700">{feature}</span>
                  </li>
                ))}
              </ul>
              
              <Link to="/start-trial" className="w-full py-4 rounded-xl font-bold text-white bg-landing-accent-blue hover:bg-blue-700 transition-colors text-center shadow-lg shadow-blue-600/20">
                Start Free Trial
              </Link>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
};
