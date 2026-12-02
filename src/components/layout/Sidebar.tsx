import React from 'react';
import { 
  BarChart3, PlusCircle, ListChecks, Users, CheckSquare, 
  TrendingUp, FileSpreadsheet, GitCompare, CalendarDays, 
  Settings2, ShieldAlert, Award, School, LogOut, ChevronRight
} from 'lucide-react';
import { User, SystemSettings } from '../../types/index.ts';

interface SidebarProps {
  currentUser: User;
  portalType: 'ec' | 'leadership';
  activeTab: string;
  settings?: SystemSettings | null;
  onTabChange: (tab: string) => void;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  portalType,
  activeTab,
  settings,
  onTabChange,
  onSignOut,
}) => {
  const isTeamLead = currentUser.role === 'team_lead';

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 select-none">
      {/* Brand Header */}
      <div className="h-14 px-5 flex items-center gap-3 border-b border-slate-800 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-inner shrink-0">
          <School className="w-4 h-4" />
        </div>
        <div className="overflow-hidden">
          <h1 className="text-xs font-bold text-white tracking-tight uppercase leading-none truncate">
            {settings?.portalDisplayName || 'EC Tracker'}
          </h1>
          <p className="text-[10px] text-blue-400 font-semibold tracking-wide mt-0.5 truncate">
            {portalType === 'ec' ? 'Counselor Portal' : 'Executive Suite'}
          </p>
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6 text-xs">
        {/* ================= COUNSELOR PORTAL ONLY ================= */}
        {portalType === 'ec' && (
          <>
            <div>
              <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Counselor Workspace
              </div>
              <div className="space-y-1">
                <button
                  onClick={() => onTabChange('ec-dashboard')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'ec-dashboard'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Personal Dashboard</span>
                </button>

                <button
                  onClick={() => onTabChange('ec-submit')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'ec-submit'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Submit Registration</span>
                </button>

                <button
                  onClick={() => onTabChange('ec-submissions')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'ec-submissions'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <ListChecks className="w-4 h-4" />
                  <span>My Submissions</span>
                </button>
              </div>
            </div>

            {/* Team Lead Section (Only visible if counselor is a Team Lead) */}
            {isTeamLead && (
              <div>
                <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Assigned Team Lead Oversight
                </div>
                <div className="space-y-1">
                  <button
                    onClick={() => onTabChange('tl-dashboard')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'tl-dashboard'
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Team Performance</span>
                  </button>

                  <button
                    onClick={() => onTabChange('tl-reviews')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'tl-reviews'
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <CheckSquare className="w-4 h-4" />
                    <span>Verification Queue</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= LEADERSHIP EXECUTIVE SUITE ONLY ================= */}
        {portalType === 'leadership' && (
          <>
            <div>
              <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Executive Leadership
              </div>
              <div className="space-y-1">
                <button
                  onClick={() => onTabChange('leadership-overview')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'leadership-overview'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Leadership Dashboard</span>
                </button>

                <button
                  onClick={() => onTabChange('historical-analytics')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'historical-analytics'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  <span>Historical Analytics</span>
                </button>

                <button
                  onClick={() => onTabChange('reports')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'reports'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Impact Reports & Export</span>
                </button>

                <button
                  onClick={() => onTabChange('reconciliation')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'reconciliation'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <GitCompare className="w-4 h-4" />
                  <span>SIS Reconciliation</span>
                </button>
              </div>
            </div>

            <div>
              <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Governance & Systems
              </div>
              <div className="space-y-1">
                <button
                  onClick={() => onTabChange('admin-windows')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'admin-windows'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <CalendarDays className="w-4 h-4" />
                  <span>Registration Windows</span>
                </button>

                <button
                  onClick={() => onTabChange('admin-users')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'admin-users'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Users & Teams</span>
                </button>

                <button
                  onClick={() => onTabChange('admin-attribution')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'admin-attribution'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <Settings2 className="w-4 h-4" />
                  <span>App Settings & Controls</span>
                </button>

                <button
                  onClick={() => onTabChange('admin-audit')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'admin-audit'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Audit Logs</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* User Context & Sign Out Footer */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60 shrink-0 space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-blue-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
            {currentUser.name.split(' ').map(n => n[0]).join('')}
          </div>
          <div className="overflow-hidden flex-1">
            <span className="text-xs font-semibold text-white block truncate">
              {currentUser.name}
            </span>
            <span className="text-[10px] text-slate-400 block truncate">
              {currentUser.role === 'ec' ? 'Enrollment Counselor' : currentUser.role === 'team_lead' ? 'Team Lead' : currentUser.title}
            </span>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded text-[11px] font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit Portal & Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
