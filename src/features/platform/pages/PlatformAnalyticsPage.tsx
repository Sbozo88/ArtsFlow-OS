import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  DollarSign,
  Users,
  Layers,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowUpRight,
  HardDrive,
  Mail,
  Zap,
  ShieldAlert,
  CreditCard,
  Clock
} from 'lucide-react';
import { commercialAnalyticsService } from '../../../services/platform/commercialAnalyticsService';
import type { CommercialAnalyticsSummary } from '../../../types';

export const PlatformAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<CommercialAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await commercialAnalyticsService.getCommercialAnalytics();
      setData(res);
    } catch (err) {
      setError((err as Error).message || 'Failed to load commercial analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(cents / 100);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-light text-slate-900 tracking-tight flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-yellow-500" />
            Commercial Analytics
          </h1>
          <p className="text-slate-500 mt-2 font-light text-lg">
            Real-time MRR, subscription tier distribution, customer retention, and platform usage.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 transition-colors border border-slate-200 shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 bg-white rounded-[2rem] border border-slate-100 shadow-sm" />
          ))}
        </div>
      )}

      {data && (
        <>
          {/* Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-8 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-yellow-50 text-yellow-600 flex items-center justify-center mb-6">
                <DollarSign className="w-6 h-6" />
              </div>
              <div className="text-5xl font-light text-slate-900 tracking-tight mb-2">
                {formatCurrency(data.mrr)}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500 font-medium">Monthly Recurring</span>
                <span className="text-xs font-medium px-2 py-1 bg-slate-50 text-slate-600 rounded-lg">
                  ARR: {formatCurrency(data.arr)}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-8 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-900 flex items-center justify-center mb-6">
                <CreditCard className="w-6 h-6" />
              </div>
              <div className="text-5xl font-light text-slate-900 tracking-tight mb-2">
                {data.activePaidSubscriptions}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500 font-medium">Paid Subscriptions</span>
                <span className="text-xs font-medium px-2 py-1 bg-yellow-50 text-yellow-700 rounded-lg">
                  {data.trialSubscriptions} Trials
                </span>
              </div>
            </div>

            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-8 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-900 flex items-center justify-center mb-6">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="text-5xl font-light text-slate-900 tracking-tight mb-2">
                {data.trialToPaidConversionRate}%
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500 font-medium">Trial Conversion</span>
                <span className="text-xs font-medium px-2 py-1 bg-slate-50 text-slate-600 rounded-lg">
                  ARPA: {formatCurrency(data.averageRevenuePerAccount)}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-8 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-6">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="text-5xl font-light text-slate-900 tracking-tight mb-2">
                {data.churnRate}%
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500 font-medium">Churn Rate</span>
                <span className="text-xs font-medium px-2 py-1 bg-red-50 text-red-600 rounded-lg">
                  {data.pastDueSubscriptions} Past Due
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Revenue by Plan Tier */}
            <div className="xl:col-span-2 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-8">
              <h2 className="text-xl font-medium text-slate-900 flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-900">
                  <Layers className="w-5 h-5" />
                </div>
                Revenue by Tier
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.values(data.revenueByPlan).map((metric) => (
                  <div
                    key={metric.planId}
                    className="p-6 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex flex-col justify-between group hover:bg-white hover:shadow-sm transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-medium text-slate-700">{metric.planName}</span>
                        <span className="text-xs px-2.5 py-1 rounded-full bg-slate-200/50 text-slate-600 font-medium">
                          {metric.planId}
                        </span>
                      </div>
                      <div className="text-3xl font-light text-slate-900">
                        {formatCurrency(metric.mrr)}
                        <span className="text-sm font-normal text-slate-400 ml-1">/mo</span>
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-200/60 flex items-center justify-between text-sm text-slate-500">
                      <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500"/> {metric.activeCount} active</span>
                      <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-amber-500"/> {metric.trialCount} trialing</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tenants At Risk */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-8 flex flex-col">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-medium text-slate-900 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  Accounts At Risk
                </h2>
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-red-50 text-red-600">
                  {data.tenantsAtRisk.length}
                </span>
              </div>

              {data.tenantsAtRisk.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 rounded-[1.5rem] bg-slate-50 border border-slate-100 border-dashed">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-3" />
                  <p className="text-slate-600 font-medium">All clear</p>
                  <p className="text-slate-500 text-sm mt-1">No customer accounts are currently at risk.</p>
                </div>
              ) : (
                <div className="space-y-3 flex-1 overflow-y-auto pr-2">
                  {data.tenantsAtRisk.map((risk) => (
                    <div key={risk.organisationId} className="p-4 rounded-[1.5rem] bg-slate-50 border border-slate-100 hover:bg-white hover:shadow-sm transition-all">
                      <div className="flex items-start justify-between mb-2">
                        <span className="font-medium text-slate-900 truncate pr-4">
                          {risk.organisationName}
                        </span>
                        <Link
                          to={`/platform/organisations/${risk.organisationId}`}
                          className="p-1.5 bg-white text-slate-400 hover:text-slate-900 hover:shadow-sm rounded-lg transition-all flex-shrink-0"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-white border border-slate-200 text-slate-600 uppercase">
                          {risk.riskType.replace(/_/g, ' ')}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${
                            risk.severity === 'critical'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-yellow-50 text-yellow-700'
                          }`}
                        >
                          {risk.severity}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 line-clamp-2">
                        {risk.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Platform Capacity & Usage Aggregation */}
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-8">
            <h2 className="text-xl font-medium text-slate-900 flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-900">
                <Zap className="w-5 h-5" />
              </div>
              Platform Usage & Resources
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="p-5 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex flex-col justify-between">
                <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-slate-600 mb-4">
                  <Users className="w-4 h-4" />
                </div>
                <div className="text-2xl font-light text-slate-900 mb-1">
                  {data.platformUsageAggregate.totalLearners.toLocaleString()}
                </div>
                <span className="text-sm font-medium text-slate-500">Learners</span>
              </div>

              <div className="p-5 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex flex-col justify-between">
                <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-slate-600 mb-4">
                  <Users className="w-4 h-4" />
                </div>
                <div className="text-2xl font-light text-slate-900 mb-1">
                  {data.platformUsageAggregate.totalStaffUsers.toLocaleString()}
                </div>
                <span className="text-sm font-medium text-slate-500">Staff Members</span>
              </div>

              <div className="p-5 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex flex-col justify-between">
                <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-slate-600 mb-4">
                  <HardDrive className="w-4 h-4" />
                </div>
                <div className="text-2xl font-light text-slate-900 mb-1">
                  {(data.platformUsageAggregate.totalStorageMb / 1024).toFixed(1)} <span className="text-lg">GB</span>
                </div>
                <span className="text-sm font-medium text-slate-500">Storage</span>
              </div>

              <div className="p-5 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex flex-col justify-between">
                <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-slate-600 mb-4">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="text-2xl font-light text-slate-900 mb-1">
                  {data.platformUsageAggregate.totalMonthlyCommunications.toLocaleString()}
                </div>
                <span className="text-sm font-medium text-slate-500">Messages/mo</span>
              </div>

              <div className="p-5 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex flex-col justify-between">
                <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-slate-600 mb-4">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="text-2xl font-light text-slate-900 mb-1">
                  {data.platformUsageAggregate.totalAutomationRuns.toLocaleString()}
                </div>
                <span className="text-sm font-medium text-slate-500">Automations</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
