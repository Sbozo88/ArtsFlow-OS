import React, { useEffect, useState, useMemo } from 'react';
import {
  Package,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Archive,
  Copy,
  Layers,
  Check,
  X,
  ChevronDown
} from 'lucide-react';
import { subscriptionPlanService } from '../../../services/subscriptionPlanService';
import { platformOrganisationService } from '../../../services/platformOrganisationService';
import { planPriceRepository } from '../../../repositories/planPriceRepository';
import { buildStandardPlanPrices } from '../../../config/planPricesRegistry';
import { STANDARD_PLATFORM_FEATURES } from '../../../config/platformFeaturesRegistry';
import { useAuth } from '../../../contexts/AuthContext';
import type { SubscriptionPlan, PlanStatus, PlanEntitlement, PlanPrice } from '../../../types';

export const PlatformPlansPage: React.FC = () => {
  const { authUser } = useAuth();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [prices, setPrices] = useState<PlanPrice[]>([]);
  const [orgCounts, setOrgCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modal State for Plan Builder
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    planStatus: 'active' as PlanStatus,
    isPublic: true,
    recommended: false,
    selectedFeatures: new Set<string>([
      'core.learners',
      'core.guardians',
      'core.staff',
      'core.programmes',
      'core.groups',
      'core.attendance'
    ]),
    learnerLimit: '' as string,
    staffLimit: '' as string
  });

  // Entitlements Viewer Modal
  const [viewPlan, setViewPlan] = useState<SubscriptionPlan | null>(null);
  const [viewEntitlements, setViewEntitlements] = useState<PlanEntitlement[]>([]);
  const [viewLoading, setViewLoading] = useState(false);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError(null);
      const [allPlans, orgs, allPrices] = await Promise.all([
        subscriptionPlanService.listPlans(),
        platformOrganisationService.listOrganisations(),
        planPriceRepository.getAll()
      ]);
      setPlans(allPlans);
      setPrices(allPrices);

      // Compute org counts per plan
      const counts: Record<string, number> = {};
      for (const org of orgs) {
        const pId = org.assignedPlanId || 'plan_legacy_full';
        counts[pId] = (counts[pId] || 0) + 1;
      }
      setOrgCounts(counts);
    } catch (err) {
      setError((err as Error).message || 'Failed to load subscription plans');
    } finally {
      setLoading(false);
    }
  };

  const handleSeedPrices = async () => {
    try {
      setLoading(true);
      setError('');
      const defaultPrices = buildStandardPlanPrices(authUser?.uid || 'super_admin');
      for (const p of defaultPrices) {
        await planPriceRepository.save(p);
      }
      await handleRefresh();
    } catch (err) {
      setError((err as Error).message || 'Failed to initialize default standard prices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      subscriptionPlanService.listPlans(),
      platformOrganisationService.listOrganisations(),
      planPriceRepository.getAll()
    ])
      .then(([allPlans, orgs, allPrices]) => {
        if (isMounted) {
          setPlans(allPlans);
          setPrices(allPrices);
          const counts: Record<string, number> = {};
          for (const org of orgs) {
            const pId = org.assignedPlanId || 'plan_legacy_full';
            counts[pId] = (counts[pId] || 0) + 1;
          }
          setOrgCounts(counts);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError((err as Error).message || 'Failed to load subscription plans');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredPlans = useMemo(() => {
    return plans.filter((p) => {
      if (statusFilter !== 'all' && p.planStatus !== statusFilter) return false;
      const term = search.trim().toLowerCase();
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        (p.description && p.description.toLowerCase().includes(term))
      );
    });
  }, [plans, search, statusFilter]);

  const toggleFeature = (key: string) => {
    setFormData((prev) => {
      const next = new Set(prev.selectedFeatures);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return { ...prev, selectedFeatures: next };
    });
  };

  const handleOpenCreateModal = () => {
    setFormData({
      name: '',
      code: '',
      description: '',
      planStatus: 'active',
      isPublic: true,
      recommended: false,
      selectedFeatures: new Set([
        'core.learners',
        'core.guardians',
        'core.staff',
        'core.programmes',
        'core.groups',
        'core.attendance'
      ]),
      learnerLimit: '',
      staffLimit: ''
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      setFormError('Plan Name and Plan Code are required.');
      return;
    }

    try {
      setFormSubmitting(true);
      setFormError(null);

      const entitlementsPayload: Record<string, boolean | { enabled: boolean; limitValue?: number | null }> = {};
      for (const feat of STANDARD_PLATFORM_FEATURES) {
        if (feat.featureType === 'limit') {
          if (feat.key === 'limits.learners' && formData.learnerLimit) {
            entitlementsPayload[feat.key] = {
              enabled: true,
              limitValue: parseInt(formData.learnerLimit, 10) || null
            };
          } else if (feat.key === 'limits.staff_users' && formData.staffLimit) {
            entitlementsPayload[feat.key] = {
              enabled: true,
              limitValue: parseInt(formData.staffLimit, 10) || null
            };
          } else {
            entitlementsPayload[feat.key] = { enabled: true, limitValue: null };
          }
        } else {
          entitlementsPayload[feat.key] = formData.selectedFeatures.has(feat.key);
        }
      }

      await subscriptionPlanService.createPlan(authUser?.uid || 'super_admin', {
        name: formData.name.trim(),
        code: formData.code.trim().toLowerCase(),
        description: formData.description.trim() || undefined,
        planStatus: formData.planStatus,
        isPublic: formData.isPublic,
        recommended: formData.recommended,
        entitlements: entitlementsPayload
      });

      setIsModalOpen(false);
      await handleRefresh();
    } catch (err) {
      setFormError((err as Error).message || 'Failed to create plan');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleArchive = async (plan: SubscriptionPlan) => {
    if (plan.code === 'legacy_full') {
      alert('The Legacy Full Access plan cannot be archived.');
      return;
    }

    if (!window.confirm(`Are you sure you want to archive plan '${plan.name}'? Existing organisations will retain it, but it cannot be newly assigned.`)) {
      return;
    }

    try {
      await subscriptionPlanService.archivePlan(authUser?.uid || 'super_admin', plan.id);
      await handleRefresh();
    } catch (err) {
      alert((err as Error).message || 'Failed to archive plan');
    }
  };

  const handleDuplicate = (plan: SubscriptionPlan) => {
    setFormData({
      name: `${plan.name} (Copy)`,
      code: `${plan.code}_copy`,
      description: plan.description || '',
      planStatus: 'draft',
      isPublic: false,
      recommended: false,
      selectedFeatures: new Set([
        'core.learners',
        'core.guardians',
        'core.staff',
        'core.programmes',
        'core.groups',
        'core.attendance'
      ]),
      learnerLimit: '',
      staffLimit: ''
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleViewEntitlements = async (plan: SubscriptionPlan) => {
    setViewPlan(plan);
    setViewLoading(true);
    try {
      const ents = await subscriptionPlanService.getPlanEntitlements(plan.id);
      setViewEntitlements(ents);
    } catch (err) {
      alert((err as Error).message || 'Failed to load plan entitlements');
    } finally {
      setViewLoading(false);
    }
  };

  // Group features by category for the Plan Builder modal
  const categorizedFeatures = useMemo(() => {
    const groups: Record<string, typeof STANDARD_PLATFORM_FEATURES> = {};
    for (const feat of STANDARD_PLATFORM_FEATURES) {
      if (feat.featureType === 'limit') continue; // Handled separately
      if (!groups[feat.category]) groups[feat.category] = [];
      groups[feat.category].push(feat);
    }
    return groups;
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 animate-in fade-in duration-500">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium text-slate-900 tracking-tight flex items-center gap-3">
            <Package className="w-6 h-6 text-[var(--color-platform-accent)]" />
            Subscription Plans
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Commercial product packages, modular capability entitlements, and organization limits.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="p-2 text-slate-400 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-full transition-colors shadow-sm"
            title="Refresh plans"
            aria-label="Refresh plans"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {prices.length === 0 && (
            <button
              type="button"
              onClick={handleSeedPrices}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-full border border-slate-200 transition-colors shadow-sm"
            >
              Initialize Standard Prices
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--color-platform-dark)] hover:bg-slate-800 text-white text-xs font-semibold rounded-full shadow-sm transition-all hover:scale-105"
          >
            <Plus className="w-4 h-4" />
            Create Plan
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
        {/* Plan Filters */}
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search plans by name, code, description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300 focus:ring-1 focus:ring-slate-200 transition-shadow"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="appearance-none pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-slate-300 focus:ring-1 focus:ring-slate-200 font-medium"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="inactive">Inactive</option>
                  <option value="archived">Archived</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Plans Table */}
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <th className="py-4 px-6">Plan Name & Code</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4">Standard Pricing</th>
                <th className="py-4 px-4">Visibility</th>
                <th className="py-4 px-4">Assigned Orgs</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {loading && plans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-sm font-medium text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
                    Loading subscription plans...
                  </td>
                </tr>
              ) : filteredPlans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-sm font-medium text-slate-400">
                    No subscription plans found.
                  </td>
                </tr>
              ) : (
                filteredPlans.map((plan) => {
                  const assignedCount = orgCounts[plan.id] || 0;
                  return (
                    <tr key={plan.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[var(--color-platform-dark)] shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-2">
                              <span>{plan.name}</span>
                              {plan.recommended && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
                                  Most Popular
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mt-0.5">
                              <code className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 font-mono text-[10px] text-slate-600">
                                {plan.code}
                              </code>
                              {plan.description && <span className="truncate max-w-xs">{plan.description}</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            plan.planStatus === 'active'
                              ? 'text-emerald-700 bg-emerald-50 border border-emerald-100'
                              : plan.planStatus === 'draft'
                              ? 'text-amber-700 bg-amber-50 border border-amber-100'
                              : plan.planStatus === 'archived'
                              ? 'text-slate-500 bg-slate-100 border border-slate-200'
                              : 'text-rose-700 bg-rose-50 border border-rose-100'
                          }`}
                        >
                          {plan.planStatus}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {(() => {
                          const planMonthly = prices.find((p) => p.planId === plan.id && p.billingInterval === 'monthly');
                          const planAnnual = prices.find((p) => p.planId === plan.id && p.billingInterval === 'annual');
                          if (!planMonthly && !planAnnual) {
                            return <span className="text-xs text-slate-400 italic">Unpriced / Custom</span>;
                          }
                          return (
                            <div className="text-xs text-slate-600 space-y-0.5">
                              {planMonthly && (
                                <div className="font-medium text-slate-900">
                                  {planMonthly.currency} {(planMonthly.amount / 100).toFixed(2)}/mo
                                </div>
                              )}
                              {planAnnual && (
                                <div className="text-slate-500 text-[11px]">
                                  {planAnnual.currency} {(planAnnual.amount / 100).toFixed(2)}/yr
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`text-xs font-medium px-2 py-1 rounded-md ${plan.isPublic ? 'bg-slate-50 text-slate-600 border border-slate-200' : 'bg-purple-50 text-purple-700 border border-purple-100'}`}>
                          {plan.isPublic ? 'Public Catalog' : 'Internal / Dedicated'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
                          {assignedCount}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewEntitlements(plan)}
                            className="p-1.5 text-slate-400 hover:text-[var(--color-platform-dark)] bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg text-xs transition-colors shadow-sm"
                            title="View Entitlements"
                          >
                            <Layers className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(plan)}
                            className="p-1.5 text-slate-400 hover:text-[var(--color-platform-dark)] bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg text-xs transition-colors shadow-sm"
                            title="Duplicate Plan"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          {plan.planStatus !== 'archived' && plan.code !== 'legacy_full' && (
                            <button
                              type="button"
                              onClick={() => handleArchive(plan)}
                              className="p-1.5 text-rose-400 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg text-xs transition-colors shadow-sm"
                              title="Archive Plan"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Plan Builder Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-100 rounded-[32px] max-w-3xl w-full p-8 shadow-xl space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-[var(--color-platform-dark)]">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">Plan Builder</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure plan identity, modular entitlements, and soft capacity limits.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreatePlan} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Professional Arts"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Plan Code * (Identifier)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g. professional_arts"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 font-mono focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Description
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Summary of target school profile and included features"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Status
                  </label>
                  <select
                    value={formData.planStatus}
                    onChange={(e) => setFormData({ ...formData, planStatus: e.target.value as PlanStatus })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <input
                    type="checkbox"
                    id="isPublic"
                    checked={formData.isPublic}
                    onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                    className="w-5 h-5 rounded border-slate-300 text-[var(--color-platform-dark)] focus:ring-[var(--color-platform-dark)]"
                  />
                  <label htmlFor="isPublic" className="text-sm text-slate-700 font-medium cursor-pointer">
                    Publicly Available
                  </label>
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <input
                    type="checkbox"
                    id="recommended"
                    checked={formData.recommended}
                    onChange={(e) => setFormData({ ...formData, recommended: e.target.checked })}
                    className="w-5 h-5 rounded border-slate-300 text-[var(--color-platform-dark)] focus:ring-[var(--color-platform-dark)]"
                  />
                  <label htmlFor="recommended" className="text-sm text-slate-700 font-medium cursor-pointer">
                    Recommended Badge
                  </label>
                </div>
              </div>

              {/* Module Feature Groups */}
              <div className="space-y-4 pt-6 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Included Feature Entitlements
                </h4>
                <div className="space-y-4 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                  {Object.entries(categorizedFeatures).map(([cat, feats]) => (
                    <div key={cat} className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                        {cat}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {feats.map((f) => {
                          const isChecked = formData.selectedFeatures.has(f.key);
                          return (
                            <label
                              key={f.key}
                              className={`flex items-start gap-3 p-3 rounded-xl border text-sm cursor-pointer transition-colors ${
                                isChecked
                                  ? 'bg-white border-slate-300 shadow-sm'
                                  : 'bg-white/50 border-slate-100 text-slate-500 hover:border-slate-200'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleFeature(f.key)}
                                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[var(--color-platform-dark)] focus:ring-[var(--color-platform-dark)]"
                              />
                              <div>
                                <div className={`font-semibold ${isChecked ? 'text-slate-900' : ''}`}>{f.name}</div>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5">{f.key}</div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Capacity Limits Foundation */}
              <div className="space-y-4 pt-6 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Capacity Limits (Leave blank for Unlimited)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Learner Limit (Active Students)
                    </label>
                    <input
                      type="number"
                      value={formData.learnerLimit}
                      onChange={(e) => setFormData({ ...formData, learnerLimit: e.target.value })}
                      placeholder="Unlimited"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Staff User Seat Limit
                    </label>
                    <input
                      type="number"
                      value={formData.staffLimit}
                      onChange={(e) => setFormData({ ...formData, staffLimit: e.target.value })}
                      placeholder="Unlimited"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-600 rounded-full transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-6 py-3 bg-[var(--color-platform-dark)] hover:bg-slate-800 text-sm font-semibold text-white rounded-full transition-colors shadow-sm flex items-center gap-2"
                >
                  {formSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Entitlements Modal */}
      {viewPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-slate-100 rounded-[32px] max-w-2xl w-full p-8 space-y-6 max-h-[85vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-[var(--color-platform-dark)]">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">Entitlements</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{viewPlan.name} ({viewPlan.code})</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewPlan(null)}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {viewLoading ? (
              <div className="py-12 text-center text-slate-500">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-slate-300" />
                Loading entitlements...
              </div>
            ) : viewEntitlements.length === 0 ? (
              <div className="py-8 text-center bg-slate-50 rounded-2xl text-slate-500 text-sm">
                No explicitly saved entitlements found for this plan. Default registry values apply.
              </div>
            ) : (
              <div className="bg-slate-50 rounded-2xl border border-slate-100 divide-y divide-slate-100 text-sm">
                {viewEntitlements.map((ent) => (
                  <div key={ent.id} className="p-4 flex items-center justify-between">
                    <div>
                      <div className="font-mono text-slate-700 font-semibold text-xs">{ent.featureKey}</div>
                      {ent.limitValue !== null && ent.limitValue !== undefined && (
                        <div className="text-slate-500 text-[11px] mt-1">
                          Limit: <span className="font-semibold text-slate-700">{ent.limitValue}</span>
                        </div>
                      )}
                    </div>
                    <div>
                      {ent.enabled ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-xs border border-emerald-100">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          Enabled
                        </span>
                      ) : (
                        <span className="inline-flex px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 font-semibold text-xs border border-slate-200">
                          Disabled
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setViewPlan(null)}
                className="px-6 py-3 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-600 rounded-full transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
