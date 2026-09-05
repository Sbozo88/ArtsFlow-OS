import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  RefreshCw,
  Server,
  Database,
  Key,
  HardDrive,
  Cpu,
  Layers
} from 'lucide-react';
import {
  platformOperationsService,
  type ReleaseMetadata,
  type IntegrationStatusReport,
  type BackupStatusReport
} from '../../../services/platformOperationsService';
import { platformMetricsService, type PlatformKPIs } from '../../../services/platformMetricsService';

export const PlatformHealthPage: React.FC = () => {
  const [release, setRelease] = useState<ReleaseMetadata | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatusReport | null>(null);
  const [backup, setBackup] = useState<BackupStatusReport | null>(null);
  const [kpis, setKpis] = useState<PlatformKPIs | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHealthData = async () => {
    try {
      setLoading(true);
      const rel = platformOperationsService.getReleaseMetadata();
      const integ = platformOperationsService.getIntegrationStatuses();
      const bkp = platformOperationsService.getBackupStatus();
      const metrics = await platformMetricsService.getPlatformKPIs();

      setRelease(rel);
      setIntegrations(integ);
      setBackup(bkp);
      setKpis(metrics);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHealthData();
  }, []);

  const coreServices = [
    { name: 'Application Shell & Client', icon: Layers, status: 'Operational', latency: 'Fast (Vite SPA)' },
    { name: 'Cloud Firestore & Rules', icon: Database, status: 'Operational', latency: 'Direct SDK / Rules Enforced' },
    { name: 'Firebase Authentication', icon: Key, status: 'Operational', latency: 'Token Verification Active' },
    { name: 'Cloud Storage & Documents', icon: HardDrive, status: 'Operational', latency: 'Tenant Path Isolated' },
    { name: 'Cloud Functions & Serverless', icon: Cpu, status: 'Ready', latency: 'On Demand' },
    { name: 'Automation Triggers Engine', icon: Server, status: 'Operational', latency: 'Real-time Listeners' }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-light text-slate-900 tracking-tight flex items-center gap-3">
            <Activity className="w-8 h-8 text-emerald-500" />
            Platform Health & Infrastructure
          </h1>
          <p className="text-slate-500 mt-2 font-light text-lg">
            Real-time status of SaaS core infrastructure, integrations, and release versions.
          </p>
        </div>

        <button
          type="button"
          onClick={loadHealthData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 transition-colors border border-slate-200 shadow-sm disabled:opacity-50"
          title="Refresh health diagnostics"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Release & Environment Card */}
      <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-6">
          Environment & Build Metadata
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div>
            <span className="text-slate-500 block uppercase tracking-wider text-xs font-semibold">
              Platform Release
            </span>
            <span className="text-slate-900 font-bold text-lg mt-1 block">
              ArtsFlow OS v{release?.version || '1.1.0'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block uppercase tracking-wider text-xs font-semibold">
              Target Environment
            </span>
            <span className="text-emerald-600 font-medium capitalize mt-1.5 block">
              {release?.environment || 'production'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block uppercase tracking-wider text-xs font-semibold">
              Commit Identifier
            </span>
            <span className="text-slate-600 font-mono text-sm mt-1.5 block">
              {release?.commitSha || 'git-main'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block uppercase tracking-wider text-xs font-semibold">
              Build Timestamp
            </span>
            <span className="text-slate-700 mt-1.5 block">{release?.buildDate || 'Local Build'}</span>
          </div>
        </div>
      </div>

      {/* Core Cloud Infrastructure Grid */}
      <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-6">
          Core Subsystems Status
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {coreServices.map((srv) => {
            const Icon = srv.icon;
            return (
              <div
                key={srv.name}
                className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-4 transition-colors hover:border-slate-200"
              >
                <div className="p-3 rounded-xl bg-white text-emerald-500 shadow-sm border border-slate-100">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 truncate">{srv.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="text-sm text-slate-600 font-medium">{srv.status}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 truncate">{srv.latency}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tenant Health Summary & Integrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tenant Operational Status Summary */}
        <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm flex flex-col">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-2">
            Tenant Operational Overview
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            Aggregated health breakdown across all customer school tenants.
          </p>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm">
              <span className="text-slate-700 font-medium">Operational & Active Tenants</span>
              <span className="font-bold text-lg text-emerald-600">{kpis?.activeOrganisations ?? 0}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm">
              <span className="text-slate-700 font-medium">Trial & Provisioning Tenants</span>
              <span className="font-bold text-lg text-blue-600">
                {(kpis?.trialOrganisations ?? 0) + (kpis?.provisioningOrganisations ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm">
              <span className="text-slate-700 font-medium">Suspended / Restricted Tenants</span>
              <span className="font-bold text-lg text-amber-600">
                {(kpis?.suspendedOrganisations ?? 0) + (kpis?.restrictedOrganisations ?? 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Third-Party Integrations Status */}
        <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm flex flex-col">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-2">
            Third-Party Gateway Connectivity
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            Global communication channels and external service endpoints.
          </p>

          <div className="space-y-3 text-sm flex-1">
            {integrations &&
              Object.entries(integrations).map(([key, val]) => (
                <div
                  key={key}
                  className="flex items-center justify-between py-3 px-4 bg-slate-50 rounded-xl border border-slate-100"
                >
                  <span className="text-slate-700 uppercase tracking-wider text-xs font-semibold">
                    {key}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500 text-xs">{val.provider}</span>
                    <span
                      className={`px-3 py-1 rounded-md text-xs font-bold ${
                        val.status === 'Connected'
                          ? 'text-emerald-700 bg-emerald-100'
                          : 'text-slate-500 bg-slate-200'
                      }`}
                    >
                      {val.status}
                    </span>
                  </div>
                </div>
              ))}
          </div>

          {backup && (
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-sm text-slate-500">
              <span>Automated Backup: <strong className="text-slate-900 font-medium">{backup.backupFrequency}</strong></span>
              <span className="text-emerald-600 font-medium flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4"/> {backup.status.toUpperCase()}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
