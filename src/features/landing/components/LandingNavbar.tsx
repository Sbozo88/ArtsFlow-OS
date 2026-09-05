import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Menu, X } from 'lucide-react';

export const LandingNavbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'py-4' : 'py-6'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div 
          className={`mx-auto transition-all duration-300 flex items-center justify-between ${
            scrolled 
              ? 'bg-white/80 backdrop-blur-md border border-slate-200 shadow-sm rounded-full px-6 py-3 max-w-5xl' 
              : 'bg-transparent px-2 max-w-full'
          }`}
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl text-slate-900 tracking-tight">ArtsFlow OS</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            <a href="#product" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors">Product</a>
            <a href="#features" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors">Features</a>
            <a href="#pricing" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors">Pricing</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors">How It Works</a>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
              Login
            </Link>
            <Link 
              to="/start-trial" 
              className="px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow transition-all"
            >
              Start Free Trial
            </Link>
          </div>
          
          <button 
            className="md:hidden p-2 text-slate-600"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-full left-4 right-4 mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl p-4 flex flex-col gap-4">
            <a href="#product" onClick={() => setMobileMenuOpen(false)} className="text-base font-medium text-slate-900 p-2">Product</a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="text-base font-medium text-slate-900 p-2">Features</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="text-base font-medium text-slate-900 p-2">Pricing</a>
            <hr className="border-slate-100" />
            <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="text-base font-medium text-slate-900 p-2">Login</Link>
            <Link 
              to="/start-trial" 
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 text-center px-5 py-3 rounded-xl text-base font-semibold text-white bg-blue-600"
            >
              Start Free Trial
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};
