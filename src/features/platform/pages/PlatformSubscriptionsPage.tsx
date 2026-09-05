import React, { useEffect, useState, useMemo } from 'react';
import {
  CreditCard,
  Search,
  RefreshCw,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
  PauseCircle,
  Building2,
  ChevronRight,
  X,
  Calendar,
  AlertCircle,
  Zap,
  ChevronDown
} from 'lucide-react';
import { subscriptionRepository } from '../../../repositories/subscriptionRepository';
import { subscriptionPlanRepository } from '../../../repositories/subscriptionPlanRepository';
import { organisationRepository } from '../../../repositories/organisationRepository';
import { saasSubscriptionService } from '../../../services/billing/saasSubscriptionService';
import { subscriptionLifecycleRunner, type LifecycleRunResult } from '../../../services/billing/subscriptionLifecycleRunner';
import { useAuth } from '../../../contexts/AuthContext';
import type {
  Subscription,
  SubscriptionStatus,
  BillingMode,
  BillingInterval,
  SubscriptionPlan,
  Organisation
} from '../../../types';

export const PlatformSubscriptionsPage: React.FC = () => {
  const { authUser } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  // Form State
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [billingMode, setBillingMode] = useState<BillingMode>('manual');
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly');
  const [currency, setCurrency] = useState('ZAR');
  const [priceInMajor, setPriceInMajor] = useState<number>(499);
  const [trialDays, setTrialDays] = useState<number>(14);
  const [createReason, setCreateReason] = useState('');
  const [createNotes, setCreateNotes] = useState('');

  // Cancel form
  const [cancelAtPeriodEnd, setCancelAtPeriodEnd] = useState(true);
  const [cancelReason, setCancelReason] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [subsData, plansData, orgsData] = await Promise.all([
        subscriptionRepository.getAll(),
        subscriptionPlanRepository.getAll(),
        organisationRepository.getAll()
      ]);

      setSubscriptions(subsData);
      setPlans(plansData);
      setOrganisations(orgsData);

      if (plansData.length > 0 && !selectedPlanId) {
        setSelectedPlanId(plansData[0].id);
      }
      if (orgsData.length > 0 && !selectedOrgId) {
        setSelectedOrgId(orgsData[0].id);
      }
    } catch (err) {
      setError((err as Error).message || 'Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  };

  // On-demand Lifecycle Runner state
  const [runningLifecycle, setRunningLifecycle] = useState(false);
  const [lifecycleResult, setLifecycleResult] = useState<LifecycleRunResult | null>(null);

  const handleRunLifecycleCheck = async () => {
    try {
      setRunningLifecycle(true);
      setError(null);
      const res = await subscriptionLifecycleRunner.runDailyLifecycleCheck();
      setLifecycleResult(res);
      await loadData();
    } catch (err) {
      setError((err as Error).message || 'Failed to execute subscription lifecycle runner');
    } finally {
      setRunningLifecycle(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [subsData, plansData, orgsData] = await Promise.all([
          subscriptionRepository.getAll(),
          subscriptionPlanRepository.getAll(),
          organisationRepository.getAll()
        ]);

        if (isMounted) {
          setSubscriptions(subsData);
          setPlans(plansData);
          setOrganisations(orgsData);

          if (plansData.length > 0 && !selectedPlanId) {
            setSelectedPlanId(plansData[0].id);
          }
          if (orgsData.length > 0 && !selectedOrgId) {
            setSelectedOrgId(orgsData[0].id);
          }
        }
      } catch (err) {
        if (isMounted) {
          setError((err as Error).message || 'Failed to load subscription data');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  const planMap = useMemo(() => {
    const map = new Map<string, SubscriptionPlan>();
    for (const p of plans) map.set(p.id, p);
    return map;
  }, [plans]);

  const orgMap = useMemo(() => {
    const map = new Map<string, Organisation>();
    for (const o of organisations) map.set(o.id, o);
    return map;
  }, [organisations]);

  // KPIs
  const stats = useMemo(() => {
    let active = 0;
    let trialing = 0;
    let pastDue = 0;
    let expired = 0;
    let cancelled = 0;

    for (const s of subscriptions) {
      if (s.subscriptionStatus === 'active') active++;
      else if (s.subscriptionStatus === 'trialing') trialing++;
      else if (s.subscriptionStatus === 'past_due') pastDue++;
      else if (s.subscriptionStatus === 'expired') expired++;
      else if (s.subscriptionStatus === 'cancelled') cancelled++;
    }

    return { total: subscriptions.length, active, trialing, pastDue, expired, cancelled };
  }, [subscriptions]);

  // Filtered subscriptions
  const filteredSubs = useMemo(() => {
    return subscriptions.filter((s) => {
      if (statusFilter !== 'all' && s.subscriptionStatus !== statusFilter) return false;
      if (modeFilter !== 'all' && s.billingMode !== modeFilter) return false;
      if (planFilter !== 'all' && s.planId !== planFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const org = orgMap.get(s.organisationId);
        const orgName = org?.name.toLowerCase() || '';
        const providerCust = s.providerCustomerId?.toLowerCase() || '';
        const providerSub = s.providerSubscriptionId?.toLowerCase() || '';
        return (
          orgName.includes(q) ||
          providerCust.includes(q) ||
          providerSub.includes(q) ||
          s.id.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [subscriptions, statusFilter, modeFilter, planFilter, searchQuery, orgMap]);

  const handleCreateSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedOrgId) {
      setFormError('Please select an organisation.');
      return;
    }
    if (!selectedPlanId) {
      setFormError('Please select a plan.');
      return;
    }

    try {
      setSubmitting(true);
      const actorId = authUser?.uid || 'super_admin';

      if (billingMode === 'manual') {
        if (!createReason.trim()) {
          setFormError('A mandatory justification reason is required for manual subscriptions.');
          return;
        }
        await saasSubscriptionService.createManualSubscription(actorId, selectedOrgId, {
          planId: selectedPlanId,
          billingInterval,
          currency,
          priceAmount: Math.round(priceInMajor * 100), // convert to minor units
          reason: createReason.trim(),
          notes: createNotes.trim() || undefined
        });
      } else if (billingMode === 'complimentary') {
        if (!createReason.trim()) {
          setFormError('A mandatory justification reason is required for complimentary access.');
          return;
        }
        await saasSubscriptionService.createComplimentarySubscription(actorId, selectedOrgId, {
          planId: selectedPlanId,
          reason: createReason.trim(),
          notes: createNotes.trim() || undefined
        });
      } else {
        // Trial creation
        await saasSubscriptionService.createTrial(actorId, selectedOrgId, {
          planId: selectedPlanId,
          trialDays: Number(trialDays) || 14,
          notes: createNotes.trim() || undefined
        });
      }

      setShowCreateModal(false);
      setCreateReason('');
      setCreateNotes('');
      await loadData();
    } catch (err) {
      setFormError((err as Error).message || 'Failed to create subscription');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!selectedSub) return;
    if (!cancelReason.trim()) {
      setFormError('Cancellation reason is required.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      const actorId = authUser?.uid || 'super_admin';

      await saasSubscriptionService.cancelSubscription(actorId, selectedSub.id, {
        cancelAtPeriodEnd,
        reason: cancelReason.trim()
      });

      setShowCancelModal(false);
      setShowDetailModal(false);
      setCancelReason('');
      await loadData();
    } catch (err) {
      setFormError((err as Error).message || 'Failed to cancel subscription');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReactivate = async (subId: string) => {
    try {
      setSubmitting(true);
      const actorId = authUser?.uid || 'super_admin';
      await saasSubscriptionService.reactivateSubscription(actorId, subId);
      setShowDetailModal(false);
      await loadData();
    } catch (err) {
      alert((err as Error).message || 'Failed to reactivate subscription');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: SubscriptionStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-100">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Active
          </span>
        );
      case 'trialing':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
            <Clock className="w-3.5 h-3.5" />
            Trialing
          </span>
        );
      case 'past_due':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-100 animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5" />
            Past Due
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-100">
            <PauseCircle className="w-3.5 h-3.5" />
            Paused
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
            <XCircle className="w-3.5 h-3.5" />
            Cancelled
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-100">
            <AlertCircle className="w-3.5 h-3.5" />
            Expired
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const getBillingModeBadge = (mode: BillingMode) => {
    switch (mode) {
      case 'provider':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
            Provider
          </span>
        );
      case 'manual':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-100">
            Manual
          </span>
        );
      case 'complimentary':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
            Complimentary
          </span>
        );
      case 'legacy':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            Legacy
          </span>
        );
      default:
        return null;
    }
  };

  const formatMoney = (amountInCents: number, curr: string) => {
    if (!amountInCents) return 'Free';
    return `${curr} ${(amountInCents / 100).toFixed(2)}`;
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium text-slate-900 tracking-tight flex items-center gap-3">
            <CreditCard className="w-6 h-6 text-[var(--color-platform-accent)]" />
            SaaS Subscriptions
          </h1>
          <p className="text-slate-500 text-sm mt-2">
            Manage customer subscription lifecycles, commercial trials, manual billing modes, and renewals.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRunLifecycleCheck}
            disabled={runningLifecycle || loading}
            className="flex items-center gap-2 px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-full transition-colors font-medium text-xs disabled:opacity-50 shadow-sm"
            title="Run daily subscription lifecycle check to expire overdue trials, apply past-due grace restrictions, and process period-end cancellations"
          >
            <Zap className={`w-4 h-4 ${runningLifecycle ? 'animate-spin text-amber-500' : 'text-amber-500'}`} />
            <span>{runningLifecycle ? 'Checking...' : 'Run Lifecycle Check'}</span>
          </button>
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 text-slate-400 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-full transition-colors shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => {
              setFormError(null);
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--color-platform-dark)] hover:bg-slate-800 text-white text-xs font-semibold rounded-full shadow-sm transition-all hover:scale-105"
          >
            <Plus className="w-4 h-4" />
            <span>Create Subscription</span>
          </button>
        </div>
      </div>

      {lifecycleResult && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <p className="font-semibold text-emerald-900">Daily Lifecycle Check Completed</p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Processed at {new Date(lifecycleResult.processedAt).toLocaleTimeString()} —{' '}
                <span className="font-bold">{lifecycleResult.expiredTrials}</span> trial(s) expired,{' '}
                <span className="font-bold">{lifecycleResult.pastDueRestricted}</span> past-due tenant(s) restricted,{' '}
                <span className="font-bold">{lifecycleResult.periodEndCancelled}</span> subscription(s) concluded.
              </p>
            </div>
          </div>
          <button
            onClick={() => setLifecycleResult(null)}
            className="p-1.5 hover:bg-emerald-100 text-emerald-500 rounded-full transition-colors"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-100 shadow-sm rounded-[24px] p-5">
          <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Total</div>
          <div className="text-3xl font-light text-slate-900 mt-2">{stats.total}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 shadow-sm rounded-[24px] p-5">
          <div className="text-xs text-emerald-700 font-semibold uppercase tracking-wider">Active</div>
          <div className="text-3xl font-light text-emerald-900 mt-2">{stats.active}</div>
        </div>
        <div className="bg-indigo-50 border border-indigo-100 shadow-sm rounded-[24px] p-5">
          <div className="text-xs text-indigo-700 font-semibold uppercase tracking-wider">Trialing</div>
          <div className="text-3xl font-light text-indigo-900 mt-2">{stats.trialing}</div>
        </div>
        <div className="bg-rose-50 border border-rose-100 shadow-sm rounded-[24px] p-5">
          <div className="text-xs text-rose-700 font-semibold uppercase tracking-wider">Past Due</div>
          <div className="text-3xl font-light text-rose-900 mt-2">{stats.pastDue}</div>
        </div>
        <div className="bg-slate-50 border border-slate-100 shadow-sm rounded-[24px] p-5">
          <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Cancelled/Exp</div>
          <div className="text-3xl font-light text-slate-900 mt-2">{stats.cancelled + stats.expired}</div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
        {/* Filters */}
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search organisation, provider ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="appearance-none w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="trialing">Trialing</option>
                  <option value="past_due">Past Due</option>
                  <option value="paused">Paused</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="expired">Expired</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={modeFilter}
                  onChange={(e) => setModeFilter(e.target.value)}
                  className="appearance-none w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                >
                  <option value="all">All Billing Modes</option>
                  <option value="provider">Provider</option>
                  <option value="manual">Manual</option>
                  <option value="complimentary">Complimentary</option>
                  <option value="legacy">Legacy</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value)}
                  className="appearance-none w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                >
                  <option value="all">All Plans</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Subscriptions Table */}
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <th className="py-4 px-6">Organisation</th>
                <th className="py-4 px-4">Plan</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4">Mode</th>
                <th className="py-4 px-4">Price</th>
                <th className="py-4 px-4">Period / Trial End</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-sm font-medium text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
                    Loading subscriptions...
                  </td>
                </tr>
              ) : filteredSubs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-sm font-medium text-slate-400">
                    No subscriptions match the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredSubs.map((sub) => {
                  const org = orgMap.get(sub.organisationId);
                  const plan = planMap.get(sub.planId);

                  return (
                    <tr
                      key={sub.id}
                      className="hover:bg-slate-50/50 transition-colors cursor-pointer group"
                      onClick={() => {
                        setSelectedSub(sub);
                        setShowDetailModal(true);
                      }}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[var(--color-platform-dark)] shrink-0">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-2">
                              <span>{org?.name || sub.organisationId}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">{sub.id}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className="font-medium text-slate-700 text-xs">
                          {plan?.name || sub.planId}
                        </span>
                      </td>

                      <td className="py-4 px-4">{getStatusBadge(sub.subscriptionStatus)}</td>

                      <td className="py-4 px-4">{getBillingModeBadge(sub.billingMode)}</td>

                      <td className="py-4 px-4 text-slate-700 font-medium text-xs">
                        {formatMoney(sub.priceAmount, sub.currency)}
                        <span className="text-[10px] text-slate-500 ml-1 font-normal">/{sub.billingInterval}</span>
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-500">
                        {sub.subscriptionStatus === 'trialing' && sub.trialEndsAt ? (
                          <div className="flex items-center gap-1.5 text-indigo-600 font-medium">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Ends {new Date(sub.trialEndsAt).toLocaleDateString()}</span>
                          </div>
                        ) : sub.currentPeriodEnd ? (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Renews {new Date(sub.currentPeriodEnd).toLocaleDateString()}</span>
                          </div>
                        ) : (
                          '—'
                        )}
                        {sub.cancelAtPeriodEnd && (
                          <div className="text-rose-600 text-[10px] font-bold mt-1 uppercase tracking-wider">
                            Cancels at period end
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <button className="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-[var(--color-platform-dark)] hover:bg-slate-100 rounded-full transition-colors">
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE SUBSCRIPTION MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-100 rounded-[32px] max-w-xl w-full p-8 space-y-6 shadow-xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-[var(--color-platform-dark)]">
                  <CreditCard className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">Create Subscription</h2>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubscription} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Select Organisation *
                </label>
                <select
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
                  required
                >
                  {organisations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name} ({org.tenantStatus || 'active'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Subscription Plan *
                </label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
                  required
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Commercial Mode *
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setBillingMode('manual')}
                    className={`py-3 px-4 rounded-xl text-xs font-semibold border transition-all ${
                      billingMode === 'manual'
                        ? 'bg-purple-50 border-purple-200 text-purple-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    Manual Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingMode('complimentary')}
                    className={`py-3 px-4 rounded-xl text-xs font-semibold border transition-all ${
                      billingMode === 'complimentary'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    Complimentary
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingMode('legacy')}
                    className={`py-3 px-4 rounded-xl text-xs font-semibold border transition-all ${
                      billingMode === 'legacy'
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    Trial Mode
                  </button>
                </div>
              </div>

              {billingMode === 'manual' && (
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Interval
                    </label>
                    <select
                      value={billingInterval}
                      onChange={(e) => setBillingInterval(e.target.value as BillingInterval)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="annual">Annual</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Currency
                    </label>
                    <input
                      type="text"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Price (Total)
                    </label>
                    <input
                      type="number"
                      value={priceInMajor}
                      onChange={(e) => setPriceInMajor(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                    />
                  </div>
                </div>
              )}

              {billingMode === 'legacy' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Trial Duration (Days)
                  </label>
                  <input
                    type="number"
                    value={trialDays}
                    onChange={(e) => setTrialDays(Number(e.target.value))}
                    min={1}
                    max={90}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Justification Reason {billingMode !== 'legacy' ? '*' : ''}
                </label>
                <input
                  type="text"
                  required={billingMode !== 'legacy'}
                  value={createReason}
                  onChange={(e) => setCreateReason(e.target.value)}
                  placeholder="e.g. Sales deal #123 / Founding Partner Grant"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Internal Notes (Optional)
                </label>
                <textarea
                  value={createNotes}
                  onChange={(e) => setCreateNotes(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors resize-none"
                />
              </div>

              <div className="pt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-6 py-3 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-600 rounded-full transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-[var(--color-platform-dark)] hover:bg-slate-800 text-sm font-semibold text-white rounded-full transition-colors shadow-sm flex items-center gap-2"
                >
                  {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create Subscription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {showDetailModal && selectedSub && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-100 rounded-[32px] max-w-2xl w-full p-8 shadow-xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-[var(--color-platform-dark)]">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">Subscription Details</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-slate-500 font-mono">{selectedSub.id}</p>
                    {getStatusBadge(selectedSub.subscriptionStatus)}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedSub(null);
                }}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Organisation</div>
                  <div className="text-sm font-medium text-slate-900">{orgMap.get(selectedSub.organisationId)?.name || selectedSub.organisationId}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Plan</div>
                  <div className="text-sm font-medium text-slate-900">{planMap.get(selectedSub.planId)?.name || selectedSub.planId}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Billing Mode</div>
                  <div className="text-sm font-medium text-slate-900 capitalize">{selectedSub.billingMode}</div>
                </div>
                {selectedSub.billingMode !== 'legacy' && (
                  <div>
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Price</div>
                    <div className="text-sm font-medium text-slate-900">
                      {formatMoney(selectedSub.priceAmount, selectedSub.currency)} / {selectedSub.billingInterval}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Created At</div>
                  <div className="text-sm font-medium text-slate-900">{new Date(selectedSub.createdAt).toLocaleString()}</div>
                </div>
                {selectedSub.trialEndsAt && (
                  <div>
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Trial Ends</div>
                    <div className="text-sm font-medium text-indigo-600">{new Date(selectedSub.trialEndsAt).toLocaleString()}</div>
                  </div>
                )}
                {selectedSub.currentPeriodEnd && (
                  <div>
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Period Ends</div>
                    <div className="text-sm font-medium text-slate-900">{new Date(selectedSub.currentPeriodEnd).toLocaleString()}</div>
                  </div>
                )}
                {selectedSub.cancelAtPeriodEnd && (
                  <div>
                    <div className="text-xs font-bold text-rose-600 uppercase tracking-wider mt-2 px-3 py-1.5 bg-rose-50 rounded-lg inline-block">
                      Cancels at Period End
                    </div>
                  </div>
                )}
              </div>
            </div>



            <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100">
              {(selectedSub.subscriptionStatus === 'active' || selectedSub.subscriptionStatus === 'trialing' || selectedSub.subscriptionStatus === 'past_due') && !selectedSub.cancelAtPeriodEnd && (
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 text-sm font-semibold rounded-full transition-colors border border-rose-100"
                >
                  Cancel Subscription
                </button>
              )}
              {selectedSub.cancelAtPeriodEnd && (
                <button
                  onClick={() => handleReactivate(selectedSub.id)}
                  disabled={submitting}
                  className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 text-sm font-semibold rounded-full transition-colors border border-emerald-200"
                >
                  {submitting ? 'Reactivating...' : 'Reactivate Subscription'}
                </button>
              )}
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-full transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL MODAL */}
      {showCancelModal && selectedSub && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-rose-100 rounded-[32px] max-w-md w-full p-8 space-y-6 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Cancel Subscription</h2>
            </div>
            
            <p className="text-sm text-slate-600 leading-relaxed">
              You are about to cancel the subscription for <span className="font-semibold text-slate-900">{orgMap.get(selectedSub.organisationId)?.name}</span>.
            </p>

            <form onSubmit={(e) => { e.preventDefault(); handleCancelSubscription(); }} className="space-y-5">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-start gap-3">
                <input
                  type="checkbox"
                  id="cancelAtPeriodEnd"
                  checked={cancelAtPeriodEnd}
                  onChange={(e) => setCancelAtPeriodEnd(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-slate-300 text-rose-500 focus:ring-rose-500"
                />
                <label htmlFor="cancelAtPeriodEnd" className="text-sm text-slate-700 font-medium cursor-pointer">
                  Cancel at period end
                  <span className="block text-xs font-normal text-slate-500 mt-1">
                    If checked, the subscription will remain active until the end of the current billing cycle. Otherwise, it is cancelled immediately.
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Cancellation Reason *
                </label>
                <input
                  type="text"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Customer request / Non-payment"
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-rose-300 focus:ring-1 focus:ring-rose-200 transition-shadow"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="px-6 py-3 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-600 rounded-full transition-colors"
                >
                  Go Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-rose-500 hover:bg-rose-600 text-sm font-semibold text-white rounded-full transition-colors shadow-sm"
                >
                  {submitting ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
