import React, { useState } from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Menu,
  Settings,
  X,
  School,
  LogOut,
  Sparkles,
  Layers,
  CreditCard,
  MessageSquare,
  BarChart3,
  Search,
  Bell
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';

export const PlatformLayout: React.FC = () => {
  const { authUser, organisationId, memberships, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/platform', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/platform/organisations', label: 'Organisations', icon: Building2 },
    { to: '/platform/plans', label: 'Plans', icon: Layers },
    { to: '/platform/subscriptions', label: 'Subscriptions', icon: CreditCard },
    { to: '/platform/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/platform/feedback', label: 'Support', icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-platform-bg)] text-[var(--color-platform-dark)] flex flex-col font-sans relative overflow-hidden">
      
      {/* Ambient background glow (radial gradient) */}
      <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-[var(--color-platform-accent)]/10 rounded-full blur-3xl pointer-events-none opacity-50"></div>
      <div className="absolute bottom-[-20%] left-[-10%] w-[800px] h-[800px] bg-slate-300/20 rounded-full blur-3xl pointer-events-none opacity-40"></div>

      {/* Outer Shell for Desktop */}
      <div className="flex-1 flex flex-col w-full h-screen p-0 md:p-6 lg:p-8 z-10 transition-all">
        
        {/* The Application Canvas */}
        <div className="flex-1 flex flex-col bg-[var(--color-platform-canvas)] md:rounded-[32px] md:shadow-sm border-0 md:border md:border-slate-200/60 overflow-hidden relative backdrop-blur-md">
          
          {/* Platform Top Header */}
          <header className="h-20 px-6 lg:px-10 flex items-center justify-between shrink-0 border-b border-slate-200/50 bg-white/40 backdrop-blur-md z-30">
            {/* Left: Brand */}
            <div className="flex items-center gap-3 w-1/4">
              <Link to="/platform" className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-sm shadow-slate-900/10">
                  <Sparkles className="w-4.5 h-4.5 text-[var(--color-platform-accent)]" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-lg leading-none tracking-tight text-slate-900">ArtsFlow OS</span>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mt-0.5">Platform</span>
                </div>
              </Link>
            </div>

            {/* Center: Pill Navigation (Desktop) */}
            <div className="hidden lg:flex items-center justify-center flex-1">
              <nav className="flex items-center gap-1 p-1 bg-white/60 rounded-full border border-slate-200/60 shadow-sm backdrop-blur-lg">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200',
                        isActive
                          ? 'bg-slate-900 text-white shadow-md'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/50'
                      )
                    }
                  >
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Right: Controls & Profile */}
            <div className="flex items-center justify-end gap-3 w-1/4">
              <div className="hidden sm:flex items-center gap-1 mr-2">
                <button type="button" className="p-2 text-slate-400 hover:text-slate-700 bg-white/50 hover:bg-white rounded-full transition-colors" aria-label="Search">
                  <Search className="w-4.5 h-4.5" />
                </button>
                <button type="button" className="p-2 text-slate-400 hover:text-slate-700 bg-white/50 hover:bg-white rounded-full transition-colors relative" aria-label="Notifications">
                  <Bell className="w-4.5 h-4.5" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
                </button>
                <Link to="/platform/settings" className="p-2 text-slate-400 hover:text-slate-700 bg-white/50 hover:bg-white rounded-full transition-colors" aria-label="Settings">
                  <Settings className="w-4.5 h-4.5" />
                </Link>
              </div>

              {/* Founder Profile Pill */}
              <div className="flex items-center gap-2 pl-3 ml-2 border-l border-slate-200/80">
                <div className="hidden sm:block text-right">
                  <div className="text-sm font-bold text-slate-900 leading-tight">{authUser?.displayName || authUser?.email?.split('@')[0]}</div>
                  <div className="text-[10px] text-slate-500 font-medium">Super Admin</div>
                </div>
                <div className="relative group">
                  <button type="button" className="w-10 h-10 rounded-full bg-[var(--color-platform-accent)] text-slate-900 flex items-center justify-center font-bold shadow-sm cursor-pointer border-2 border-white hover:scale-105 transition-transform">
                    {authUser?.displayName?.charAt(0).toUpperCase() || authUser?.email?.charAt(0).toUpperCase() || 'A'}
                  </button>
                  {/* Simple Dropdown on hover for this demo structure */}
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 overflow-hidden transform origin-top-right">
                    <div className="p-2 space-y-1">
                      {(organisationId || (memberships && memberships.length > 0)) && (
                        <Link to={organisationId ? "/dashboard" : "/select-organisation"} className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-xl transition-colors">
                          <School className="w-4 h-4 text-indigo-500" />
                          <span>Tenant Workspace</span>
                        </Link>
                      )}
                      <button onClick={handleSignOut} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 rounded-xl transition-colors">
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Menu Toggle */}
              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 text-slate-600 hover:bg-slate-200 rounded-full bg-white/60 shadow-sm"
                aria-label="Toggle navigation"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto overflow-x-hidden relative">
            <Outlet />
          </main>
          
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative w-4/5 max-w-sm bg-white h-full flex flex-col shadow-2xl animate-in slide-in-from-left">
            <div className="p-6 border-b border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-[var(--color-platform-accent)]">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-lg text-slate-900">ArtsFlow OS</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Platform</div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-4 py-3 rounded-2xl text-base font-semibold transition-colors',
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      )
                    }
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              
              <div className="pt-6 mt-6 border-t border-slate-100 space-y-2">
                <Link to="/platform/settings" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-base font-medium text-slate-600 hover:bg-slate-50">
                  <Settings className="w-5 h-5" />
                  <span>Settings</span>
                </Link>
                <button onClick={handleSignOut} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-base font-medium text-rose-600 hover:bg-rose-50">
                  <LogOut className="w-5 h-5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

