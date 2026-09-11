import React, { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Search,
  Plus,
  ArrowUpRight,
  RefreshCw,
  AlertTriangle,
  X,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import {
  platformOrganisationService
} from '../../../services/platformOrganisationService';
import { organisationProvisioningService } from '../../../services/provisioning/organisationProvisioningService';
import { onboardingTemplateService } from '../../../services/onboarding/onboardingTemplateService';
import { subscriptionPlanRepository } from '../../../repositories/subscriptionPlanRepository';
import { organisationOnboardingRepository } from '../../../repositories/organisationOnboardingRepository';
import { useAuth } from '../../../contexts/AuthContext';
import { PilotKpiBanner } from '../components/PilotKpiBanner';
import { FoundingPartnerTrackerCard } from '../components/FoundingPartnerTrackerCard';
import { customerActivationService } from '../../../services/platform/customerActivationService';
import type {
  Organisation,
  TenantStatus,
  SubscriptionPlan,
  OrganisationTemplate,
  ProvisioningMode,
  PilotKpis,
  NeedsAttentionItem
} from '../../../types';

export const PlatformOrganisationsPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pilot & Founding Partner State
  const [pilotKpis, setPilotKpis] = useState<PilotKpis | null>(null);
  const [attentionMap, setAttentionMap] = useState<Map<string, NeedsAttentionItem>>(new Map());
  const [quickFilter, setQuickFilter] = useState<'all' | 'trials' | 'onboarding' | 'founding' | 'attention' | 'converted'>('all');

  // Filters & Search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TenantStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Modal State
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === 'true');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [templates, setTemplates] = useState<OrganisationTemplate[]>([]);
  const [onboardingMap, setOnboardingMap] = useState<Map<string, string>>(new Map());

  const [formData, setFormData] = useState({
    name: '',
    organisationType: 'music_and_dance',
    primaryAdminEmail: '',
    primaryAdminName: '',
    phone: '',
    address: '',
    country: 'South Africa',
    currency: 'ZAR',
    timezone: 'Africa/Johannesburg',
    planId: 'plan_professional',
    provisioningMode: 'trial' as ProvisioningMode,
    trialDays: 14,
    organisationTemplate: 'school_music'
  });

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError(null);
      const [list, plansData, obList, kpis, attentionItems] = await Promise.all([
        platformOrganisationService.listOrganisations(),
        subscriptionPlanRepository.getAll(),
        organisationOnboardingRepository.getAll(),
        customerActivationService.getPilotKpis().catch(() => null),
        customerActivationService.getNeedsAttentionList().catch(() => [])
      ]);
      setOrganisations(list);
      setPlans(plansData);
      setTemplates(onboardingTemplateService.listTemplates());
      setPilotKpis(kpis);
      const attMap = new Map<string, NeedsAttentionItem>();
      for (const item of attentionItems) {
        attMap.set(item.organisationId, item);
      }
      setAttentionMap(attMap);
      const map = new Map<string, string>();
      for (const ob of obList) {
        map.set(ob.organisationId, ob.onboardingStatus);
      }
      setOnboardingMap(map);
    } catch (err) {
      setError((err as Error).message || 'Failed to fetch organisations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleRefresh();
  }, []);

  // Filtered List
  const filteredOrganisations = useMemo(() => {
    return organisations.filter((org) => {
      // Quick Filters
      if (quickFilter === 'founding' && !org.isFoundingPartner) return false;
      if (quickFilter === 'attention' && !attentionMap.has(org.id)) return false;
      if (quickFilter === 'trials' && org.tenantStatus !== 'trial') return false;
      if (quickFilter === 'onboarding' && onboardingMap.get(org.id) === 'completed') return false;
      if (
        quickFilter === 'converted' &&
        org.foundingPartnerStatus !== 'converted' &&
        org.tenantStatus !== 'active'
      ) {
        return false;
      }

      const matchesStatus = statusFilter === 'all' || (org.tenantStatus || 'active') === statusFilter;
      const matchesType = typeFilter === 'all' || org.organisationType === typeFilter;
      const term = search.trim().toLowerCase();
      const matchesSearch =
        !term ||
        (org.name || '').toLowerCase().includes(term) ||
        (org.id || '').toLowerCase().includes(term) ||
        (org.primaryAdminEmail && org.primaryAdminEmail.toLowerCase().includes(term)) ||
        (org.slug && org.slug.toLowerCase().includes(term));

      return matchesStatus && matchesType && matchesSearch;
    });
  }, [organisations, search, statusFilter, typeFilter, quickFilter, attentionMap, onboardingMap]);

  const handleOpenModal = () => {
    setModalOpen(true);
    setFormError(null);
    setDuplicateWarning(null);
    setSearchParams({ new: 'true' });
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSearchParams({});
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Organisation name is required.');
      return;
    }

    try {
      setFormSubmitting(true);
      setFormError(null);

      // Check duplicates
      const dup = await platformOrganisationService.checkDuplicate(
        formData.name,
        formData.primaryAdminEmail || undefined
      );
      if (dup.isDuplicateName && !duplicateWarning) {
        setDuplicateWarning('An organisation with this name already exists. Submit again to confirm.');
        setFormSubmitting(false);
        return;
      }

      await organisationProvisioningService.provisionOrganisation(user?.uid || 'super_admin', {
        organisationName: formData.name.trim(),
        organisationType: formData.organisationType,
        primaryAdminEmail: formData.primaryAdminEmail.trim(),
        primaryAdminName: formData.primaryAdminName.trim() || undefined,
        contactPhone: formData.phone.trim() || undefined,
        address: formData.address.trim() || undefined,
        country: formData.country,
        currency: formData.currency,
        timezone: formData.timezone,
        planId: formData.planId || (plans[0]?.id ?? 'plan_professional'),
        provisioningMode: formData.provisioningMode,
        trialDays: formData.trialDays,
        organisationTemplate: formData.organisationTemplate || undefined
      });

      handleCloseModal();
      setFormData({
        name: '',
        organisationType: 'music_and_dance',
        primaryAdminEmail: '',
        primaryAdminName: '',
        phone: '',
        address: '',
        country: 'South Africa',
        currency: 'ZAR',
        timezone: 'Africa/Johannesburg',
        planId: 'plan_professional',
        provisioningMode: 'trial',
        trialDays: 14,
        organisationTemplate: 'school_music'
      });
      await handleRefresh();
    } catch (err) {
      setFormError((err as Error).message || 'Failed to provision organisation');
    } finally {
      setFormSubmitting(false);
    }
  };

  const getOnboardingBadge = (obStatus?: string) => {
    switch (obStatus) {
      case 'completed':
        return 'text-emerald-700 bg-emerald-50 border border-emerald-100';
      case 'ready_for_review':
        return 'text-amber-700 bg-amber-50 border border-amber-100';
      case 'in_progress':
        return 'text-[var(--color-platform-dark)] bg-slate-100 border border-slate-200';
      case 'not_started':
      default:
        return 'text-slate-500 bg-slate-50 border border-slate-200';
    }
  };

  const getStatusBadge = (status?: TenantStatus) => {
    const s = status || 'active';
    switch (s) {
      case 'active':
        return 'text-emerald-700 bg-emerald-50 border border-emerald-100';
      case 'trial':
        return 'text-indigo-700 bg-indigo-50 border border-indigo-100';
      case 'provisioning':
        return 'text-purple-700 bg-purple-50 border border-purple-100';
      case 'restricted':
        return 'text-amber-700 bg-amber-50 border border-amber-100';
      case 'suspended':
        return 'text-rose-700 bg-rose-50 border border-rose-100';
      case 'cancelled':
        return 'text-slate-600 bg-slate-100 border border-slate-200';
      case 'archived':
        return 'text-slate-500 bg-slate-50 border border-slate-200';
      default:
        return 'text-slate-500 bg-slate-50 border border-slate-200';
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-medium text-slate-900 tracking-tight flex items-center gap-3">
            <Building2 className="w-6 h-6 text-[var(--color-platform-accent)]" />
            Organisation Directory
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Manage all tenant lifecycle, provisioning, and customer activation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="p-2 text-slate-400 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-full transition-colors shadow-sm"
            title="Refresh directory"
            aria-label="Refresh directory"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleOpenModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--color-platform-dark)] hover:bg-slate-800 text-white text-xs font-semibold rounded-full shadow-sm transition-all hover:scale-105"
          >
            <Plus className="w-4 h-4" />
            Provision Tenant
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Pilot KPI Banner & Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PilotKpiBanner
          kpis={pilotKpis}
          loading={loading}
          onFilterNeedsAttention={() => setQuickFilter('attention')}
          onFilterFounding={() => setQuickFilter('founding')}
        />
        <FoundingPartnerTrackerCard organisations={organisations} />
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
        
        {/* Filters Area */}
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQuickFilter('all')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                quickFilter === 'all'
                  ? 'bg-[var(--color-platform-dark)] text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              All ({organisations.length})
            </button>

            <button
              type="button"
              onClick={() => setQuickFilter('founding')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                quickFilter === 'founding'
                  ? 'bg-amber-50 text-amber-900 border border-amber-200 shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-amber-700 hover:border-amber-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Founding ({organisations.filter((o) => o.isFoundingPartner).length})
            </button>

            <button
              type="button"
              onClick={() => setQuickFilter('attention')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                quickFilter === 'attention'
                  ? 'bg-rose-50 text-rose-900 border border-rose-200 shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-rose-700 hover:border-rose-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Attention ({attentionMap.size})
            </button>

            <button
              type="button"
              onClick={() => setQuickFilter('trials')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                quickFilter === 'trials'
                  ? 'bg-indigo-50 text-indigo-900 border border-indigo-200 shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-indigo-700 hover:border-indigo-200'
              }`}
            >
              Trials ({organisations.filter((o) => o.tenantStatus === 'trial').length})
            </button>

            <button
              type="button"
              onClick={() => setQuickFilter('converted')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                quickFilter === 'converted'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-emerald-700 hover:border-emerald-200'
              }`}
            >
              Converted Paid
            </button>
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by organisation name, ID, slug, or admin email..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300 focus:ring-1 focus:ring-slate-200 transition-shadow"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as TenantStatus | 'all')}
                  className="appearance-none pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-slate-300 focus:ring-1 focus:ring-slate-200 font-medium"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="trial">Trial</option>
                  <option value="provisioning">Provisioning</option>
                  <option value="restricted">Restricted</option>
                  <option value="suspended">Suspended</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="archived">Archived</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="appearance-none pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-slate-300 focus:ring-1 focus:ring-slate-200 font-medium"
                >
                  <option value="all">All Types</option>
                  <option value="music">Music</option>
                  <option value="dance">Dance</option>
                  <option value="music_and_dance">Music & Dance</option>
                  <option value="drama">Drama</option>
                  <option value="performing_arts">Performing Arts</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Directory Table */}
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <th className="py-4 px-6">Organisation</th>
                <th className="py-4 px-4">Type</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4">Onboarding</th>
                <th className="py-4 px-4">Plan</th>
                <th className="py-4 px-4">Primary Admin</th>
                <th className="py-4 px-4">Created</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-sm font-medium text-slate-400">
                    Loading organisations...
                  </td>
                </tr>
              ) : filteredOrganisations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-sm font-medium text-slate-400">
                    No organisations match your search or filters.
                  </td>
                </tr>
              ) : (
                filteredOrganisations.map((org) => {
                  const status = org.tenantStatus || 'active';
                  const obStatus = onboardingMap.get(org.id) || (status === 'provisioning' ? 'in_progress' : 'completed');
                  const planLabel = org.assignedPlanId ? org.assignedPlanId.replace(/^plan_/, '') : 'legacy_full';
                  return (
                    <tr key={org.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-bold text-xs shrink-0 border border-slate-200">
                            {(org.name || '??').substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 leading-tight">{org.name}</span>
                              {org.isFoundingPartner && (
                                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-amber-50 text-amber-700 border border-amber-100 flex items-center gap-1">
                                  <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                                  <span>#{org.foundingPartnerNumber || '01'}</span>
                                </span>
                              )}
                              {attentionMap.has(org.id) && (
                                <span
                                  className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-rose-50 text-rose-600 border border-rose-100 flex items-center gap-1"
                                  title={attentionMap.get(org.id)?.reason}
                                >
                                  <AlertTriangle className="w-2.5 h-2.5 text-rose-500" />
                                  <span>Attention</span>
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                              <span className="font-mono text-[10px] text-slate-400">{org.id}</span>
                              {org.slug && <span className="text-[10px] text-indigo-500 font-mono bg-indigo-50 px-1 rounded">/{org.slug}</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600 capitalize font-medium">
                        {org.organisationType.replace(/_/g, ' ')}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(status)}`}>
                          {status}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getOnboardingBadge(obStatus)}`}>
                          {obStatus.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs">
                        <span className="font-mono text-[10px] font-semibold uppercase px-2 py-1 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          {planLabel}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs font-medium text-slate-600">
                        {org.primaryAdminEmail || org.email || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="py-4 px-4 text-xs font-medium text-slate-500">
                        {org.createdAt ? new Date(org.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Link
                          to={`/platform/organisations/${org.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-900 text-xs font-medium rounded-lg transition-colors shadow-sm"
                        >
                          <span>Manage</span>
                          <ArrowUpRight className="w-3 h-3" />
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

      {/* Create Organisation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-100 rounded-[32px] max-w-lg w-full p-8 shadow-xl space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-[var(--color-platform-dark)]">
                  <Building2 className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">Provision Tenant</h2>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-4 bg-rose-50 border border-rose-100 text-sm font-medium text-rose-600 rounded-2xl flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                {formError}
              </div>
            )}

            {duplicateWarning && (
              <div className="p-4 bg-amber-50 border border-amber-100 text-sm font-medium text-amber-700 rounded-2xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <span>{duplicateWarning}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Organisation Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    setDuplicateWarning(null);
                  }}
                  placeholder="e.g. Cape Town Performing Arts Academy"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Organisation Type
                </label>
                <select
                  value={formData.organisationType}
                  onChange={(e) => setFormData({ ...formData, organisationType: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
                >
                  <option value="music_and_dance">Music & Dance</option>
                  <option value="music">Music</option>
                  <option value="dance">Dance</option>
                  <option value="drama">Drama</option>
                  <option value="performing_arts">Performing Arts</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Primary Admin Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.primaryAdminEmail}
                    onChange={(e) => setFormData({ ...formData, primaryAdminEmail: e.target.value })}
                    placeholder="admin@school.example.com"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Primary Admin Name
                  </label>
                  <input
                    type="text"
                    value={formData.primaryAdminName}
                    onChange={(e) => setFormData({ ...formData, primaryAdminName: e.target.value })}
                    placeholder="e.g. Principal Jane Doe"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Subscription Plan *
                  </label>
                  <select
                    value={formData.planId}
                    onChange={(e) => setFormData({ ...formData, planId: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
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
                    Provisioning Mode
                  </label>
                  <select
                    value={formData.provisioningMode}
                    onChange={(e) => setFormData({ ...formData, provisioningMode: e.target.value as ProvisioningMode })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
                  >
                    <option value="trial">14-Day Commercial Trial</option>
                    <option value="manual_active">Manual Contract (Active)</option>
                    <option value="complimentary">Complimentary Grant</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Organisation Template
                  </label>
                  <select
                    value={formData.organisationTemplate}
                    onChange={(e) => setFormData({ ...formData, organisationTemplate: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
                  >
                    <option value="">None (Generic)</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.code}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Currency & Country
                  </label>
                  <select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-300 focus:bg-white transition-colors appearance-none"
                  >
                    <option value="ZAR">ZAR (South Africa)</option>
                    <option value="USD">USD (United States)</option>
                    <option value="GBP">GBP (United Kingdom)</option>
                  </select>
                </div>
              </div>

              <div className="pt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-6 py-3 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-600 rounded-full transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-6 py-3 bg-[var(--color-platform-dark)] hover:bg-slate-800 text-sm font-semibold text-white rounded-full transition-colors shadow-sm"
                >
                  {formSubmitting ? 'Provisioning...' : 'Provision Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
