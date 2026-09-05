import React, { useState } from 'react';
import { Settings, ShieldCheck, CheckCircle2 } from 'lucide-react';

export const PlatformSettingsPage: React.FC = () => {
  const [platformName, setPlatformName] = useState('ArtsFlow OS');
  const [supportEmail, setSupportEmail] = useState('support@artsflow.com');
  const [environmentLabel] = useState(import.meta.env.MODE || 'production');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-light text-slate-900 tracking-tight flex items-center gap-3">
          <Settings className="w-8 h-8 text-yellow-500" />
          Platform Settings
        </h1>
        <p className="text-slate-500 mt-2 font-light text-lg">
          High-level SaaS environment parameters and platform branding metadata.
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-700 text-sm flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span className="font-medium">Platform metadata updated successfully.</span>
        </div>
      )}

      {/* Scope Disclaimer */}
      <div className="p-6 bg-white border border-slate-100 rounded-[2rem] text-sm text-slate-600 flex items-start gap-4 shadow-sm">
        <ShieldCheck className="w-6 h-6 text-slate-400 shrink-0" />
        <div className="leading-relaxed">
          <span className="font-semibold text-slate-900 block mb-1 text-base">SaaS 1B Scope Boundary:</span>
          Platform settings govern the overarching SaaS platform. Individual school branding, terms, calendars, and fees remain securely configured inside each school&apos;s workspace. Commercial subscription plans and billing gateways will be introduced in SaaS 2A.
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Platform Name
            </label>
            <input
              type="text"
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Global Support Email
            </label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Deployment Environment
            </label>
            <input
              type="text"
              readOnly
              value={environmentLabel}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-500 font-mono cursor-not-allowed"
            />
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-full shadow-sm transition-colors"
            >
              Save Platform Metadata
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
