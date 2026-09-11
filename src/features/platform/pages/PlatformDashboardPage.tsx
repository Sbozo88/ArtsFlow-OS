import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  CreditCard,
  Crown,
  Activity,
  ChevronRight,
  TrendingUp,
  MapPin,
  Clock,
  Mail,
  ShieldAlert
} from 'lucide-react';
import { platformMetricsService, type PlatformKPIs } from '../../../services/platformMetricsService';
import { platformOrganisationService } from '../../../services/platformOrganisationService';
import { subscriptionPlanService } from '../../../services/subscriptionPlanService';
import { FounderAccessDiagnosticCard } from '../components/FounderAccessDiagnosticCard';
import type { SubscriptionPlan, Organisation } from '../../../types';
import { useAuth } from '../../../contexts/AuthContext';
import { LineChart } from '../../../components/ui/charts/LineChart';
import { DonutChart } from '../../../components/ui/charts/DonutChart';

export const PlatformDashboardPage: React.FC = () => {
  const { authUser } = useAuth();
  const [kpis, setKpis] = useState<PlatformKPIs | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [recentOrgs, setRecentOrgs] = useState<Organisation[]>([]);
  const [planCounts, setPlanCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const [data, allPlans, orgs] = await Promise.all([
        platformMetricsService.getPlatformKPIs(),
        subscriptionPlanService.listPlans(),
        platformOrganisationService.listOrganisations()
      ]);
      setKpis(data);
      setPlans(allPlans);
      
      // Sort to get 5 most recent
      const sortedOrgs = [...orgs].sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
      setRecentOrgs(sortedOrgs.slice(0, 5));

      const counts: Record<string, number> = {};
      for (const org of orgs) {
        const pId = org.assignedPlanId || 'plan_legacy_full';
        counts[pId] = (counts[pId] || 0) + 1;
      }
      setPlanCounts(counts);
    } catch (err) {
      setError((err as Error).message || 'Failed to load platform metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    fetchMetrics().then(() => {
      if (!isMounted) return;
    });
    return () => { isMounted = false; };
  }, []);

  const founderName = authUser?.displayName?.split(' ')[0] || 'Founder';

  // Mock data for charts (in a real app, this would come from an analytics service)
  const growthData = [
    { label: 'Apr', value: 8 },
    { label: 'May', value: 12 },
    { label: 'Jun', value: 15 },
    { label: 'Jul', value: 21 },
    { label: 'Aug', value: 29 },
    { label: 'Sep', value: kpis?.totalOrganisations || 35 },
  ];
  
  const pastGrowthData = [
    { label: 'Apr', value: 4 },
    { label: 'May', value: 6 },
    { label: 'Jun', value: 9 },
    { label: 'Jul', value: 12 },
    { label: 'Aug', value: 16 },
    { label: 'Sep', value: 20 },
  ];

  // Derive donut data from plans
  const donutData = plans.map((p, idx) => {
    const count = planCounts[p.id] || planCounts[p.code] || 0;
    const colors = ['#FBBF24', '#292929', '#94A3B8', '#E2E8F0', '#38BDF8'];
    return {
      label: p.name,
      value: count,
      color: colors[idx % colors.length]
    };
  }).filter(d => d.value > 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 animate-in fade-in duration-500">
      
      {/* 1. Dashboard Hero & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-2">
        <div>
          <h1 className="text-3xl font-medium text-slate-900 tracking-tight flex items-center gap-3">
            Good evening, <span className="font-bold">{founderName}</span> <span className="text-2xl animate-bounce origin-bottom-right">👋</span>
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Here's what's happening across your ArtsFlow platform.
          </p>
          
          {/* Pill Filters */}
          <div className="flex flex-wrap gap-2 mt-6">
            <button className="px-4 py-1.5 bg-[var(--color-platform-dark)] text-white text-xs font-semibold rounded-full flex items-center gap-2 shadow-sm transition-transform hover:scale-105">
              <Activity className="w-3.5 h-3.5" /> All
            </button>
            <button className="px-4 py-1.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold rounded-full flex items-center gap-2 shadow-sm transition-transform hover:scale-105">
              <Building2 className="w-3.5 h-3.5" /> Schools
            </button>
            <button className="px-4 py-1.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold rounded-full flex items-center gap-2 shadow-sm transition-transform hover:scale-105">
              <Sparkles className="w-3.5 h-3.5" /> Arts Programmes
            </button>
            <button className="px-4 py-1.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold rounded-full flex items-center gap-2 shadow-sm transition-transform hover:scale-105">
              <Crown className="w-3.5 h-3.5 text-[var(--color-platform-accent)]" /> Founding Partners
            </button>
          </div>
        </div>
        
        {error && (
          <div className="px-4 py-2 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-xs font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> {error}
          </div>
        )}
      </div>

      <FounderAccessDiagnosticCard />

      {/* 2. Top KPI Area */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Organisations', icon: Building2, value: kpis?.totalOrganisations, sub: `+${kpis?.newOrganisationsThisMonth || 0} this month`, subColor: 'text-emerald-500' },
          { label: 'Active Subscriptions', icon: CreditCard, value: kpis?.activeOrganisations, sub: '+5 this month', subColor: 'text-emerald-500' },
          { label: 'Trial Customers', icon: Clock, value: kpis?.trialOrganisations, sub: '2 expiring soon', subColor: 'text-emerald-500' },
          { label: 'Founding Partners', icon: Crown, value: 6, sub: '4 slots remaining', subColor: 'text-amber-500', iconColor: 'text-[var(--color-platform-accent)]' }
        ].map((kpi, i) => (
          <div key={i} className="bg-white rounded-[24px] border border-slate-100 p-6 shadow-sm hover:-translate-y-1 transition-transform duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center ${kpi.iconColor || 'text-slate-500'}`}>
                <kpi.icon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-4xl font-bold text-slate-900 tracking-tight">{loading ? '—' : kpi.value}</div>
            <div className="text-sm font-medium text-slate-500 mt-1">{kpi.label}</div>
            <div className={`text-xs font-medium mt-4 px-2.5 py-1 rounded-full bg-slate-50 inline-block ${kpi.subColor}`}>
              {loading ? '...' : kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {/* 3. Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Recent Platform Activity Timeline (Col 3) */}
        <div className="lg:col-span-3 bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm flex flex-col relative overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            <Link to="/platform/audit" className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 hover:bg-slate-100 text-slate-400 transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="flex-1 space-y-6 relative before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:border-l-2 before:border-dotted before:border-slate-200">
            {[
              { time: '14:32', title: 'New organisation provisioned', org: 'Melody Makers Academy', icon: Building2, color: 'text-emerald-500', bg: 'bg-emerald-50' },
              { time: '12:18', title: 'Professional trial activated', org: 'Ubuntu Arts Collective', icon: Clock, color: 'text-indigo-500', bg: 'bg-indigo-50' },
              { time: '10:45', title: 'Subscription renewed', org: 'Pinnacle College Kyalami', icon: CreditCard, color: 'text-slate-500', bg: 'bg-slate-100' },
              { time: '09:20', title: 'Support ticket updated', org: 'RPS - Attendance issue', icon: AlertTriangle, color: 'text-slate-500', bg: 'bg-slate-100' },
              { time: '08:15', title: 'Founding Partner converted', org: 'Lindelani Arts Institute', icon: Crown, color: 'text-amber-500', bg: 'bg-amber-50' },
            ].map((event, i) => (
              <div key={i} className="relative pl-10">
                <div className="absolute left-[-1px] top-1 w-6 h-6 rounded-full bg-white flex items-center justify-center">
                  <div className={`w-2.5 h-2.5 rounded-full ${event.bg.replace('bg-', 'bg-').replace('50', '400')}`}></div>
                </div>
                <div className="text-[10px] font-semibold text-slate-400 mb-0.5">{event.time}</div>
                <div className="text-sm font-medium text-slate-900 leading-tight">{event.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{event.org}</div>
              </div>
            ))}
          </div>
          
          <div className="pt-6 mt-4">
            <Link to="/platform/audit" className="w-full py-3 bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-semibold rounded-2xl flex items-center justify-center gap-2 transition-colors">
              View all activity <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Commercial Performance (Col 6) */}
        <div className="lg:col-span-6 bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-base font-semibold text-slate-900">Commercial Performance</h2>
            <div className="px-3 py-1.5 bg-slate-50 rounded-full text-xs font-medium text-slate-600 flex items-center gap-1 cursor-pointer hover:bg-slate-100 transition-colors">
              Last 6 months <ChevronRight className="w-3 h-3" />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-8 mb-10">
            <div>
              <div className="text-3xl font-bold text-slate-900 tracking-tight">R31,920</div>
              <div className="text-xs font-medium text-slate-500 mt-1">Monthly Recurring Revenue</div>
              <div className="text-[10px] font-bold text-emerald-500 mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +12%
              </div>
            </div>
            <div>
              <div className="text-3xl font-bold text-slate-900 tracking-tight">18</div>
              <div className="text-xs font-medium text-slate-500 mt-1">Trial Conversions</div>
              <div className="text-[10px] font-bold text-emerald-500 mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +28%
              </div>
            </div>
            <div>
              <div className="text-3xl font-bold text-slate-900 tracking-tight">R382,908</div>
              <div className="text-xs font-medium text-slate-500 mt-1">Annual Run Rate</div>
              <div className="text-[10px] font-bold text-emerald-500 mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +16%
              </div>
            </div>
          </div>
          
          <div className="flex-1 min-h-[220px]">
             <LineChart data={growthData} comparisonData={pastGrowthData} height={220} />
          </div>
        </div>

        {/* Needs Attention Panel (Col 3) - Dark contrast */}
        <div className="lg:col-span-3 bg-[var(--color-platform-dark)] rounded-[32px] p-6 sm:p-8 shadow-md flex flex-col text-white">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-base font-semibold">Needs Attention</h2>
            <div className="text-right leading-none">
              <span className="text-xl font-bold text-white">5</span> <span className="text-sm text-slate-400">/ 12</span>
              <div className="text-[10px] text-slate-400 font-medium mt-1">items</div>
            </div>
          </div>
          
          <div className="flex-1 space-y-4">
            {[
              { title: 'Trials expiring', desc: 'Within 7 days', count: 3, priority: 'High', icon: Crown, color: 'text-amber-400' },
              { title: 'Payments past due', desc: 'More than 14 days', count: 2, priority: 'High', icon: CreditCard, color: 'text-rose-400' },
              { title: 'Onboarding stalled', desc: 'No activity in 7 days', count: 4, priority: 'Medium', icon: Activity, color: 'text-slate-300' },
              { title: 'Unaccepted invitations', desc: 'Staff accounts pending', count: 2, priority: 'Medium', icon: Users, color: 'text-slate-300' },
              { title: 'Support tickets', desc: 'Requires response', count: 1, priority: 'Low', icon: Mail, color: 'text-slate-300' },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-2xl hover:bg-white/5 transition-colors cursor-pointer group">
                <div className={`w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 ${item.color}`}>
                  <item.icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white group-hover:text-[var(--color-platform-accent)] transition-colors">{item.title} ({item.count})</span>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      item.priority === 'High' ? 'bg-[var(--color-platform-accent)] text-[var(--color-platform-dark)]' :
                      item.priority === 'Medium' ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-400'
                    }`}>{item.priority}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="pt-4 mt-auto">
            <Link to="/platform/feedback" className="w-full py-3 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-2xl flex items-center justify-center gap-2 transition-colors">
              View all issues <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* 4. Second Row Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Map / Geography placeholder (using simple graphic instead of complex map for now) */}
        <div className="bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm">
           <div className="flex items-center justify-between mb-8">
            <h2 className="text-base font-semibold text-slate-900">Customer Map</h2>
            <div className="px-3 py-1.5 bg-slate-50 rounded-full text-xs font-medium text-slate-600 flex items-center gap-1 cursor-pointer">
              Active <ChevronRight className="w-3 h-3" />
            </div>
          </div>
          
          <div className="h-[140px] flex items-center justify-center bg-slate-50 rounded-2xl mb-6 border border-slate-100 overflow-hidden relative">
             <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-400 to-transparent background-size-4"></div>
             <div className="text-center z-10">
               <MapPin className="w-6 h-6 text-slate-400 mx-auto mb-2" />
               <div className="text-sm font-semibold text-slate-900">South Africa</div>
               <div className="text-xs text-slate-500">{kpis?.activeOrganisations || 0} organisations</div>
             </div>
          </div>
          
          <div className="flex items-center justify-between border-t border-slate-100 pt-6">
            <div className="text-center flex-1">
              <div className="text-xl font-bold text-slate-900">{kpis?.totalOrganisations || 0}</div>
              <div className="text-[10px] font-medium text-slate-500 uppercase">Total</div>
            </div>
            <div className="text-center flex-1 border-x border-slate-100">
              <div className="text-xl font-bold text-slate-900">{(kpis?.provisioningOrganisations || 0) + (kpis?.trialOrganisations || 0)}</div>
              <div className="text-[10px] font-medium text-slate-500 uppercase">Onboarding</div>
            </div>
            <div className="text-center flex-1">
              <div className="text-xl font-bold text-[var(--color-platform-accent)]">6</div>
              <div className="text-[10px] font-medium text-slate-500 uppercase">Founders</div>
            </div>
          </div>
        </div>

        {/* Subscription Plan Mix */}
        <div className="bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm relative">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-slate-900">Subscription Plan Mix</h2>
            <Link to="/platform/plans" className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 hover:bg-slate-100 text-slate-400 transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="w-1/2">
              <DonutChart 
                data={donutData.length > 0 ? donutData : [{ label: 'Empty', value: 1, color: '#f1f5f9' }]} 
                size={160} 
                strokeWidth={20}
                centerLabel={String(kpis?.totalOrganisations || 0)}
                centerSubLabel="Organisations"
              />
            </div>
            <div className="w-1/2 space-y-3">
              {donutData.map((d, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }}></div>
                    <span className="font-medium text-slate-600 truncate max-w-[80px]" title={d.label}>{d.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{d.value}</span>
                    <span className="text-slate-400 text-[10px] w-6 text-right">
                      {Math.round((d.value / Math.max((kpis?.totalOrganisations || 1), 1)) * 100)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Platform Health */}
        <div className="bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-slate-900">Platform Health</h2>
            <Link to="/platform/settings" className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 hover:bg-slate-100 text-slate-400 transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="flex justify-center mb-6">
            <DonutChart 
                data={[
                  { label: 'Healthy', value: 96, color: '#FBBF24' },
                  { label: 'Other', value: 4, color: '#f1f5f9' }
                ]} 
                size={140} 
                strokeWidth={14}
                centerLabel="96%"
                centerSubLabel="Healthy"
              />
          </div>
          
          <div className="space-y-2">
            {[
              { name: 'Authentication', status: 'Operational', color: 'text-emerald-500' },
              { name: 'Database (Firestore)', status: 'Operational', color: 'text-emerald-500' },
              { name: 'Background Jobs', status: 'Operational', color: 'text-emerald-500' },
              { name: 'File Storage', status: 'Operational', color: 'text-emerald-500' },
              { name: 'Email Services', status: 'Operational', color: 'text-emerald-500' },
            ].map((sys, i) => (
              <div key={i} className="flex items-center justify-between text-xs py-1">
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${sys.color.replace('text-', 'bg-')}`}></div>
                  <span className="text-slate-600 font-medium">{sys.name}</span>
                </div>
                <span className={`font-semibold ${sys.color}`}>{sys.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Bottom Row: Table & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recently Joined Organisations */}
        <div className="lg:col-span-2 bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-slate-900">Recently Joined Organisations</h2>
            <Link to="/platform/organisations" className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-semibold rounded-full flex items-center gap-2 transition-colors">
              View all <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="pb-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Organisation</th>
                  <th className="pb-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Type</th>
                  <th className="pb-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Plan</th>
                  <th className="pb-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="pb-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Joined</th>
                  <th className="pb-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recentOrgs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-slate-400">No organisations found.</td>
                  </tr>
                ) : (
                  recentOrgs.map((org) => {
                    const isTrial = org.tenantStatus === 'trial';
                    return (
                      <tr key={org.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                              {(org.name || '??').substring(0, 2).toUpperCase()}
                            </div>
                            <span className="text-sm font-semibold text-slate-900">{org.name}</span>
                          </div>
                        </td>
                        <td className="py-4 px-2 text-sm text-slate-500">{org.organisationType}</td>
                        <td className="py-4 px-2 text-sm text-slate-700 font-medium">{org.assignedPlanId || 'Professional'}</td>
                        <td className="py-4 px-2">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isTrial ? 'bg-amber-50 text-amber-600' :
                            org.tenantStatus === 'active' ? 'bg-emerald-50 text-emerald-600' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {org.tenantStatus || 'Active'}
                          </span>
                        </td>
                        <td className="py-4 px-2 text-sm text-slate-500">
                          {org.createdAt ? new Date(org.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown'}
                        </td>
                        <td className="py-4 pl-2 text-right">
                          <Link to={`/platform/organisations/${org.id}`} className="inline-flex w-8 h-8 items-center justify-center rounded-full hover:bg-slate-200 text-slate-400 transition-colors opacity-0 group-hover:opacity-100">
                            <ArrowUpRight className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions Grid */}
        <div className="bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
            <div className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 text-slate-400">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3 flex-1">
            {[
              { label: 'Provision Org', icon: Building2, to: '/platform/organisations?new=true' },
              { label: 'Invite Admin', icon: Users, to: '/platform/users' },
              { label: 'Manage Plans', icon: CreditCard, to: '/platform/plans' },
              { label: 'View Subs', icon: ShieldAlert, to: '/platform/subscriptions' },
              { label: 'Analytics', icon: TrendingUp, to: '/platform/analytics' },
              { label: 'Support', icon: Mail, to: '/platform/feedback' },
            ].map((action, i) => (
              <Link key={i} to={action.to} className="bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 group transition-all hover:border-slate-200 hover:-translate-y-0.5">
                <action.icon className="w-5 h-5 text-slate-500 group-hover:text-[var(--color-platform-dark)] transition-colors" />
                <span className="text-[11px] font-semibold text-slate-600 group-hover:text-slate-900 text-center leading-tight">{action.label}</span>
              </Link>
            ))}
          </div>
          
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-start gap-3 bg-[var(--color-platform-accent)]/10 p-4 rounded-2xl border border-[var(--color-platform-accent)]/20">
              <div className="p-1.5 bg-[var(--color-platform-accent)]/20 rounded-full shrink-0 text-amber-700">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 mb-0.5">Grow the impact of arts education.</div>
                <div className="text-[10px] text-slate-600 leading-snug">Support more schools, programmes and communities with ArtsFlow OS.</div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

