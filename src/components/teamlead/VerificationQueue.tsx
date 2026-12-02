import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, XCircle, AlertTriangle, Search, Filter, 
  MessageSquare, User, Clock, Check, RefreshCw, Eye 
} from 'lucide-react';
import { StudentSubmission, RegistrationWindow, User as UserType } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';

interface Props {
  currentUser: UserType;
  windows: RegistrationWindow[];
  onReviewCompleted?: () => void;
}

export const VerificationQueue: React.FC<Props> = ({
  currentUser,
  windows,
  onReviewCompleted,
}) => {
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedStatus, setSelectedStatus] = useState<'pending' | 'verified' | 'rejected' | 'all'>('pending');
  const [selectedWindow, setSelectedWindow] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals / Actions
  const [verifyingSub, setVerifyingSub] = useState<StudentSubmission | null>(null);
  const [verifyComment, setVerifyComment] = useState('Verified against SIS enrollment records.');
  
  const [rejectingSub, setRejectingSub] = useState<StudentSubmission | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  
  const [inspectingSub, setInspectingSub] = useState<StudentSubmission | null>(null);
  const [actionInProgress, setActionInProgress] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadSubmissions = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const params: Record<string, string> = {};
      if (selectedStatus !== 'all') params.status = selectedStatus;
      if (selectedWindow !== 'all') params.windowId = selectedWindow;
      
      // If team_lead, backend automatically scopes to their team unless admin/leadership
      if (currentUser.role === 'team_lead') {
        params.teamId = currentUser.teamId || '';
      }

      const list = await api.getSubmissions(params);
      setSubmissions(list);
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, [currentUser, selectedStatus, selectedWindow]);

  useRealtimeSubscription(
    ['submission:created', 'submission:updated', 'submissions:cleared', 'sync:reconnected'],
    () => {
      loadSubmissions(true);
    }
  );

  const handleVerify = async () => {
    if (!verifyingSub) return;
    try {
      setActionInProgress(true);
      setModalError(null);
      await api.verifySubmission(verifyingSub.id, verifyComment);
      setVerifyingSub(null);
      await loadSubmissions();
      onReviewCompleted?.();
    } catch (err: any) {
      setModalError(err.message || 'Error verifying submission');
    } finally {
      setActionInProgress(false);
    }
  };

  const handleReject = async () => {
    if (!rejectingSub) return;
    if (!rejectReason.trim()) {
      setModalError('A rejection reason is required so the counselor understands why the submission was excluded.');
      return;
    }
    try {
      setActionInProgress(true);
      setModalError(null);
      await api.rejectSubmission(rejectingSub.id, rejectReason.trim());
      setRejectingSub(null);
      setRejectReason('');
      await loadSubmissions();
      onReviewCompleted?.();
    } catch (err: any) {
      setModalError(err.message || 'Error rejecting submission');
    } finally {
      setActionInProgress(false);
    }
  };

  const filtered = submissions.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.studentName.toLowerCase().includes(q) ||
      s.studentIdNumber.toLowerCase().includes(q) ||
      s.ecName.toLowerCase().includes(q)
    );
  });

  const pendingCount = submissions.filter(s => s.status === 'pending').length;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Submission Verification Queue
          </h1>
          <p className="text-xs text-slate-500">
            Review counselor submissions, audit duplicate records, and authorize official registration credit.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedStatus('pending')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              selectedStatus === 'pending'
                ? 'bg-amber-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Pending Action ({pendingCount})
          </button>
          <button
            onClick={() => setSelectedStatus('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              selectedStatus === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Submissions
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search student name, ID, or counselor..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <select
          value={selectedWindow}
          onChange={e => setSelectedWindow(e.target.value)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="all">All Registration Windows</option>
          {windows.map(w => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>

        <select
          value={selectedStatus}
          onChange={e => setSelectedStatus(e.target.value as any)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="pending">Status: Pending Only</option>
          <option value="verified">Status: Verified</option>
          <option value="rejected">Status: Rejected</option>
          <option value="all">Status: All</option>
        </select>

        <button
          onClick={() => loadSubmissions(false)}
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          title="Refresh queue"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold">Student Name</th>
                <th className="px-4 py-3 font-semibold">Student ID</th>
                <th className="px-4 py-3 font-semibold">Counselor</th>
                <th className="px-4 py-3 font-semibold">Window</th>
                <th className="px-4 py-3 font-semibold">Outreach Details</th>
                <th className="px-4 py-3 font-semibold">Reg. Date</th>
                <th className="px-4 py-3 font-semibold">Duplicate / Attribution</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Review Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-2 text-blue-600" />
                    Loading review queue...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-500">
                    {selectedStatus === 'pending'
                      ? 'No pending submissions in this queue. Great job!'
                      : 'No records match the current filters.'}
                  </td>
                </tr>
              ) : (
                filtered.map(sub => (
                  <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900">{sub.studentName}</td>
                    <td className="px-4 py-3.5 font-mono text-slate-600">{sub.studentIdNumber}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">{sub.ecName}</td>
                    <td className="px-4 py-3.5 text-slate-600 truncate max-w-[120px]">{sub.registrationWindowName}</td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <div>{sub.outreachChannel}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{sub.outreachDate}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-600">{sub.studentRegistrationDate}</td>
                    <td className="px-4 py-3.5">
                      {sub.isDuplicate ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-200">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          Multi-touch Flagged
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-mono">Primary ({sub.attributionType})</span>
                      )}
                    </td>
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
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        onClick={() => setInspectingSub(sub)}
                        className="px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                        title="View Full Assistance Notes"
                      >
                        Inspect
                      </button>

                      {sub.status === 'pending' && (
                        <>
                          <button
                            onClick={() => {
                              setVerifyingSub(sub);
                              setVerifyComment('Verified against SIS enrollment records.');
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded transition-colors"
                          >
                            Verify
                          </button>
                          <button
                            onClick={() => {
                              setRejectingSub(sub);
                              setRejectReason('');
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verify Confirmation Modal */}
      {verifyingSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span>Confirm Registration Verification</span>
            </div>
            <p className="text-xs text-slate-600">
              Verify official registration for <strong>{verifyingSub.studentName}</strong> ({verifyingSub.studentIdNumber}) submitted by <strong>{verifyingSub.ecName}</strong>.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reviewer Audit Comment</label>
              <input
                type="text"
                value={verifyComment}
                onChange={e => setVerifyComment(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            {modalError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium">
                {modalError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setVerifyingSub(null);
                  setModalError(null);
                }}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleVerify}
                disabled={actionInProgress}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
              >
                {actionInProgress ? 'Verifying...' : 'Authorize Verification'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
              <XCircle className="w-5 h-5 text-rose-600" />
              <span>Reject Registration Submission</span>
            </div>
            <p className="text-xs text-slate-600">
              Please specify the audit reason why <strong>{rejectingSub.studentName}</strong> is ineligible for attribution to <strong>{rejectingSub.ecName}</strong>. The counselor will receive this feedback.
            </p>
            {modalError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium">
                {modalError}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Rejection <span className="text-rose-600">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="e.g. Student self-enrolled prior to outreach; no official enrollment found in SIS; duplicate outreach credited to first-touch counselor..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-600"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setRejectingSub(null);
                  setModalError(null);
                }}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionInProgress}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs"
              >
                {actionInProgress ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Detail Modal */}
      {inspectingSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Student Submission Audit Card</h3>
                <p className="text-xs text-slate-500 font-mono">Student ID: {inspectingSub.studentIdNumber}</p>
              </div>
              <button onClick={() => setInspectingSub(null)} className="text-slate-400 hover:text-slate-600 p-1">
                ✕
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-slate-500 block">Student Name</span>
                  <span className="font-bold text-sm text-slate-900">{inspectingSub.studentName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Submitting Counselor</span>
                  <span className="font-bold text-slate-900">{inspectingSub.ecName}</span>
                  <span className="text-slate-400 block text-[11px]">{inspectingSub.teamName}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 block mb-1">Counselor Description of Assistance</span>
                <p className="p-3 bg-slate-50 border border-slate-200 rounded text-slate-800 leading-relaxed">
                  {inspectingSub.assistanceDescription}
                </p>
              </div>

              {inspectingSub.additionalNotes && (
                <div>
                  <span className="text-slate-500 block mb-1">Additional Counselor Notes</span>
                  <p className="p-2.5 bg-slate-50 border border-slate-200 rounded text-slate-700">
                    {inspectingSub.additionalNotes}
                  </p>
                </div>
              )}

              {inspectingSub.isDuplicate && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-900">
                  <div className="font-bold mb-1 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Multi-Touch History Investigation</span>
                  </div>
                  <p className="text-[11px]">
                    This student was contacted by multiple counselors. Initial touch: <strong>{inspectingSub.firstTouchEcName || inspectingSub.ecName}</strong> on {inspectingSub.firstTouchDate || inspectingSub.outreachDate}.
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setInspectingSub(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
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
