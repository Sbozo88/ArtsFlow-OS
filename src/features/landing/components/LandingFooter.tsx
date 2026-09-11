import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export const LandingFooter: React.FC = () => {
  return (
    <footer className="bg-landing-surface border-t border-landing-border py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 md:gap-8">
          
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-lg bg-landing-accent-blue flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl text-landing-text-primary tracking-tight">ArtsFlow OS</span>
            </div>
            <p className="text-landing-text-secondary max-w-sm mb-6">
              The connected operating system for modern arts academies and performing arts schools.
            </p>
            <div className="text-sm text-landing-text-secondary">
              © {new Date().getFullYear()} ArtsFlow OS. All rights reserved.
            </div>
          </div>

          <div>
            <h3 className="font-bold text-landing-text-primary mb-4">Platform</h3>
            <ul className="space-y-3">
              <li><a href="#product" className="text-landing-text-secondary hover:text-landing-accent-blue transition-colors">Product</a></li>
              <li><a href="#features" className="text-landing-text-secondary hover:text-landing-accent-blue transition-colors">Features</a></li>
              <li><a href="#pricing" className="text-landing-text-secondary hover:text-landing-accent-blue transition-colors">Pricing</a></li>
              <li><a href="#how-it-works" className="text-landing-text-secondary hover:text-landing-accent-blue transition-colors">How It Works</a></li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-landing-text-primary mb-4">Company</h3>
            <ul className="space-y-3">
              <li><Link to="/login" className="text-landing-text-secondary hover:text-landing-accent-blue transition-colors">Login</Link></li>
              <li><Link to="/start-trial" className="text-landing-text-secondary hover:text-landing-accent-blue transition-colors">Start Trial</Link></li>
              <li><Link to="/privacy" className="text-landing-text-secondary hover:text-landing-accent-blue transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="text-landing-text-secondary hover:text-landing-accent-blue transition-colors">Terms of Service</Link></li>
            </ul>
          </div>

        </div>
      </div>
    </footer>
  );
};
