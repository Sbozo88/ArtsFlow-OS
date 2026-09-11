import React from 'react';
import { LandingNavbar } from './components/LandingNavbar';
import { HeroSection } from './components/HeroSection';
import { TrustStrip } from './components/TrustStrip';
import { CoreFeaturesSection } from './components/CoreFeaturesSection';
import { SecondaryFeatureGrid } from './components/SecondaryFeatureGrid';
import { MetricsSection } from './components/MetricsSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { DarkPremiumSection } from './components/DarkPremiumSection';
import { WorkflowSection } from './components/WorkflowSection';
import { DifferenceSection } from './components/DifferenceSection';
import { ParentPortalSection } from './components/ParentPortalSection';
import { PricingSection } from './components/PricingSection';
import { FinalCtaSection } from './components/FinalCtaSection';
import { LandingFooter } from './components/LandingFooter';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-landing-bg text-landing-text-primary font-sans selection:bg-landing-accent-blue selection:text-white">
      <LandingNavbar />
      
      <main className="flex-1">
        <HeroSection />
        <TrustStrip />
        <CoreFeaturesSection />
        <DifferenceSection />
        <HowItWorksSection />
        <DarkPremiumSection />
        <SecondaryFeatureGrid />
        <WorkflowSection />
        <ParentPortalSection />
        <MetricsSection />
        <PricingSection />
        <FinalCtaSection />
      </main>

      <LandingFooter />
    </div>
  );
};
