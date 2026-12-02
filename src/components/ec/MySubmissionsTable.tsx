import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Calendar, CheckCircle2, Clock, 
  XCircle, ArrowUpDown, ChevronRight, Eye, RefreshCw 
} from 'lucide-react';
import { StudentSubmission, RegistrationWindow, User } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';

interface Props {
  currentUser: User;
  windows: RegistrationWindow[];
  onOpenSubmit: () => void;
}

export const MySubmissionsTable: React.FC<Props> = ({
  currentUser,
  windows,
  onOpenSubmit,
}) => {
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWindow, setSelectedWindow] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Selected submission modal
  const [activeSub, setActiveSub] = useState<StudentSubmission | null>(null);

  const loadData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const params: Record<string, string> = {
        ecId: currentUser.id,
      };
      if (selectedWindow !== 'all') params.windowId = selectedWindow;
      if (selectedStatus !== 'all') params.status = selectedStatus;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const data = await api.getSubmissions(params);
      setSubmissions(data);
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser, selectedWindow, selectedStatus, startDate, endDate]);

  useRealtimeSubscription(
    ['submission:created', 'submission:updated', 'submissions:cleared', 'sync:reconnected'],
    () => {
      loadData(true);
    }
  );

  const filtered = submissions.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.studentName.toLowerCase().includes(q) ||
      s.studentIdNumber.toLowerCase().includes(q) ||
      s.assistanceDescription.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            My Student Submissions
          </h1>
          <p className="text-xs text-slate-500">
            Audit history of student registrations submitted under counselor {currentUser.name}
          </p>
        </div>

        <button
          onClick={onOpenSubmit}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-xs transition-colors self-start sm:self-auto"
        >
          + Submit New Student
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by student name or ID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Registration Window */}
          <div>
            <select
              value={selectedWindow}
              onChange={e => setSelectedWindow(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
            >
              <option value="all">All Registration Windows</option>
              {windows.map(w => (
                <option key={w.id} value={w.id}>{w.name} ({w.academicTerm})</option>
              ))}
            </select>
          </div>

          {/* Verification Status */}
          <div>
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
            >
              <option value="all">All Verification Statuses</option>
              <option value="verified">Verified Only</option>
              <option value="pending">Pending Only</option>
              <option value="rejected">Rejected Only</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Start Date"
            />
          </div>

          {/* End Date */}
          <div>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="End Date"
            />
          </div>
        </div>

        {/* Active Filters Reset */}
        {(selectedWindow !== 'all' || selectedStatus !== 'all' || startDate || endDate || searchQuery) && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-medium">
              Showing {filtered.length} of {submissions.length} submissions matching filters
            </span>
            <button
              onClick={() => {
                setSelectedWindow('all');
                setSelectedStatus('all');
                setStartDate('');
                setEndDate('');
                setSearchQuery('');
              }}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Submissions Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold">Student Name</th>
                <th className="px-4 py-3 font-semibold">Student ID</th>
                <th className="px-4 py-3 font-semibold">Registration Window</th>
                <th className="px-4 py-3 font-semibold">Reg. Date</th>
                <th className="px-4 py-3 font-semibold">Outreach Date</th>
                <th className="px-4 py-3 font-semibold">Channel</th>
                <th className="px-4 py-3 font-semibold">Submission Date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Reviewer Comments</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-slate-400">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-2 text-blue-600" />
                    Loading your submissions...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-slate-500">
                    No student registrations match the selected criteria.
                  </td>
                </tr>
              ) : (
                filtered.map(sub => (
                  <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-900">{sub.studentName}</td>
                    <td className="px-4 py-3.5 font-mono text-slate-600">{sub.studentIdNumber}</td>
                    <td className="px-4 py-3.5 text-slate-600 truncate max-w-[140px]">{sub.registrationWindowName}</td>
                    <td className="px-4 py-3.5 font-mono text-slate-600">{sub.studentRegistrationDate}</td>
                    <td className="px-4 py-3.5 font-mono text-slate-600">{sub.outreachDate}</td>
                    <td className="px-4 py-3.5 text-slate-600">{sub.outreachChannel}</td>
                    <td className="px-4 py-3.5 font-mono text-slate-500">{sub.submissionDate.substring(0, 10)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                        sub.status === 'verified'
                          ? 'bg-emerald-50 text-emerald-700'
                          : sub.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}>
                        {sub.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 truncate max-w-[200px]" title={sub.reviewerComments}>
                      {sub.reviewerComments || 'Pending review'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => setActiveSub(sub)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submission Detail Modal */}
      {activeSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Submission Details</h3>
                <p className="text-xs text-slate-500 font-mono">ID: {activeSub.id}</p>
              </div>
              <button
                onClick={() => setActiveSub(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-slate-500 block">Student Full Name</span>
                  <span className="font-bold text-sm text-slate-900">{activeSub.studentName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Student ID Number</span>
                  <span className="font-mono font-bold text-sm text-slate-900">{activeSub.studentIdNumber}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-slate-500 block">Registration Window</span>
                  <span className="font-medium text-slate-900">{activeSub.registrationWindowName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Verification Status</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                    activeSub.status === 'verified'
                      ? 'bg-emerald-50 text-emerald-700'
                      : activeSub.status === 'rejected'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}>
                    {activeSub.status.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-slate-500 block">Registration Date</span>
                  <span className="font-mono text-slate-900">{activeSub.studentRegistrationDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Outreach Date</span>
                  <span className="font-mono text-slate-900">{activeSub.outreachDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Channel</span>
                  <span className="text-slate-900 font-medium">{activeSub.outreachChannel}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 block mb-1">Assistance Provided</span>
                <p className="p-3 bg-slate-50 rounded border border-slate-200 text-slate-800 leading-relaxed">
                  {activeSub.assistanceDescription}
                </p>
              </div>

              {activeSub.additionalNotes && (
                <div>
                  <span className="text-slate-500 block mb-1">Additional Notes</span>
                  <p className="p-2.5 bg-slate-50 rounded border border-slate-200 text-slate-700">
                    {activeSub.additionalNotes}
                  </p>
                </div>
              )}

              {activeSub.customFieldValues && Object.keys(activeSub.customFieldValues).length > 0 && (
                <div>
                  <span className="text-slate-500 block mb-1">Custom Department Fields</span>
                  <div className="p-2.5 bg-slate-50 rounded border border-slate-200 space-y-1">
                    {Object.entries(activeSub.customFieldValues).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between text-slate-700">
                        <span className="text-slate-500">{k}:</span>
                        <span className="font-medium">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-lg space-y-1">
                <span className="font-bold text-blue-900 block">Recording & Attribution Details</span>
                <div className="text-slate-700">
                  {activeSub.reviewerComments || 'Recorded in department registration log.'}
                </div>
                {activeSub.reviewerName && (
                  <div className="text-[11px] text-blue-800 font-medium pt-1">
                    Recorded by: {activeSub.reviewerName} {activeSub.reviewedAt ? `on ${activeSub.reviewedAt.substring(0, 10)}` : ''}
                  </div>
                )}
              </div>

              {activeSub.isDuplicate && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-[11px]">
                  <strong>Multi-touch Record:</strong> This student was also contacted by other counselors. Primary attribution: <strong>{activeSub.primaryAttributedEcName}</strong> ({activeSub.attributionType}).
                </div>
              )}
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setActiveSub(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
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
