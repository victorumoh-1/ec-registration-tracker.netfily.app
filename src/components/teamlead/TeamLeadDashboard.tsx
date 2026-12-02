import React, { useState, useEffect } from 'react';
import { 
  Users, CheckCircle2, Clock, XCircle, ArrowUpRight, 
  Calendar, Award, CheckSquare, Search, RefreshCw 
} from 'lucide-react';
import { User, StudentSubmission, RegistrationWindow, ECPerformanceStat } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';

interface Props {
  currentUser: User;
  windows: RegistrationWindow[];
  onNavigateReviews: () => void;
  onSelectEcProfile: (ecId: string) => void;
}

export const TeamLeadDashboard: React.FC<Props> = ({
  currentUser,
  windows,
  onNavigateReviews,
  onSelectEcProfile,
}) => {
  const [selectedWindow, setSelectedWindow] = useState('all');
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [teamSubmissions, setTeamSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  const teamId = currentUser.teamId;

  const loadTeamData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [allUsers, submissions] = await Promise.all([
        api.getUsers(),
        api.getSubmissions({
          teamId,
          windowId: selectedWindow !== 'all' ? selectedWindow : undefined,
        }),
      ]);

      const members = allUsers.filter(u => u.teamId === teamId && u.role === 'ec');
      setTeamMembers(members);
      setTeamSubmissions(submissions);
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadTeamData();
  }, [currentUser, selectedWindow]);

  useRealtimeSubscription(
    ['submission:created', 'submission:updated', 'submissions:cleared', 'user:updated', 'team:updated', 'sync:reconnected'],
    () => {
      loadTeamData(true);
    }
  );

  const verified = teamSubmissions.filter(s => s.status === 'verified');
  const pending = teamSubmissions.filter(s => s.status === 'pending');
  const rejected = teamSubmissions.filter(s => s.status === 'rejected');

  // Individual EC stats within this team
  const memberStats = teamMembers.map(ec => {
    const ecSubs = teamSubmissions.filter(s => s.ecId === ec.id);
    const ecVerified = ecSubs.filter(s => s.status === 'verified').length;
    const ecPending = ecSubs.filter(s => s.status === 'pending').length;
    const ecRejected = ecSubs.filter(s => s.status === 'rejected').length;

    const conversionRate = ec.eligibleStudentsBaseline > 0
      ? Number(((ecVerified / ec.eligibleStudentsBaseline) * 100).toFixed(1))
      : undefined;

    return {
      ec,
      total: ecSubs.length,
      verified: ecVerified,
      pending: ecPending,
      rejected: ecRejected,
      conversionRate,
    };
  }).sort((a, b) => b.verified - a.verified);

  const avgPerEc = teamMembers.length > 0
    ? (verified.length / teamMembers.length).toFixed(1)
    : '0';

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Team Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <span>Team Lead Oversight</span>
            <span>·</span>
            <span>{currentUser.teamName || 'Assigned Department Team'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {currentUser.teamName || 'Team Performance'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Team Lead: <span className="font-semibold text-slate-700">{currentUser.name}</span>
            {' · '}
            Active Counselors: <span className="font-semibold text-slate-700">{teamMembers.length} ECs</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Window Filter */}
          <select
            value={selectedWindow}
            onChange={e => setSelectedWindow(e.target.value)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Registration Windows</option>
            {windows.map(w => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>

          <button
            onClick={onNavigateReviews}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <CheckSquare className="w-4 h-4" />
            <span>Review Queue ({pending.length})</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Team Verified</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold font-mono text-emerald-700 tabular-nums">
            {verified.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Official confirmed registrations
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Audit</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-bold font-mono text-amber-600 tabular-nums">
            {pending.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Submissions requiring review
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Registrations / EC</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-3xl font-bold font-mono text-blue-800 tabular-nums">
            {avgPerEc}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Across {teamMembers.length} active counselors
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Submissions</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
            {teamSubmissions.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {rejected.length} rejected / audit excluded
          </div>
        </div>
      </div>

      {/* Team Member Contributions Breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Counselor Roster & Attribution Performance</h3>
            <p className="text-xs text-slate-500">Individual counselor registration contributions within this team</p>
          </div>
          <span className="text-xs font-medium text-slate-500">{teamMembers.length} Counselors</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-semibold">Counselor Name</th>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold text-right">Verified Registrations</th>
                <th className="px-4 py-3 font-semibold text-right">Pending</th>
                <th className="px-4 py-3 font-semibold text-right">Rejected</th>
                <th className="px-4 py-3 font-semibold text-right">Total Submissions</th>
                <th className="px-4 py-3 font-semibold text-right">Team Share %</th>
                <th className="px-4 py-3 font-semibold text-right">Conversion Rate</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {memberStats.map(({ ec, total, verified: mVerified, pending: mPending, rejected: mRejected, conversionRate }) => {
                const teamSharePct = verified.length > 0
                  ? ((mVerified / verified.length) * 100).toFixed(1)
                  : '0.0';

                return (
                  <tr key={ec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-900">
                      <button
                        onClick={() => onSelectEcProfile(ec.id)}
                        className="text-blue-600 hover:text-blue-800 hover:underline text-left"
                      >
                        {ec.name}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500">{ec.title}</td>
                    <td className="px-4 py-3.5 font-mono font-bold text-emerald-700 text-right tabular-nums">
                      {mVerified}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-amber-600 text-right tabular-nums">
                      {mPending}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-rose-600 text-right tabular-nums">
                      {mRejected}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-700 text-right tabular-nums">
                      {total}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-slate-900 text-right tabular-nums">
                      {teamSharePct}%
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-700 text-right tabular-nums">
                      {conversionRate !== undefined ? `${conversionRate}%` : 'N/A'}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        onClick={() => onSelectEcProfile(ec.id)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                      >
                        Profile
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
