import React, { useEffect, useState, useMemo } from 'react';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import { platformAuditService } from '../../../services/platformAuditService';
import type { AuditLog } from '../../../types';

export const PlatformAuditPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await platformAuditService.listPlatformAudit({ limit: 150 });
      setLogs(list);
    } catch (err) {
      setError((err as Error).message || 'Failed to load platform audit trail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    platformAuditService
      .listPlatformAudit({ limit: 150 })
      .then((list) => {
        if (isMounted) {
          setLogs(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError((err as Error).message || 'Failed to load platform audit trail');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (actionFilter !== 'all' && log.action !== actionFilter) return false;
      const term = search.trim().toLowerCase();
      if (!term) return true;

      return (
        log.action.toLowerCase().includes(term) ||
        log.actorId.toLowerCase().includes(term) ||
        log.entityId.toLowerCase().includes(term) ||
        (log.organisationId && log.organisationId.toLowerCase().includes(term))
      );
    });
  }, [logs, search, actionFilter]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-light text-slate-900 tracking-tight flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-yellow-500" />
            Platform Audit Trail
          </h1>
          <p className="text-slate-500 mt-2 font-light text-lg">
            Immutable log of all Super Admin platform actions, tenant lifecycle mutations, and security events.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 transition-colors border border-slate-200 shadow-sm disabled:opacity-50"
          title="Refresh audit logs"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter / Search */}
      <div className="bg-white border border-slate-100 shadow-sm rounded-[2rem] p-4 flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by action, actor, tenant ID..."
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 transition-all"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm text-slate-700 focus:outline-none focus:border-yellow-500 transition-all appearance-none pr-8 cursor-pointer"
        >
          <option value="all">All Actions</option>
          <option value="PLATFORM_CREATE_ORGANISATION">Create Organisation</option>
          <option value="PLATFORM_ACTIVATE_TENANT">Activate Tenant</option>
          <option value="PLATFORM_RESTRICT_TENANT">Restrict Tenant</option>
          <option value="PLATFORM_SUSPEND_TENANT">Suspend Tenant</option>
          <option value="PLATFORM_RESTORE_TENANT">Restore Tenant</option>
          <option value="PLATFORM_CANCEL_TENANT">Cancel Tenant</option>
          <option value="PLATFORM_ARCHIVE_TENANT">Archive Tenant</option>
        </select>
      </div>

      {/* Audit Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-medium">
              <tr>
                <th className="py-4 px-6">Timestamp</th>
                <th className="py-4 px-4">Action</th>
                <th className="py-4 px-4">Tenant / Target</th>
                <th className="py-4 px-4">Actor</th>
                <th className="py-4 px-6">Details / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-slate-300" />
                    Loading audit trail...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-500">
                    No platform audit records found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const afterData = (log.after || {}) as Record<string, unknown>;
                  const reason = log.reason || (afterData.reason as string);

                  return (
                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>

                      <td className="py-4 px-4">
                        <span className="font-mono text-[11px] text-slate-700 font-medium bg-slate-100 px-2.5 py-1 rounded-md">
                          {log.action}
                        </span>
                      </td>

                      <td className="py-4 px-4 font-mono text-slate-600">
                        {log.organisationId || log.entityId}
                      </td>

                      <td className="py-4 px-4 font-mono text-slate-600">
                        {log.actorId}
                      </td>

                      <td className="py-4 px-6 text-slate-600">
                        {reason ? (
                          <span className="text-yellow-600 italic">{reason}</span>
                        ) : (
                          <span className="text-slate-400 font-mono text-[11px] block truncate max-w-sm">
                            {log.before && log.after ? `${JSON.stringify(log.before)} → ${JSON.stringify(log.after)}` : 'System state mutation'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
