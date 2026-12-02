import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, Download, Printer, AlertCircle, 
  CheckCircle2, TrendingUp, Award, Layers, Users, RefreshCw 
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';
import { RegistrationWindow, ECPerformanceStat, TeamPerformanceStat } from '../../types/index.ts';

interface Props {
  windows: RegistrationWindow[];
}

export const ReportsAndExport: React.FC<Props> = ({ windows }) => {
  const activeWin = windows.find(w => w.status === 'active') || windows[0];
  const [selectedWindowId, setSelectedWindowId] = useState(activeWin?.id || 'all');
  const [analytics, setAnalytics] = useState<{
    summary: any;
    ecRankings: ECPerformanceStat[];
    teamPerformance: TeamPerformanceStat[];
    trendsByDate: any[];
    channelDistribution: any[];
  } | null>(null);

  const [loading, setLoading] = useState(true);

  const loadReportData = (silent = false) => {
    if (!silent) setLoading(true);
    api.getLeadershipAnalytics({
      windowId: selectedWindowId !== 'all' ? selectedWindowId : undefined,
    }).then(res => {
      setAnalytics(res);
      if (!silent) setLoading(false);
    }).catch(err => {
      console.error(err);
      if (!silent) setLoading(false);
    });
  };

  useEffect(() => {
    loadReportData(false);
  }, [selectedWindowId]);

  useRealtimeSubscription(
    ['submission:created', 'submission:updated', 'submissions:cleared', 'user:updated', 'team:updated', 'window:updated', 'sync:reconnected'],
    () => {
      loadReportData(true);
    }
  );

  const selectedWinObj = windows.find(w => w.id === selectedWindowId);

  // Management highlights & areas requiring attention
  const highlights = [];
  const warnings = [];

  if (analytics) {
    const topEc = analytics.ecRankings[0];
    if (topEc) {
      highlights.push(`Top Performing Counselor: ${topEc.ecName} leads with ${topEc.verifiedCount} verified registrations (${topEc.contributionPct}% department share).`);
    }

    const topTeam = analytics.teamPerformance[0];
    if (topTeam) {
      highlights.push(`Top Performing Unit: ${topTeam.teamName} accounts for ${topTeam.verifiedCount} verified registrations (${topTeam.teamContributionPct}% share) under Lead ${topTeam.teamLeadName}.`);
    }

    const highPending = analytics.ecRankings.filter(ec => ec.pendingCount >= 2);
    if (highPending.length > 0) {
      warnings.push(`Review Backlog: ${highPending.length} counselor(s) have 2 or more submissions pending Team Lead audit.`);
    }

    const highRejection = analytics.ecRankings.filter(ec => ec.rejectedCount >= 1);
    if (highRejection.length > 0) {
      warnings.push(`Audit Exclusions: ${highRejection.reduce((acc, curr) => acc + curr.rejectedCount, 0)} total student submission(s) excluded due to policy discrepancies or prior enrollments.`);
    }

    if (analytics.summary.totalPending > 0) {
      warnings.push(`Department Pending Queue: ${analytics.summary.totalPending} total registration claims currently unverified.`);
    }
  }

  // Real Excel Export using xlsx
  const handleExportExcel = () => {
    if (!analytics) return;

    const wb = XLSX.utils.book_new();

    // Sheet 1: Executive Summary
    const summaryData = [
      ['Department Registration Performance Executive Report'],
      ['Generated On', new Date().toLocaleString()],
      ['Registration Window', selectedWinObj ? selectedWinObj.name : 'All Windows'],
      [''],
      ['Metric', 'Value'],
      ['Total Verified Registrations', analytics.summary.totalVerified],
      ['Total Counselor Submissions', analytics.summary.totalSubmissions],
      ['Pending Audit Queue', analytics.summary.totalPending],
      ['Rejected / Ineligible', analytics.summary.totalRejected],
      ['Active Counselors', analytics.summary.activeEcsCount],
      ['Active Teams', analytics.summary.activeTeamsCount],
      ['Average Registrations per Active EC', analytics.summary.avgRegistrationsPerActiveEc],
      ['Department Verification Rate', `${analytics.summary.departmentAttributionRate}%`],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Summary');

    // Sheet 2: Counselor Rankings
    const ecData = analytics.ecRankings.map(ec => ({
      Rank: ec.rank,
      'Counselor Name': ec.ecName,
      Team: ec.teamName,
      'Team Lead': ec.teamLeadName,
      'Verified Registrations': ec.verifiedCount,
      'Pending Audit': ec.pendingCount,
      Rejected: ec.rejectedCount,
      'Total Claims': ec.totalSubmissions,
      'Contribution Share %': `${ec.contributionPct}%`,
      'Caseload Conversion %': ec.conversionRate !== undefined ? `${ec.conversionRate}%` : 'N/A',
      'Eligible Baseline': ec.eligibleBaseline,
      'Last Submission Date': ec.lastSubmissionDate ? ec.lastSubmissionDate.substring(0, 10) : 'None',
    }));
    const wsEc = XLSX.utils.json_to_sheet(ecData);
    XLSX.utils.book_append_sheet(wb, wsEc, 'Counselor Rankings');

    // Sheet 3: Team Rankings
    const teamData = analytics.teamPerformance.map(t => ({
      Team: t.teamName,
      'Team Lead': t.teamLeadName,
      'Counselor Count': t.ecCount,
      'Verified Registrations': t.verifiedCount,
      'Pending Audit': t.pendingCount,
      Rejected: t.rejectedCount,
      'Average Per Counselor': t.avgRegistrationsPerEc,
      'Team Contribution Share %': `${t.teamContributionPct}%`,
    }));
    const wsTeam = XLSX.utils.json_to_sheet(teamData);
    XLSX.utils.book_append_sheet(wb, wsTeam, 'Team Rankings');

    XLSX.writeFile(wb, `EC_Registration_Performance_${selectedWinObj?.name.replace(/\s+/g, '_') || 'All_Windows'}.xlsx`);
  };

  // Real CSV Export
  const handleExportCsv = () => {
    if (!analytics) return;

    const headers = [
      'Rank', 'Counselor Name', 'Team', 'Team Lead', 'Verified Registrations',
      'Pending', 'Rejected', 'Total Submissions', 'Contribution %', 'Conversion Rate %', 'Last Submission'
    ];

    const rows = analytics.ecRankings.map(ec => [
      ec.rank,
      `"${ec.ecName}"`,
      `"${ec.teamName}"`,
      `"${ec.teamLeadName}"`,
      ec.verifiedCount,
      ec.pendingCount,
      ec.rejectedCount,
      ec.totalSubmissions,
      `${ec.contributionPct}%`,
      ec.conversionRate !== undefined ? `${ec.conversionRate}%` : 'N/A',
      ec.lastSubmissionDate ? ec.lastSubmissionDate.substring(0, 10) : 'None',
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `EC_Rankings_${selectedWinObj?.name.replace(/\s+/g, '_') || 'All'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
        Generating departmental performance report...
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 print:p-0 print:space-y-4">
      {/* Controls Bar (Hidden in Print) */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Executive Registration Impact Reports</h2>
          <p className="text-xs text-slate-500">Generate executive briefs, export verified data to Excel/CSV, or create a clean printout</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedWindowId}
            onChange={e => setSelectedWindowId(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Registration Windows</option>
            {windows.map(w => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Excel (.xlsx)</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print View</span>
          </button>
        </div>
      </div>

      {/* Printable Executive Dossier */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-8 space-y-6 print:border-none print:shadow-none print:p-0">
        {/* Report Header */}
        <div className="border-b-2 border-slate-900 pb-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-blue-700 mb-1">
              Official Departmental Performance Report
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Enrollment Counselor Registration Performance & Attribution Audit
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Scope: <strong>{selectedWinObj ? selectedWinObj.name : 'All Windows Combined'}</strong> · Academic Term: <strong>{selectedWinObj ? selectedWinObj.academicTerm : 'Consolidated'}</strong>
            </p>
          </div>
          <div className="text-right text-xs text-slate-500 font-mono">
            <div>Generated: {new Date().toLocaleDateString()}</div>
            <div>Institutional Records Division</div>
          </div>
        </div>

        {/* Executive KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Verified Registrations</span>
            <span className="text-2xl font-black font-mono text-emerald-700 block mt-1">{analytics?.summary.totalVerified}</span>
            <span className="text-[10px] text-slate-500">Confirmed unique enrollees</span>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Total Counselor Claims</span>
            <span className="text-2xl font-black font-mono text-slate-900 block mt-1">{analytics?.summary.totalSubmissions}</span>
            <span className="text-[10px] text-slate-500">Outreach submissions logged</span>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Pending Audit Queue</span>
            <span className="text-2xl font-black font-mono text-amber-600 block mt-1">{analytics?.summary.totalPending}</span>
            <span className="text-[10px] text-slate-500">Submissions awaiting review</span>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Avg Registrations / Active EC</span>
            <span className="text-2xl font-black font-mono text-blue-800 block mt-1">{analytics?.summary.avgRegistrationsPerActiveEc}</span>
            <span className="text-[10px] text-slate-500">Across {analytics?.summary.activeEcsCount} counselors</span>
          </div>
        </div>

        {/* Executive Highlights & Areas of Attention */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Highlights */}
          <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-lg space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Notable Performance Achievements</span>
            </div>
            <ul className="space-y-1.5 text-slate-700">
              {highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-700 font-bold">·</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Attention Items */}
          <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-lg space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-700" />
              <span>Areas Requiring Management Attention</span>
            </div>
            <ul className="space-y-1.5 text-slate-700">
              {warnings.map((w, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-amber-700 font-bold">·</span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Team Rankings Table */}
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">Team Registration Contributions</h3>
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-4 py-2 border-b border-slate-200 font-bold">Team Name</th>
                <th className="px-3 py-2 border-b border-slate-200 font-bold">Team Lead</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Verified</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Pending</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Rejected</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Avg / EC</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Dept. Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics?.teamPerformance.map(t => (
                <tr key={t.teamId}>
                  <td className="px-4 py-2 font-semibold text-slate-900">{t.teamName}</td>
                  <td className="px-3 py-2 text-slate-600">{t.teamLeadName}</td>
                  <td className="px-3 py-2 font-mono font-bold text-emerald-800 text-right">{t.verifiedCount}</td>
                  <td className="px-3 py-2 font-mono text-amber-600 text-right">{t.pendingCount}</td>
                  <td className="px-3 py-2 font-mono text-rose-600 text-right">{t.rejectedCount}</td>
                  <td className="px-3 py-2 font-mono text-slate-800 text-right">{t.avgRegistrationsPerEc}</td>
                  <td className="px-3 py-2 font-mono font-bold text-slate-900 text-right">{t.teamContributionPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Counselor Rankings Table */}
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">Individual Counselor Rankings</h3>
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-3 py-2 border-b border-slate-200 font-bold">Rank</th>
                <th className="px-4 py-2 border-b border-slate-200 font-bold">Counselor Name</th>
                <th className="px-3 py-2 border-b border-slate-200 font-bold">Team</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Verified</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Pending</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Rejected</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Share %</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right font-bold">Conversion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics?.ecRankings.map(ec => (
                <tr key={ec.ecId}>
                  <td className="px-3 py-2 font-mono font-bold text-slate-500">#{ec.rank}</td>
                  <td className="px-4 py-2 font-bold text-slate-900">{ec.ecName}</td>
                  <td className="px-3 py-2 text-slate-600">{ec.teamName}</td>
                  <td className="px-3 py-2 font-mono font-bold text-emerald-800 text-right">{ec.verifiedCount}</td>
                  <td className="px-3 py-2 font-mono text-amber-600 text-right">{ec.pendingCount}</td>
                  <td className="px-3 py-2 font-mono text-rose-600 text-right">{ec.rejectedCount}</td>
                  <td className="px-3 py-2 font-mono font-bold text-slate-900 text-right">{ec.contributionPct}%</td>
                  <td className="px-3 py-2 font-mono text-slate-700 text-right">
                    {ec.conversionRate !== undefined ? `${ec.conversionRate}%` : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Disclaimer */}
        <div className="pt-4 border-t border-slate-200 text-[10px] text-slate-400 flex items-center justify-between">
          <span>Confidential — Internal Enrollment Management Department Use Only</span>
          <span>Preserving Academic Integrity & Counselor Attribution Standards</span>
        </div>
      </div>
    </div>
  );
};
