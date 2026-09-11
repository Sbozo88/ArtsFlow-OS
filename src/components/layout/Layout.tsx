import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { LifecycleBanner } from './LifecycleBanner';
import { DemoTenantBanner } from './DemoTenantBanner';

import { useActiveOrganisation } from '../../contexts/ActiveOrganisationContext';
import { LoadingState } from '../ui/LoadingState';

export function Layout() {
  const { isSwitchingOrganisation, activeOrganisation } = useActiveOrganisation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--color-platform-bg)] text-slate-900 flex font-sans relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-[var(--color-platform-accent)]/10 rounded-full blur-3xl pointer-events-none opacity-50"></div>
      <div className="absolute bottom-[-20%] left-[-10%] w-[800px] h-[800px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none opacity-40"></div>

      {isSwitchingOrganisation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/90 backdrop-blur-sm" role="status" aria-live="polite">
          <div className="rounded-2xl border border-slate-200/60 bg-white/80 backdrop-blur-md px-6 py-4 text-sm font-semibold text-slate-700 shadow-xl">
            Switching organisation{activeOrganisation?.name ? ` from ${activeOrganisation.name}` : ''}…
          </div>
        </div>
      )}

      {/* Skip-to-content link for accessibility */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      {/* Outer Shell */}
      <div className="flex-1 flex w-full h-screen p-0 md:p-4 lg:p-6 z-10 transition-all gap-4 lg:gap-6 relative">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onMobileClose={() => setMobileMenuOpen(false)}
        />

        {/* Main Application Canvas */}
        <div className="flex-1 flex flex-col bg-slate-50/50 md:rounded-[24px] shadow-sm border-0 md:border md:border-slate-200/60 overflow-hidden relative backdrop-blur-md">
          <div className="flex-1 overflow-y-auto relative no-scrollbar">
            <Header onMenuToggle={() => setMobileMenuOpen(true)} />
            <LifecycleBanner />
            <DemoTenantBanner />
            <main id="main-content" className="p-4 sm:p-6 lg:p-8 min-h-screen">
              {isSwitchingOrganisation ? (
                <div className="flex h-96 items-center justify-center" role="status" aria-live="polite">
                  <LoadingState message="Switching organisation…" size="lg" />
                </div>
              ) : (
                <Outlet />
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
