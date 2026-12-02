import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/layout/Sidebar.tsx';
import { Header } from './components/layout/Header.tsx';
import { LoginPortal } from './components/auth/LoginPortal.tsx';
import { EcDashboard } from './components/ec/EcDashboard.tsx';
import { StudentSubmissionForm } from './components/ec/StudentSubmissionForm.tsx';
import { MySubmissionsTable } from './components/ec/MySubmissionsTable.tsx';
import { TeamLeadDashboard } from './components/teamlead/TeamLeadDashboard.tsx';
import { VerificationQueue } from './components/teamlead/VerificationQueue.tsx';
import { LeadershipDashboard } from './components/leadership/LeadershipDashboard.tsx';
import { HistoricalAnalytics } from './components/analytics/HistoricalAnalytics.tsx';
import { ReportsAndExport } from './components/reports/ReportsAndExport.tsx';
import { ReconciliationModule } from './components/reconciliation/ReconciliationModule.tsx';
import { RegistrationWindowManager } from './components/admin/RegistrationWindowManager.tsx';
import { UserAndTeamManager } from './components/admin/UserAndTeamManager.tsx';
import { AttributionAndSettings } from './components/admin/AttributionAndSettings.tsx';
import { AuditLogViewer } from './components/admin/AuditLogViewer.tsx';
import { CalculationHelpModal } from './components/common/CalculationHelpModal.tsx';
import { EcProfileModal } from './components/common/EcProfileModal.tsx';

import { User, RegistrationWindow, Team, SystemSettings } from './types/index.ts';
import { api, setApiActorId } from './services/api.ts';
import { realtimeClient, useRealtimeSubscription } from './services/realtime.ts';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentPortal, setCurrentPortal] = useState<'ec' | 'leadership' | null>(null);
  const [windows, setWindows] = useState<RegistrationWindow[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [activeTab, setActiveTab] = useState<string>('leadership-overview');
  
  // Modals
  const [showCalcHelp, setShowCalcHelp] = useState(false);
  const [profileEcId, setProfileEcId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Load institutional records (windows, teams, users, settings)
  const initData = async () => {
    try {
      setLoading(true);
      const [wins, tms, usrs, stgs] = await Promise.all([
        api.getWindows(),
        api.getTeams(),
        api.getUsers(),
        api.getSettings(),
      ]);
      setWindows(wins);
      setTeams(tms);
      setUsers(usrs);
      setSettings(stgs);
    } catch (e) {
      console.error('Failed to initialize app data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    realtimeClient.connect();
    initData();
  }, []);

  const syncGlobalState = async () => {
    try {
      const [wins, tms, usrs, stgs] = await Promise.all([
        api.getWindows(),
        api.getTeams(),
        api.getUsers(),
        api.getSettings(),
      ]);
      setWindows(wins);
      setTeams(tms);
      setUsers(usrs);
      setSettings(stgs);

      if (currentUser) {
        const refreshedSelf = usrs.find(u => u.id === currentUser.id);
        if (refreshedSelf) {
          if (refreshedSelf.status !== 'active') {
            handleSignOut();
          } else {
            setCurrentUser(refreshedSelf);
          }
        }
      }
    } catch (e) {
      console.error('Realtime global state sync failed:', e);
    }
  };

  useRealtimeSubscription(
    ['user:updated', 'team:updated', 'window:updated', 'settings:updated', 'account_request:updated', 'sync:reconnected'],
    () => {
      syncGlobalState();
    }
  );

  const handleLogin = (user: User, portal: 'ec' | 'leadership') => {
    setCurrentUser(user);
    setCurrentPortal(portal);
    setApiActorId(user.id);

    if (portal === 'ec') {
      setActiveTab('ec-dashboard');
    } else {
      setActiveTab('leadership-overview');
    }
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    setCurrentPortal(null);
    setApiActorId('');
  };

  const reloadWindows = async () => {
    const list = await api.getWindows();
    setWindows(list);
  };

  const reloadUsersAndTeams = async () => {
    const [us, ts] = await Promise.all([api.getUsers(), api.getTeams()]);
    setUsers(us);
    setTeams(ts);
  };

  const activeWindow = windows.find(w => w.status === 'active') || windows[0] || null;

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-950 text-white font-sans">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-sm font-bold tracking-tight">Initializing EC Registration Performance Tracker</h2>
        <p className="text-xs text-slate-400 mt-1">Connecting to institutional enrollment repository...</p>
      </div>
    );
  }

  // If not authenticated or portal not selected, show separated Login Portal
  if (!currentUser || !currentPortal) {
    return (
      <LoginPortal
        teams={teams}
        settings={settings}
        onLoginSuccess={handleLogin}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-slate-50 text-slate-900 font-sans">
      {/* Sidebar Navigation (Strictly segregated by portal) */}
      <Sidebar
        currentUser={currentUser}
        portalType={currentPortal}
        activeTab={activeTab}
        settings={settings}
        onTabChange={setActiveTab}
        onSignOut={handleSignOut}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <Header
          currentUser={currentUser}
          portalType={currentPortal}
          onSignOut={handleSignOut}
          activeWindow={activeWindow}
          onOpenCalcHelp={() => setShowCalcHelp(true)}
          activeTab={activeTab}
        />

        {/* Dynamic Viewport */}
        <main className="flex-1 overflow-y-auto bg-slate-50">
          {/* ================= COUNSELOR PORTAL VIEWS ================= */}
          {currentPortal === 'ec' && (
            <>
              {activeTab === 'ec-dashboard' && (
                <EcDashboard
                  currentUser={currentUser}
                  onNavigateSubmit={() => setActiveTab('ec-submit')}
                  onNavigateHistory={() => setActiveTab('ec-submissions')}
                  activeWindow={activeWindow}
                  settings={settings}
                />
              )}

              {activeTab === 'ec-submit' && (
                <StudentSubmissionForm
                  currentUser={currentUser}
                  windows={windows}
                  settings={settings}
                  onSubmissionSuccess={() => setActiveTab('ec-submissions')}
                  onCancel={() => setActiveTab('ec-dashboard')}
                />
              )}

              {activeTab === 'ec-submissions' && (
                <MySubmissionsTable
                  currentUser={currentUser}
                  windows={windows}
                  onOpenSubmit={() => setActiveTab('ec-submit')}
                />
              )}

              {/* Team Lead Views (Only accessible to Team Leads) */}
              {activeTab === 'tl-dashboard' && currentUser.role === 'team_lead' && (
                <TeamLeadDashboard
                  currentUser={currentUser}
                  windows={windows}
                  onNavigateReviews={() => setActiveTab('tl-reviews')}
                  onSelectEcProfile={id => setProfileEcId(id)}
                />
              )}

              {activeTab === 'tl-reviews' && currentUser.role === 'team_lead' && (
                <VerificationQueue
                  currentUser={currentUser}
                  windows={windows}
                />
              )}
            </>
          )}

          {/* ================= LEADERSHIP & EXECUTIVE SUITE VIEWS ================= */}
          {currentPortal === 'leadership' && (
            <>
              {activeTab === 'leadership-overview' && (
                <LeadershipDashboard
                  windows={windows}
                  teams={teams}
                  users={users}
                  settings={settings}
                  onSelectEcProfile={id => setProfileEcId(id)}
                  onOpenCalcHelp={() => setShowCalcHelp(true)}
                  onTeamsUpdated={reloadUsersAndTeams}
                />
              )}

              {activeTab === 'historical-analytics' && (
                <HistoricalAnalytics
                  onSelectEcProfile={id => setProfileEcId(id)}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsAndExport
                  windows={windows}
                />
              )}

              {activeTab === 'reconciliation' && (
                <ReconciliationModule
                  currentUser={currentUser}
                  windows={windows}
                />
              )}

              {activeTab === 'admin-windows' && (
                <RegistrationWindowManager
                  windows={windows}
                  onWindowsUpdated={reloadWindows}
                  currentUser={currentUser}
                />
              )}

              {activeTab === 'admin-users' && (
                <UserAndTeamManager
                  users={users}
                  teams={teams}
                  onDataUpdated={reloadUsersAndTeams}
                  currentUser={currentUser}
                />
              )}

              {activeTab === 'admin-attribution' && (
                <AttributionAndSettings
                  currentUser={currentUser}
                  users={users}
                  teams={teams}
                  windows={windows}
                  onSettingsUpdated={setSettings}
                  onDataUpdated={reloadUsersAndTeams}
                  onWindowsUpdated={reloadWindows}
                />
              )}

              {activeTab === 'admin-audit' && (
                <AuditLogViewer
                  currentUser={currentUser}
                  users={users}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <CalculationHelpModal
        isOpen={showCalcHelp}
        onClose={() => setShowCalcHelp(false)}
      />

      <EcProfileModal
        ecId={profileEcId}
        onClose={() => setProfileEcId(null)}
        activeWindowId={activeWindow?.id}
      />
    </div>
  );
}
