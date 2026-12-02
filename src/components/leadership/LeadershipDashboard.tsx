import React, { useState, useEffect } from 'react';
import { 
  Users, CheckCircle2, Clock, XCircle, Award, 
  BarChart2, Filter, RotateCcw, Search, ChevronRight, 
  ArrowUpDown, ExternalLink, Calendar, HelpCircle, Layers, TrendingUp, Edit2
} from 'lucide-react';
import { 
  User, Team, RegistrationWindow, ECPerformanceStat, 
  TeamPerformanceStat, SystemSettings 
} from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';
import { EditTeamModal } from '../common/EditTeamModal.tsx';

interface Props {
  windows: RegistrationWindow[];
  teams: Team[];
  users: User[];
  settings?: SystemSettings | null;
  onSelectEcProfile: (ecId: string) => void;
  onOpenCalcHelp: () => void;
  onTeamsUpdated?: () => void;
}

export const LeadershipDashboard: React.FC<Props> = ({
  windows,
  teams,
  users,
  settings,
  onSelectEcProfile,
  onOpenCalcHelp,
  onTeamsUpdated,
}) => {
  // Global Filters
  const [selectedWindowId, setSelectedWindowId] = useState<string>('all');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('all');
  const [selectedEcId, setSelectedEcId] = useState<string>('all');
  const [selectedChannel, setSelectedChannel] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [ecSearchQuery, setEcSearchQuery] = useState<string>('');

  // Sorting
  const [sortField, setSortField] = useState<keyof ECPerformanceStat>('verifiedCount');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Edit Team Modal
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);

  // Analytics data state
  const [analytics, setAnalytics] = useState<{
    summary: {
      totalVerified: number;
      totalSubmissions: number;
      totalPending: number;
      totalRejected: number;
      activeEcsCount: number;
      activeTeamsCount: number;
      avgRegistrationsPerActiveEc: number;
      departmentAttributionRate: number;
    };
    ecRankings: ECPerformanceStat[];
    teamPerformance: TeamPerformanceStat[];
    trendsByDate: Array<{ date: string; verified: number; submissions: number }>;
    channelDistribution: Array<{ channel: string; count: number; percentage: number }>;
  } | null>(null);

  const [loading, setLoading] = useState(true);

  const loadAnalytics = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const params: Record<string, string> = {};
      if (selectedWindowId !== 'all') params.windowId = selectedWindowId;
      if (selectedTeamId !== 'all') params.teamId = selectedTeamId;
      if (selectedEcId !== 'all') params.ecId = selectedEcId;
      if (selectedChannel !== 'all') params.channel = selectedChannel;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const data = await api.getLeadershipAnalytics(params);
      setAnalytics(data);
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [selectedWindowId, selectedTeamId, selectedEcId, selectedChannel, startDate, endDate]);

  useRealtimeSubscription(
    [
      'submission:created',
      'submission:updated',
      'submissions:cleared',
      'user:updated',
      'team:updated',
      'window:updated',
      'settings:updated',
      'sync:reconnected',
    ],
    () => {
      loadAnalytics(true);
    }
  );

  const handleResetFilters = () => {
    setSelectedWindowId('all');
    setSelectedTeamId('all');
    setSelectedEcId('all');
    setSelectedChannel('all');
    setStartDate('');
    setEndDate('');
    setEcSearchQuery('');
  };

  const handleSort = (field: keyof ECPerformanceStat) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Approved active counselors (filtered to selected team if a team is chosen)
  const approvedCounselors = users.filter(
    u => u.role === 'ec' && u.status === 'active' && (selectedTeamId === 'all' || u.teamId === selectedTeamId)
  );
  const channelOptions = settings?.outreachChannels?.length
    ? settings.outreachChannels
    : ['Phone Call', 'Email', 'Text Message', 'Virtual Meeting', 'In-Person', 'Other'];
  const showConversionRates = settings?.showConversionRates !== false;
  const showChannelBreakdown = settings?.showChannelBreakdown !== false;
  const autoVerify = settings?.autoVerifySubmissions !== false;
  const selectedTeamObj = teams.find(t => t.id === selectedTeamId);

  // EC list sorted and filtered
  const rawRankings = analytics?.ecRankings || [];
  const filteredRankings = rawRankings.filter(ec => {
    if (selectedTeamId !== 'all' && ec.teamId !== selectedTeamId) return false;
    if (!ecSearchQuery.trim()) return true;
    const q = ecSearchQuery.toLowerCase();
    return ec.ecName.toLowerCase().includes(q) || ec.teamName.toLowerCase().includes(q) || ec.teamLeadName.toLowerCase().includes(q);
  });

  const sortedRankings = [...filteredRankings].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];
    if (aVal === undefined) aVal = '';
    if (bVal === undefined) bVal = '';

    if (typeof aVal === 'string') {
      return sortDirection === 'asc' 
        ? (aVal as string).localeCompare(bVal as string)
        : (bVal as string).localeCompare(aVal as string);
    }
    return sortDirection === 'asc'
      ? (aVal as number) - (bVal as number)
      : (bVal as number) - (aVal as number);
  });

  const maxTrendTotal = Math.max(...(analytics?.trendsByDate.map(t => t.submissions) || [1]), 5);
  const maxTeamVerified = Math.max(...(analytics?.teamPerformance.map(t => t.verifiedCount) || [1]), 5);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Executive Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <span>Executive Analytics & Intelligence</span>
            <span>·</span>
            <span>{settings?.departmentName || 'Enrollment Counseling Leadership'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {selectedTeamObj
              ? `${selectedTeamObj.name} — Registration Performance`
              : 'Department Registration Performance & Attribution'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {selectedTeamObj
              ? `Filtered view for ${selectedTeamObj.name} (Lead: ${selectedTeamObj.teamLeadName || selectedTeamObj.name})`
              : 'Real-time audit of student registrations, team share, counselor attribution, and block velocity.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenCalcHelp}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
            <span>Calculation Guide</span>
          </button>
        </div>
      </div>

      {/* Team View Switcher Bar (Quick Select Each Team Manager Wants to See) */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mr-1">
            Select Team View:
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedTeamId('all');
              setSelectedEcId('all');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              selectedTeamId === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Teams
          </button>
          {teams.filter(t => t.active).map(team => (
            <button
              key={team.id}
              type="button"
              onClick={() => {
                setSelectedTeamId(team.id);
                setSelectedEcId('all');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedTeamId === team.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {team.name}
            </button>
          ))}
        </div>
        {selectedTeamObj && (
          <span className="text-[11px] font-medium text-blue-700">
            Showing metrics & counselors for <strong>{selectedTeamObj.name}</strong>
          </span>
        )}
      </div>

      {/* Global Filter Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Global Performance Filters
            </h3>
          </div>
          <button
            onClick={handleResetFilters}
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Registration Window */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Registration Window</label>
            <select
              value={selectedWindowId}
              onChange={e => setSelectedWindowId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Blocks</option>
              {windows.map(w => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>

          {/* Team Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Department Team</label>
            <select
              value={selectedTeamId}
              onChange={e => {
                setSelectedTeamId(e.target.value);
                setSelectedEcId('all');
              }}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Teams</option>
              {teams.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Individual EC */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Individual Counselor</label>
            <select
              value={selectedEcId}
              onChange={e => setSelectedEcId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">
                {approvedCounselors.length === 0 ? 'No approved counselors yet' : 'All Counselors'}
              </option>
              {approvedCounselors.map(ec => (
                <option key={ec.id} value={ec.id}>{ec.name}</option>
              ))}
            </select>
          </div>

          {/* Outreach Channel */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Outreach Channel</label>
            <select
              value={selectedChannel}
              onChange={e => setSelectedChannel(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Channels</option>
              {channelOptions.map(ch => (
                <option key={ch} value={ch}>{ch}</option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Summary KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* Recorded Registrations */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs col-span-2 md:col-span-1 lg:col-span-2 bg-gradient-to-br from-white to-blue-50/40">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              {autoVerify ? 'Recorded Registrations' : 'Verified Registrations'}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-emerald-700 tabular-nums">
            {analytics?.summary.totalVerified ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {autoVerify
              ? 'Directly recorded upon EC submission'
              : 'Official confirmed institutional registrations'}
          </div>
        </div>

        {/* Total EC Submissions */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Total Submissions</span>
            <Award className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {analytics?.summary.totalSubmissions ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Total outreach records
          </div>
        </div>

        {/* Pending Submissions */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              {autoVerify ? 'Direct Mode' : 'Pending Audit'}
            </span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-600 tabular-nums">
            {analytics?.summary.totalPending ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {autoVerify ? 'Auto-recorded on submit' : 'Awaiting verification'}
          </div>
        </div>

        {/* Active ECs */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Active ECs</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {analytics?.summary.activeEcsCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {selectedTeamObj ? `On ${selectedTeamObj.name}` : 'Approved counselors'}
          </div>
        </div>

        {/* Department Teams */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Teams</span>
            <Layers className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {analytics?.summary.activeTeamsCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Department units
          </div>
        </div>

        {/* Avg Regs per Active EC */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Avg / Active EC</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-blue-800 tabular-nums">
            {analytics?.summary.avgRegistrationsPerActiveEc ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Avg registrations
          </div>
        </div>
      </div>

      {/* Team Performance Grid & Charts */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">Team Performance & Contribution Share</h3>
            <p className="text-xs text-slate-500">
              Select any team card below to filter the dashboard to that team, or click Edit to rename the team.
            </p>
          </div>
          {selectedTeamId !== 'all' && (
            <button
              onClick={() => {
                setSelectedTeamId('all');
                setSelectedEcId('all');
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Show All Teams (Currently: {selectedTeamObj?.name})
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {analytics?.teamPerformance.map(team => {
            const isSelected = selectedTeamId === team.teamId;
            return (
              <div
                key={team.teamId}
                onClick={() => {
                  setSelectedTeamId(isSelected ? 'all' : team.teamId);
                  setSelectedEcId('all');
                }}
                className={`p-5 rounded-xl border transition-all cursor-pointer bg-white ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate max-w-[140px]">
                    Lead: {team.teamLeadName || team.teamName}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const fullTeam = teams.find(t => t.id === team.teamId);
                        if (fullTeam) setEditingTeam(fullTeam);
                      }}
                      title="Edit team name or lead"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 transition-colors"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                      <span>Edit</span>
                    </button>
                    <span className="text-[10px] font-semibold text-blue-600 hover:underline">
                      {isSelected ? 'Viewing' : 'Select Team'}
                    </span>
                  </div>
                </div>
                <h4 className="text-sm font-bold text-slate-900 truncate mb-3" title={team.teamName}>
                  {team.teamName}
                </h4>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Registrations:</span>
                    <span className="font-bold font-mono text-emerald-700 text-sm tabular-nums">
                      {team.verifiedCount}
                    </span>
                  </div>

                  {/* Progress bar of max */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${team.verifiedCount > 0 ? Math.min(100, (team.verifiedCount / maxTeamVerified) * 100) : 0}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">Avg / Counselor</span>
                      <span className="font-mono font-bold text-slate-800">{team.avgRegistrationsPerEc}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Dept. Share</span>
                      <span className="font-mono font-bold text-blue-800">{team.teamContributionPct}%</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Registration Trends Chart (Daily Velocity & Channel Share) */}
      <div className={`grid grid-cols-1 ${showChannelBreakdown ? 'lg:grid-cols-3' : ''} gap-6`}>
        {/* Daily Velocity Chart */}
        <div className={`${showChannelBreakdown ? 'lg:col-span-2' : ''} bg-white rounded-xl border border-slate-200 p-6 shadow-xs`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Registration Activity Trends Over Time</h3>
              <p className="text-xs text-slate-500">Daily recorded registrations vs. total outreach activity</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-emerald-500" />
                <span className="text-slate-600">{autoVerify ? 'Recorded' : 'Verified'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-slate-200" />
                <span className="text-slate-600">Total Submissions</span>
              </div>
            </div>
          </div>

          {!analytics || analytics.trendsByDate.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              No registration activity recorded yet for the selected filters.
            </div>
          ) : (
            <div className="h-52 flex items-end gap-2 pt-6 pb-2 border-b border-slate-200">
              {analytics.trendsByDate.map((item, idx) => {
                const totalHeight = Math.max(8, Math.round((item.submissions / maxTrendTotal) * 160));
                const verifiedHeight = Math.round((item.verified / maxTrendTotal) * 160);

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative min-w-[28px]">
                    <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] rounded px-2 py-1 pointer-events-none whitespace-nowrap z-20">
                      {item.date}: {item.verified} recorded / {item.submissions} submissions
                    </div>

                    <div className="w-full max-w-[20px] bg-slate-100 rounded-t overflow-hidden flex flex-col justify-end" style={{ height: `${totalHeight}px` }}>
                      <div className="w-full bg-slate-200" style={{ height: `${totalHeight - verifiedHeight}px` }} />
                      <div className="w-full bg-emerald-500" style={{ height: `${verifiedHeight}px` }} />
                    </div>

                    <span className="text-[9px] text-slate-400 font-mono rotate-45 mt-1 truncate">
                      {item.date.substring(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Channel Distribution */}
        {showChannelBreakdown && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">Outreach Channel Share</h3>
              <p className="text-xs text-slate-500 mb-4">Methods used to engage registering students</p>

              {!analytics || analytics.channelDistribution.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No outreach channel data recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {analytics.channelDistribution.map(ch => (
                    <div key={ch.channel} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{ch.channel}</span>
                        <span className="font-mono text-slate-500 font-semibold">{ch.percentage}% ({ch.count})</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${ch.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400">
              Channel distribution tracks all registered student outreach touchpoints.
            </div>
          </div>
        )}
      </div>

      {/* Individual EC Performance Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Individual Counselor Registration Rankings
            </h3>
            <p className="text-xs text-slate-500">
              Populated automatically when Enrollment Counselors are approved and submit registrations.
            </p>
          </div>

          {/* Search Table */}
          <div className="relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search counselor, team, or lead..."
              value={ecSearchQuery}
              onChange={e => setEcSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th 
                  onClick={() => handleSort('rank')}
                  className="px-5 py-3 font-semibold cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>Rank</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('ecName')}
                  className="px-5 py-3 font-semibold cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>Counselor Name</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th className="px-4 py-3 font-semibold">Team & Lead</th>
                <th 
                  onClick={() => handleSort('verifiedCount')}
                  className="px-4 py-3 font-semibold text-right cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>{autoVerify ? 'Registrations' : 'Verified Reg.'}</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('pendingCount')}
                  className="px-4 py-3 font-semibold text-right cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Pending</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('rejectedCount')}
                  className="px-4 py-3 font-semibold text-right cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Rejected</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('contributionPct')}
                  className="px-4 py-3 font-semibold text-right cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Contribution %</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                {showConversionRates && (
                  <th 
                    onClick={() => handleSort('conversionRate')}
                    className="px-4 py-3 font-semibold text-right cursor-pointer hover:text-slate-900 select-none"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Conversion Rate</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                )}
                <th className="px-5 py-3 font-semibold text-right">Last Submission</th>
                <th className="px-4 py-3 font-semibold text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={showConversionRates ? 10 : 9} className="px-6 py-12 text-center text-slate-400">
                    Loading counselor performance data...
                  </td>
                </tr>
              ) : sortedRankings.length === 0 ? (
                <tr>
                  <td colSpan={showConversionRates ? 10 : 9} className="px-6 py-12 text-center text-slate-500">
                    {users.filter(u => u.role === 'ec' && u.status === 'active').length === 0
                      ? 'No Enrollment Counselors have been approved yet. Counselors will appear here once their account access is granted.'
                      : 'No counselor records match the current filters.'}
                  </td>
                </tr>
              ) : (
                sortedRankings.map(ec => (
                  <tr key={ec.ecId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-500">
                      #{ec.rank}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      <button
                        onClick={() => onSelectEcProfile(ec.ecId)}
                        className="text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1.5 text-left"
                      >
                        <span>{ec.ecName}</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <div>{ec.teamName}</div>
                      <div className="text-[10px] text-slate-400">Lead: {ec.teamLeadName}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-emerald-700 text-right text-sm tabular-nums">
                      {ec.verifiedCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-amber-600 text-right tabular-nums">
                      {ec.pendingCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-rose-600 text-right tabular-nums">
                      {ec.rejectedCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-900 text-right tabular-nums">
                      {ec.contributionPct}%
                    </td>
                    {showConversionRates && (
                      <td className="px-4 py-3.5 font-mono text-slate-700 text-right tabular-nums">
                        {ec.conversionRate !== undefined ? `${ec.conversionRate}%` : 'N/A'}
                      </td>
                    )}
                    <td className="px-5 py-3.5 font-mono text-slate-500 text-right">
                      {ec.lastSubmissionDate ? ec.lastSubmissionDate.substring(0, 10) : 'None'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => onSelectEcProfile(ec.ecId)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                      >
                        Audit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Team Name & Lead Modal */}
      <EditTeamModal
        team={editingTeam}
        users={users}
        onClose={() => setEditingTeam(null)}
        onSaved={() => {
          loadAnalytics();
          if (onTeamsUpdated) onTeamsUpdated();
        }}
      />
    </div>
  );
};
