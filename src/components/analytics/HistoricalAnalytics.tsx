import React, { useState, useEffect } from 'react';
import { 
  Award, TrendingUp, Calendar, ArrowUpRight, 
  BarChart3, RefreshCw, ChevronRight, Layers, Users 
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';

interface Props {
  onSelectEcProfile: (ecId: string) => void;
}

export const HistoricalAnalytics: React.FC<Props> = ({ onSelectEcProfile }) => {
  const [data, setData] = useState<{
    windowComparisons: Array<{
      windowId: string;
      windowName: string;
      academicTerm: string;
      status: string;
      totalSubmissions: number;
      verifiedCount: number;
      pendingCount: number;
      rejectedCount: number;
    }>;
    topImprovers: Array<{
      ecId: string;
      ecName: string;
      teamName: string;
      currentVerified: number;
      previousVerified: number;
      delta: number;
      pctGrowth: number;
    }>;
  } | null>(null);

  const [loading, setLoading] = useState(true);

  const loadHistorical = (silent = false) => {
    if (!silent) setLoading(true);
    api.getHistoricalAnalytics()
      .then(res => {
        setData(res);
        if (!silent) setLoading(false);
      })
      .catch(err => {
        console.error(err);
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadHistorical(false);
  }, []);

  useRealtimeSubscription(
    ['submission:created', 'submission:updated', 'submissions:cleared', 'user:updated', 'team:updated', 'window:updated', 'sync:reconnected'],
    () => {
      loadHistorical(true);
    }
  );

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
        Loading historical performance archives...
      </div>
    );
  }

  const prevLabel = data?.windowComparisons?.[1]?.windowName || 'Previous Block';
  const currLabel = data?.windowComparisons?.[0]?.windowName || 'Current Block';

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
          <span>Longitudinal Intelligence</span>
          <span>·</span>
          <span>Historical Registration Analytics</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          All-Time Performance & Term Comparisons
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Term-over-term registration benchmarks, historical team attribution integrity, and top counselor improvers.
        </p>
      </div>

      {/* Registration Window Comparisons */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Registration Window Performance Comparison</h3>
          <p className="text-xs text-slate-500">Historical performance metrics across completed and active academic terms</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-semibold">Registration Window</th>
                <th className="px-4 py-3 font-semibold">Academic Term</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Total Submissions</th>
                <th className="px-4 py-3 font-semibold text-right">Verified Registrations</th>
                <th className="px-4 py-3 font-semibold text-right">Pending Review</th>
                <th className="px-4 py-3 font-semibold text-right">Rejected</th>
                <th className="px-6 py-3 font-semibold text-right">Verification Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.windowComparisons.map(win => {
                const rate = win.totalSubmissions > 0
                  ? ((win.verifiedCount / win.totalSubmissions) * 100).toFixed(1)
                  : '0.0';

                return (
                  <tr key={win.windowId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-900">{win.windowName}</td>
                    <td className="px-4 py-3.5 text-slate-600">{win.academicTerm}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        win.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : win.status === 'closed'
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}>
                        {win.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-700 text-right tabular-nums">
                      {win.totalSubmissions}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-emerald-700 text-right text-sm tabular-nums">
                      {win.verifiedCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-amber-600 text-right tabular-nums">
                      {win.pendingCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-rose-600 text-right tabular-nums">
                      {win.rejectedCount}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-semibold text-slate-900 text-right tabular-nums">
                      {rate}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Improvers Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Top Counselor Improvers (Window-over-Window Delta)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Comparing {currLabel} vs. {prevLabel} recorded registrations
            </p>
          </div>
          <span className="text-xs text-slate-400 font-medium">Ranked by registration gain</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-semibold">Counselor</th>
                <th className="px-4 py-3 font-semibold">Team</th>
                <th className="px-4 py-3 font-semibold text-right">{prevLabel} Recorded</th>
                <th className="px-4 py-3 font-semibold text-right">{currLabel} Recorded</th>
                <th className="px-4 py-3 font-semibold text-right">Net Gain (Delta)</th>
                <th className="px-4 py-3 font-semibold text-right">Growth %</th>
                <th className="px-6 py-3 font-semibold text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(!data?.topImprovers || data.topImprovers.length === 0) ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-xs text-slate-400">
                    No approved Enrollment Counselors or registration comparisons recorded yet.
                  </td>
                </tr>
              ) : (
              data.topImprovers.map(imp => {
                const isPositive = imp.delta > 0;
                return (
                  <tr key={imp.ecId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-900">
                      <button
                        onClick={() => onSelectEcProfile(imp.ecId)}
                        className="text-blue-600 hover:text-blue-800 hover:underline text-left"
                      >
                        {imp.ecName}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{imp.teamName}</td>
                    <td className="px-4 py-3.5 font-mono text-slate-500 text-right tabular-nums">
                      {imp.previousVerified}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-900 text-right tabular-nums">
                      {imp.currentVerified}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-right tabular-nums">
                      <span className={`inline-flex items-center gap-0.5 ${
                        isPositive ? 'text-emerald-700' : imp.delta < 0 ? 'text-rose-600' : 'text-slate-500'
                      }`}>
                        {isPositive ? `+${imp.delta}` : imp.delta}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-right tabular-nums">
                      <span className={isPositive ? 'text-emerald-700' : imp.delta < 0 ? 'text-rose-600' : 'text-slate-500'}>
                        {isPositive ? `+${imp.pctGrowth}%` : `${imp.pctGrowth}%`}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        onClick={() => onSelectEcProfile(imp.ecId)}
                        className="px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                      >
                        Audit
                      </button>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historical Team Preservation Callout */}
      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-3">
        <Layers className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-900">Historical Team Assignment Preservation Policy:</span>
          <p className="mt-0.5 leading-relaxed">
            When counselors transfer between teams or assume new roles, historical registration records permanently retain 
            the original team assignment that applied at the time of attribution. This ensures historical departmental reports remain 
            audit-compliant and immutable over time.
          </p>
        </div>
      </div>
    </div>
  );
};
