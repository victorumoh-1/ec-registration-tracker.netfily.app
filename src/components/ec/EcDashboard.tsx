import React, { useEffect, useState } from 'react';
import { 
  CheckCircle, Clock, XCircle, Users, ArrowUpRight, Plus, 
  Calendar, Award, PhoneCall, TrendingUp 
} from 'lucide-react';
import { User, StudentSubmission, RegistrationWindow, SystemSettings } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';

interface Props {
  currentUser: User;
  onNavigateSubmit: () => void;
  onNavigateHistory: () => void;
  activeWindow: RegistrationWindow | null;
  settings?: SystemSettings | null;
}

export const EcDashboard: React.FC<Props> = ({
  currentUser,
  onNavigateSubmit,
  onNavigateHistory,
  activeWindow,
  settings,
}) => {
  const autoVerify = settings?.autoVerifySubmissions !== false;
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSubmissions = (silent = false) => {
    if (!silent) setLoading(true);
    api.getSubmissions({ ecId: currentUser.id })
      .then(subs => {
        setSubmissions(subs);
        if (!silent) setLoading(false);
      })
      .catch(err => {
        console.error(err);
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadSubmissions(false);
  }, [currentUser]);

  useRealtimeSubscription(
    ['submission:created', 'submission:updated', 'submissions:cleared', 'settings:updated', 'window:updated', 'sync:reconnected'],
    () => {
      loadSubmissions(true);
    }
  );

  const verified = submissions.filter(s => s.status === 'verified');
  const pending = submissions.filter(s => s.status === 'pending');
  const rejected = submissions.filter(s => s.status === 'rejected');

  // Velocity over time (group by registration date or outreach date)
  const timelineMap: Record<string, { date: string; verified: number; total: number }> = {};
  for (const s of submissions) {
    const d = s.outreachDate || s.submissionDate.substring(0, 10);
    if (!timelineMap[d]) {
      timelineMap[d] = { date: d, verified: 0, total: 0 };
    }
    timelineMap[d].total += 1;
    if (s.status === 'verified') timelineMap[d].verified += 1;
  }
  const timelineData = Object.values(timelineMap).sort((a, b) => a.date.localeCompare(b.date));

  // Max value for chart scaling
  const maxVal = Math.max(...timelineData.map(d => d.total), 4);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <span>Counselor Workspace</span>
            <span>·</span>
            <span>{currentUser.teamName || 'Enrollment Counseling'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{currentUser.name}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Assigned Team Lead: <span className="font-semibold text-slate-700">{currentUser.teamLeadName || currentUser.teamName || 'Team Lead'}</span>
            {' · '}
            Active Window: <span className="font-semibold text-slate-700">{activeWindow ? activeWindow.name : 'None active'}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onNavigateHistory}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            View Submission History
          </button>
          <button
            onClick={onNavigateSubmit}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Submit Student Registration</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Submitted</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
            {submissions.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            All-time student claims
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {autoVerify ? 'Recorded Registrations' : 'Verified Registrations'}
            </span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold font-mono text-emerald-700 tabular-nums">
            {verified.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {autoVerify ? 'Recorded immediately upon submission' : 'Official confirmed enrollments'}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-bold font-mono text-amber-600 tabular-nums">
            {pending.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {autoVerify ? 'Auto-recording active' : 'Awaiting Team Lead audit'}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Rejected Submissions</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-3xl font-bold font-mono text-rose-600 tabular-nums">
            {rejected.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Ineligible or prior enrollments
          </div>
        </div>
      </div>

      {/* Registration Performance Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Registration Activity Timeline
            </h3>
            <p className="text-xs text-slate-500">
              Daily counselor outreach & confirmed verified registrations over time
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-emerald-500" />
              <span className="text-slate-600">Verified</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-slate-300" />
              <span className="text-slate-600">Pending / Total</span>
            </div>
          </div>
        </div>

        {timelineData.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            No registration timeline recorded yet. Log your first student registration to see progress.
          </div>
        ) : (
          <div className="h-56 flex items-end gap-3 pt-6 pb-2 border-b border-slate-200">
            {timelineData.map((item, idx) => {
              const totalHeight = Math.max(12, Math.round((item.total / maxVal) * 160));
              const verifiedHeight = Math.round((item.verified / maxVal) * 160);

              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 group relative min-w-[36px]">
                  {/* Tooltip */}
                  <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] rounded px-2 py-1 pointer-events-none whitespace-nowrap z-20">
                    {item.date}: {item.verified} verified / {item.total} total
                  </div>

                  {/* Bar stack */}
                  <div className="w-full max-w-[28px] bg-slate-100 rounded-t overflow-hidden flex flex-col justify-end" style={{ height: `${totalHeight}px` }}>
                    <div 
                      className="w-full bg-slate-300"
                      style={{ height: `${totalHeight - verifiedHeight}px` }}
                    />
                    <div 
                      className="w-full bg-emerald-500"
                      style={{ height: `${verifiedHeight}px` }}
                    />
                  </div>

                  <span className="text-[10px] text-slate-500 font-mono rotate-45 md:rotate-0 mt-1 truncate">
                    {item.date.substring(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Submissions Preview */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Student Registrations</h3>
            <p className="text-xs text-slate-500">Latest outreach records submitted by your account</p>
          </div>
          <button
            onClick={onNavigateHistory}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
          >
            <span>View All ({submissions.length})</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-semibold">Student Name</th>
                <th className="px-4 py-3 font-semibold">Student ID</th>
                <th className="px-4 py-3 font-semibold">Window</th>
                <th className="px-4 py-3 font-semibold">Outreach Channel</th>
                <th className="px-4 py-3 font-semibold">Registration Date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Reviewer Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.slice(0, 5).map(sub => (
                <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-3.5 font-medium text-slate-900">{sub.studentName}</td>
                  <td className="px-4 py-3.5 font-mono text-slate-600">{sub.studentIdNumber}</td>
                  <td className="px-4 py-3.5 text-slate-600 truncate max-w-[140px]">{sub.registrationWindowName}</td>
                  <td className="px-4 py-3.5 text-slate-600">{sub.outreachChannel}</td>
                  <td className="px-4 py-3.5 font-mono text-slate-600">{sub.studentRegistrationDate}</td>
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
                  <td className="px-6 py-3.5 text-slate-500 truncate max-w-[220px]" title={sub.reviewerComments}>
                    {sub.reviewerComments || 'Recorded'}
                  </td>
                </tr>
              ))}
              {submissions.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-400">
                    No submissions recorded yet. Click "Submit Student Registration" to add your first record.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
