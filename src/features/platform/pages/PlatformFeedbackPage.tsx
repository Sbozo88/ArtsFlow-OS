import React, { useEffect, useState, useMemo } from 'react';
import {
  MessageSquare,
  Search,
  Star,
  RefreshCw,
  AlertCircle,
  User,
  Mail
} from 'lucide-react';
import { feedbackService } from '../../../services/feedbackService';
import { useAuth } from '../../../contexts/AuthContext';
import type { CustomerFeedbackRecord, CustomerFeedbackStatus } from '../../../types';

export const PlatformFeedbackPage: React.FC = () => {
  const { authUser } = useAuth();
  const [feedback, setFeedback] = useState<CustomerFeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [ratingFilter, setRatingFilter] = useState<string>('all');

  const [selectedItem, setSelectedItem] = useState<CustomerFeedbackRecord | null>(null);
  const [internalNotes, setInternalNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  const loadFeedback = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await feedbackService.listAllFeedback();
      setFeedback(data);
    } catch (err) {
      setError((err as Error).message || 'Failed to load customer feedback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  const filteredItems = useMemo(() => {
    return feedback.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (ratingFilter !== 'all' && item.rating !== Number(ratingFilter)) return false;

      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        item.organisationName.toLowerCase().includes(q) ||
        item.comment.toLowerCase().includes(q) ||
        (item.submittedByName && item.submittedByName.toLowerCase().includes(q)) ||
        (item.improvements && item.improvements.toLowerCase().includes(q))
      );
    });
  }, [feedback, statusFilter, categoryFilter, ratingFilter, search]);

  const handleUpdateStatus = async (status: CustomerFeedbackStatus) => {
    if (!selectedItem || !authUser) return;
    setSavingStatus(true);
    try {
      await feedbackService.updateFeedbackStatus(authUser.uid, selectedItem.id, status, internalNotes);
      setSelectedItem((prev) => (prev ? { ...prev, status, internalNotes } : null));
      await loadFeedback();
    } catch (err) {
      setError((err as Error).message || 'Failed to update feedback status');
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-light text-slate-900 tracking-tight flex items-center gap-3">
            <MessageSquare className="w-8 h-8 text-yellow-500" />
            Platform Support & Feedback
          </h1>
          <p className="text-slate-500 mt-2 font-light text-lg">
            Structured operational feedback, bug reports, and ratings from Founding Partners.
          </p>
        </div>
        <button
          type="button"
          onClick={loadFeedback}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 transition-colors border border-slate-200 shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-100 shadow-sm rounded-[2rem] p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative flex-1 w-full max-w-md">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3" />
          <input
            type="text"
            placeholder="Search by school, comment, submitter..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm text-slate-700 focus:outline-none focus:border-yellow-500 transition-all appearance-none pr-8 cursor-pointer relative"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="reviewed">Reviewed</option>
            <option value="planned">Planned</option>
            <option value="resolved">Resolved</option>
            <option value="declined">Declined</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm text-slate-700 focus:outline-none focus:border-yellow-500 transition-all appearance-none pr-8 cursor-pointer"
          >
            <option value="all">All Categories</option>
            <option value="music">Music</option>
            <option value="dance">Dance</option>
            <option value="learners">Learners</option>
            <option value="attendance">Attendance</option>
            <option value="finance">Finance</option>
            <option value="events">Events</option>
            <option value="parent_portal">Parent Portal</option>
            <option value="bug">Bug</option>
            <option value="missing_feature">Missing Feature</option>
          </select>

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm text-slate-700 focus:outline-none focus:border-yellow-500 transition-all appearance-none pr-8 cursor-pointer"
          >
            <option value="all">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
        </div>
      </div>

      {/* Main Grid: List + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table / List */}
        <div className="lg:col-span-2 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-medium">
                <tr>
                  <th className="py-4 px-6">Organisation</th>
                  <th className="py-4 px-4">Category</th>
                  <th className="py-4 px-4">Rating</th>
                  <th className="py-4 px-4">Comment Preview</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-500">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-3 text-slate-300" />
                      Loading pilot feedback...
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-500">
                      No feedback matches the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => {
                        setSelectedItem(item);
                        setInternalNotes(item.internalNotes || '');
                      }}
                      className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                        selectedItem?.id === item.id ? 'bg-yellow-50/50' : ''
                      }`}
                    >
                      <td className="py-4 px-6 font-medium text-slate-900 truncate max-w-[160px]">
                        {item.organisationName}
                      </td>
                      <td className="py-4 px-4 capitalize text-slate-600">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 text-[11px] font-medium text-slate-600">
                          {item.category.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 text-yellow-500">
                          <Star className="w-4 h-4 fill-yellow-500" />
                          <span className="font-semibold text-slate-700">{item.rating}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 truncate max-w-[180px] text-slate-500">
                        {item.comment}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                            item.status === 'resolved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : item.status === 'planned'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : item.status === 'reviewed'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : item.status === 'declined'
                              ? 'bg-slate-100 text-slate-700 border-slate-200'
                              : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                          }`}
                        >
                          {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right text-slate-500 text-xs whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Feedback Details Panel */}
        <div className="bg-white border border-slate-100 rounded-[2.5rem] p-6 sm:p-8 shadow-sm flex flex-col min-h-[500px]">
          {selectedItem ? (
            <div className="flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-medium text-slate-900 text-lg leading-tight">{selectedItem.organisationName}</h3>
                  <div className="text-sm text-slate-500 flex items-center gap-2 mt-2 flex-wrap">
                    <span className="flex items-center gap-1"><User className="w-4 h-4" />{selectedItem.submittedByName || 'Staff Member'}</span>
                    {selectedItem.submittedByEmail && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="flex items-center gap-1"><Mail className="w-4 h-4" />{selectedItem.submittedByEmail}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bg-yellow-50 px-3 py-1.5 rounded-xl text-yellow-600 font-semibold text-sm">
                  <Star className="w-4 h-4 fill-yellow-500" />
                  <span>{selectedItem.rating}</span>
                </div>
              </div>

              <div className="space-y-6 text-sm flex-1 overflow-y-auto pr-2">
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-slate-500 font-medium">Category</span>
                    <div className="mt-1 font-medium text-slate-900 capitalize">
                      {selectedItem.category.replace(/_/g, ' ')}
                    </div>
                  </div>
                  <div className="w-px h-8 bg-slate-100"></div>
                  <div>
                    <span className="text-slate-500 font-medium">Submitted</span>
                    <div className="mt-1 text-slate-700">
                      {new Date(selectedItem.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="p-5 bg-slate-50 rounded-[1.5rem] border border-slate-100 space-y-2">
                  <div className="font-medium text-slate-900 flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-white shadow-sm flex items-center justify-center text-emerald-500">
                      <MessageSquare className="w-3.5 h-3.5" />
                    </div>
                    What worked well
                  </div>
                  <p className="text-slate-600 leading-relaxed pl-8">{selectedItem.comment}</p>
                </div>

                {selectedItem.improvements && (
                  <div className="p-5 bg-slate-50 rounded-[1.5rem] border border-slate-100 space-y-2">
                    <div className="font-medium text-slate-900 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-white shadow-sm flex items-center justify-center text-amber-500">
                        <Star className="w-3.5 h-3.5" />
                      </div>
                      Suggested Improvements
                    </div>
                    <p className="text-slate-600 leading-relaxed pl-8">{selectedItem.improvements}</p>
                  </div>
                )}

                {/* Status Update & Notes */}
                <div className="pt-6 border-t border-slate-100 space-y-4">
                  <div className="font-medium text-slate-900">Founder Action & Notes</div>

                  <div className="flex flex-wrap gap-2">
                    {(['reviewed', 'planned', 'resolved', 'declined'] as CustomerFeedbackStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleUpdateStatus(st)}
                        disabled={savingStatus}
                        className={`px-4 py-2 rounded-full font-medium text-xs capitalize transition-all ${
                          selectedItem.status === st
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={4}
                    placeholder="Internal review notes or action plan..."
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-[1.5rem] text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 transition-all resize-none"
                  />

                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(selectedItem.status)}
                    disabled={savingStatus}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-full transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    {savingStatus ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      'Save Internal Note'
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-300">
                <MessageSquare className="w-8 h-8" />
              </div>
              <p className="text-sm">Select a feedback record to view details<br/>and take founder action.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
