import React, { useEffect, useState } from 'react';
import { X, UserCheck, Calendar, Phone, Mail, Award, Clock, AlertCircle, FileText } from 'lucide-react';
import { User, StudentSubmission } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';

interface Props {
  ecId: string | null;
  onClose: () => void;
  activeWindowId?: string;
}

export const EcProfileModal: React.FC<Props> = ({ ecId, onClose, activeWindowId }) => {
  const [counselor, setCounselor] = useState<User | null>(null);
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(false);

  const loadProfile = (silent = false) => {
    if (!ecId) return;
    if (!silent) setLoading(true);
    Promise.all([
      api.getUsers().then(users => users.find(u => u.id === ecId) || null),
      api.getSubmissions({ ecId, windowId: activeWindowId && activeWindowId !== 'all' ? activeWindowId : undefined }),
    ]).then(([u, subs]) => {
      setCounselor(u);
      setSubmissions(subs);
      if (!silent) setLoading(false);
    }).catch(err => {
      console.error(err);
      if (!silent) setLoading(false);
    });
  };

  useEffect(() => {
    loadProfile(false);
  }, [ecId, activeWindowId]);

  useRealtimeSubscription(
    ['submission:created', 'submission:updated', 'submissions:cleared', 'user:updated', 'sync:reconnected'],
    () => {
      if (ecId) loadProfile(true);
    }
  );

  if (!ecId) return null;

  const verifiedSubs = submissions.filter(s => s.status === 'verified');
  const pendingSubs = submissions.filter(s => s.status === 'pending');
  const rejectedSubs = submissions.filter(s => s.status === 'rejected');

  // Channel breakdown
  const channelCounts: Record<string, number> = {};
  for (const s of submissions) {
    channelCounts[s.outreachChannel] = (channelCounts[s.outreachChannel] || 0) + 1;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center font-bold text-sm text-white">
              {counselor?.name.split(' ').map(n => n[0]).join('') || 'EC'}
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">{counselor?.name || 'Counselor Profile'}</h2>
              <p className="text-xs text-slate-300">
                {counselor?.title} · {counselor?.teamName} · Lead: {counselor?.teamLeadName}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1 rounded-md">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {loading ? (
            <div className="py-16 text-center text-slate-500 text-sm">Loading counselor performance record...</div>
          ) : (
            <>
              {/* Stat Strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <span className="text-xs text-slate-500 font-medium block">Verified Registrations</span>
                  <span className="text-2xl font-bold font-mono text-emerald-700">{verifiedSubs.length}</span>
                  <span className="text-[11px] text-slate-400 block mt-1">Official verified credit</span>
                </div>

                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <span className="text-xs text-slate-500 font-medium block">Pending Review</span>
                  <span className="text-2xl font-bold font-mono text-amber-600">{pendingSubs.length}</span>
                  <span className="text-[11px] text-slate-400 block mt-1">In Team Lead review</span>
                </div>

                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <span className="text-xs text-slate-500 font-medium block">Rejected / Ineligible</span>
                  <span className="text-2xl font-bold font-mono text-rose-600">{rejectedSubs.length}</span>
                  <span className="text-[11px] text-slate-400 block mt-1">Audit exclusions</span>
                </div>

                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <span className="text-xs text-slate-500 font-medium block">Caseload Conversion</span>
                  <span className="text-2xl font-bold font-mono text-blue-700">
                    {counselor && counselor.eligibleStudentsBaseline > 0
                      ? `${((verifiedSubs.length / counselor.eligibleStudentsBaseline) * 100).toFixed(1)}%`
                      : 'N/A'}
                  </span>
                  <span className="text-[11px] text-slate-400 block mt-1">
                    Baseline: {counselor?.eligibleStudentsBaseline || 0} students
                  </span>
                </div>
              </div>

              {/* Outreach Channel Breakdown */}
              <div className="bg-white p-4 rounded-lg border border-slate-200">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Outreach Channel Velocity</h4>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {['Phone Call', 'Email', 'Text Message', 'Virtual Meeting', 'In-Person'].map(ch => {
                    const count = channelCounts[ch] || 0;
                    return (
                      <div key={ch} className="p-3 bg-slate-50 rounded-md border border-slate-200 text-center">
                        <span className="text-xs text-slate-600 block truncate">{ch}</span>
                        <span className="text-lg font-bold font-mono text-slate-900 mt-1 block">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submitted Students Table */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center justify-between">
                  <span>Student Submissions Roster ({submissions.length})</span>
                  <span className="text-slate-500 font-normal normal-case text-xs">Sorted by submission date</span>
                </h4>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">Student Name</th>
                        <th className="px-3 py-2.5 font-semibold">Student ID</th>
                        <th className="px-3 py-2.5 font-semibold">Window</th>
                        <th className="px-3 py-2.5 font-semibold">Outreach</th>
                        <th className="px-3 py-2.5 font-semibold">Channel</th>
                        <th className="px-3 py-2.5 font-semibold">Status</th>
                        <th className="px-3 py-2.5 font-semibold">Reviewer Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {submissions.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                            No student submissions found for this period.
                          </td>
                        </tr>
                      ) : (
                        submissions.map(sub => (
                          <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-3 py-2.5 font-medium text-slate-900">{sub.studentName}</td>
                            <td className="px-3 py-2.5 font-mono text-slate-600">{sub.studentIdNumber}</td>
                            <td className="px-3 py-2.5 text-slate-600 truncate max-w-[120px]">{sub.registrationWindowName}</td>
                            <td className="px-3 py-2.5 font-mono text-slate-600">{sub.outreachDate}</td>
                            <td className="px-3 py-2.5 text-slate-600">{sub.outreachChannel}</td>
                            <td className="px-3 py-2.5">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
                                sub.status === 'verified'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : sub.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}>
                                {sub.status.toUpperCase()}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-slate-500 truncate max-w-[200px]" title={sub.reviewerComments}>
                              {sub.reviewerComments || '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
};
