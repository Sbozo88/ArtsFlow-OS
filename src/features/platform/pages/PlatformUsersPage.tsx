import React, { useEffect, useState, useMemo } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  AlertTriangle,
  Building2
} from 'lucide-react';
import {
  platformUserService,
  type PlatformUserSummary
} from '../../../services/platformUserService';

export const PlatformUsersPage: React.FC = () => {
  const [users, setUsers] = useState<PlatformUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'super_admin' | 'organisation'>('all');

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await platformUserService.listPlatformUsers();
      setUsers(list);
    } catch (err) {
      setError((err as Error).message || 'Failed to load platform users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    platformUserService
      .listPlatformUsers()
      .then((list) => {
        if (isMounted) {
          setUsers(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError((err as Error).message || 'Failed to load platform users');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const isSuperAdmin = u.platformRole === 'super_admin' || u.legacyRole === 'super_admin';
      if (roleFilter === 'super_admin' && !isSuperAdmin) return false;
      if (roleFilter === 'organisation' && isSuperAdmin) return false;

      const term = search.trim().toLowerCase();
      if (!term) return true;

      return (
        u.email.toLowerCase().includes(term) ||
        u.uid.toLowerCase().includes(term) ||
        (u.displayName && u.displayName.toLowerCase().includes(term)) ||
        u.memberships.some((m) => m.organisationId.toLowerCase().includes(term))
      );
    });
  }, [users, search, roleFilter]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-light text-slate-900 tracking-tight flex items-center gap-3">
            <Users className="w-8 h-8 text-yellow-500" />
            Platform Users & Memberships
          </h1>
          <p className="text-slate-500 mt-2 font-light text-lg">
            Global identity directory and cross-tenant organisation memberships overview.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 transition-colors border border-slate-200 shadow-sm disabled:opacity-50"
          title="Refresh users"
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
            placeholder="Search by email, name, user ID, or organisation..."
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 transition-all"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | 'super_admin' | 'organisation')}
          className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm text-slate-700 focus:outline-none focus:border-yellow-500 transition-all appearance-none pr-8 cursor-pointer"
        >
          <option value="all">All Platform Roles</option>
          <option value="super_admin">Super Admins Only</option>
          <option value="organisation">School/Customer Users Only</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-medium">
              <tr>
                <th className="py-4 px-6">User</th>
                <th className="py-4 px-4">Platform Role</th>
                <th className="py-4 px-4">Organisation Memberships</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-6">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-slate-300" />
                    Loading users...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-500">
                    No users match your criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSuperAdmin = u.platformRole === 'super_admin' || u.legacyRole === 'super_admin';

                  return (
                    <tr key={u.uid} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-medium text-slate-900">{u.displayName || u.email}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                          <span>{u.email}</span>
                          <span className="text-slate-300">•</span>
                          <span className="font-mono text-[11px] text-slate-400">{u.uid}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        {isSuperAdmin ? (
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wide">
                            Super Admin
                          </span>
                        ) : (
                          <span className="text-sm text-slate-400 font-medium">None</span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        {u.memberships.length === 0 ? (
                          <span className="text-sm text-slate-400">No active memberships</span>
                        ) : (
                          <div className="space-y-1.5 flex flex-wrap gap-2">
                            {u.memberships.map((m) => (
                              <div
                                key={m.id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-xs"
                              >
                                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-mono text-slate-600">{m.organisationId}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-indigo-600 font-bold uppercase tracking-wider">
                                  {m.role}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                            u.status === 'disabled'
                              ? 'text-red-700 bg-red-50 border border-red-200'
                              : 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                          }`}
                        >
                          {u.status || 'active'}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-sm text-slate-500">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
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
