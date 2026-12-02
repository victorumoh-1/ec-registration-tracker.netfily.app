import React, { useState } from 'react';
import { 
  School, Shield, Users, ArrowRight, CheckCircle2, 
  Lock, BarChart3, AlertCircle, Mail, KeyRound, 
  UserPlus, RefreshCw, Eye, EyeOff 
} from 'lucide-react';
import { User, Team, SystemSettings } from '../../types/index.ts';
import { api } from '../../services/api.ts';

interface Props {
  teams: Team[];
  settings?: SystemSettings | null;
  onLoginSuccess: (user: User, portal: 'ec' | 'leadership') => void;
}

export const LoginPortal: React.FC<Props> = ({ teams, settings, onLoginSuccess }) => {
  const portalName = settings?.portalDisplayName || 'EC Registration Performance Tracker';
  const departmentName = settings?.departmentName || 'Enrollment Counseling Department';
  const approverEmail = settings?.approverEmail || 'uduakumoh77592@gmail.com';

  // Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [selectedPortal, setSelectedPortal] = useState<'ec' | 'leadership'>('leadership');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [submittingLogin, setSubmittingLogin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const departmentTeams = teams.filter(t => t.active).length > 0
    ? teams.filter(t => t.active)
    : [
        { id: 'team-ug', name: 'Team Victor' },
        { id: 'team-grad', name: 'Team Oscar' },
        { id: 'team-online', name: 'Team Zina' },
        { id: 'team-transfer', name: 'Team Arianna' },
      ];

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regRole, setRegRole] = useState<'ec' | 'leadership'>('ec');
  const [regTitle, setRegTitle] = useState('Enrollment Counselor');
  const [regTeamId, setRegTeamId] = useState(departmentTeams[0]?.id || 'team-ug');
  const [regPhone, setRegPhone] = useState('(555) 000-0000');
  const [regReason, setRegReason] = useState('');
  const [submittingReg, setSubmittingReg] = useState(false);
  const [regSuccessMessage, setRegSuccessMessage] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);

  // Handle Login submission
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Please enter both your email address and password.');
      return;
    }

    try {
      setSubmittingLogin(true);
      const user = await api.login(loginEmail.trim(), loginPassword, selectedPortal);
      onLoginSuccess(user, selectedPortal);
    } catch (err: any) {
      setLoginError(err.message || 'Authentication failed. Please verify your email and password.');
    } finally {
      setSubmittingLogin(false);
    }
  };

  // Handle Registration submission
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setRegSuccessMessage(null);

    if (!regName.trim() || !regEmail.trim() || !regPassword || !regTitle.trim() || !regReason.trim()) {
      setRegError('Please complete all required fields.');
      return;
    }

    try {
      setSubmittingReg(true);
      const selectedTeam = departmentTeams.find(t => t.id === regTeamId) || departmentTeams[0];
      const res = await api.registerAccount({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        requestedRole: regRole,
        requestedTeamId: selectedTeam?.id,
        requestedTeamName: selectedTeam?.name,
        title: regTitle.trim(),
        phone: regPhone.trim(),
        reason: regReason.trim(),
      });

      const targetApprover = res.approverEmail || approverEmail;
      if (res.emailSent) {
        setRegSuccessMessage(
          `Approval Email Sent: An instant authorization email for ${regName.trim()} (${regEmail.trim()}) has been delivered to ${targetApprover} with 1-click approval controls. You can sign in as soon as your access is approved.`
        );
      } else {
        setRegSuccessMessage(
          `Request Recorded in Leadership Portal: Your access request for ${regName.trim()} (${regEmail.trim()}) is now live in ${targetApprover}'s Access Requests queue for approval.${res.emailError ? ' (Automated email relay is not configured yet in server Secrets — leadership can approve directly inside the portal.)' : ''}`
        );
      }

      // Pre-fill login email
      setLoginEmail(regEmail.trim());
      setLoginPassword('');
      // Reset form
      setRegName('');
      setRegEmail('');
      setRegPassword('');
      setRegReason('');
    } catch (err: any) {
      setRegError(err.message || 'Failed to submit account request.');
    } finally {
      setSubmittingReg(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-slate-950 flex flex-col justify-between text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      {/* Institutional Top Bar */}
      <header className="h-16 border-b border-slate-800/80 px-8 flex items-center justify-between bg-slate-950/60 backdrop-blur-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
            <School className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-white block leading-none">
              {portalName}
            </span>
            <span className="text-[10px] text-slate-400 font-medium tracking-wider uppercase block mt-0.5">
              {departmentName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Shield className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden sm:inline">Administrator-Approved Email & Password Authentication</span>
        </div>
      </header>

      {/* Main Authentication Card */}
      <main className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Portal Choice & Security Policy */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-950/80 border border-blue-800/50 text-[11px] font-semibold text-blue-300 mb-3">
                <Lock className="w-3.5 h-3.5 text-blue-400" />
                <span>Authorized Institutional Portals</span>
              </div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                {authMode === 'login' ? 'Department Sign In' : 'Request Portal Access'}
              </h1>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Counselor operational tools and executive leadership intelligence are separated into dedicated workspaces.
                All accounts require email & password authentication and administrative verification by <strong>{approverEmail}</strong>.
              </p>
            </div>

            {/* Portal Gateways Selection */}
            <div className="space-y-3 pt-2">
              {/* Counselor Gateway */}
              <div
                onClick={() => {
                  setSelectedPortal('ec');
                  setLoginError(null);
                }}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  selectedPortal === 'ec'
                    ? 'bg-blue-900/20 border-blue-500 shadow-lg shadow-blue-950/50 ring-1 ring-blue-500/30'
                    : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/80'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      selectedPortal === 'ec' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}>
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">Enrollment Counselor Portal</h3>
                      <span className="text-[10px] text-slate-400 block mt-0.5">Counselors & Team Leads</span>
                    </div>
                  </div>
                  {selectedPortal === 'ec' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-400 mt-0.5" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-2.5 leading-relaxed">
                  Submit student registrations, track personal attribution, view audit statuses, and manage team verification queues.
                </p>
              </div>

              {/* Leadership Gateway */}
              <div
                onClick={() => {
                  setSelectedPortal('leadership');
                  setLoginError(null);
                }}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  selectedPortal === 'leadership'
                    ? 'bg-blue-900/20 border-blue-500 shadow-lg shadow-blue-950/50 ring-1 ring-blue-500/30'
                    : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/80'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      selectedPortal === 'leadership' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}>
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">Leadership & Executive Suite</h3>
                      <span className="text-[10px] text-slate-400 block mt-0.5">Deans, Directors & Administrators</span>
                    </div>
                  </div>
                  {selectedPortal === 'leadership' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-400 mt-0.5" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-2.5 leading-relaxed">
                  Department-wide performance rankings, team attribution share, historical window comparisons, SIS reconciliation, and audit logs.
                </p>
              </div>
            </div>

            {/* Approval Notice Callout */}
            <div className="p-3.5 bg-blue-950/40 border border-blue-900/50 rounded-xl text-[11px] text-slate-300 space-y-1">
              <span className="font-bold text-blue-300 block flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-blue-400" />
                <span>Account Approval Authority:</span>
              </span>
              <p className="text-slate-400 leading-relaxed">
                New accounts require manual authorization from ECSA/Team Lead Administrator <strong>{approverEmail}</strong>.
              </p>
            </div>
          </div>

          {/* Right Column: Email & Password Form or Account Request Form */}
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl backdrop-blur-md">
            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800/80 mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setLoginError(null);
                  setRegError(null);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  authMode === 'login'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Sign In with Credentials</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setLoginError(null);
                  setRegError(null);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  authMode === 'register'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Request Account Access</span>
              </button>
            </div>

            {/* Success Banner */}
            {regSuccessMessage && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-950/80 border border-emerald-800/80 text-xs text-emerald-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Approval Request Dispatched</span>
                </div>
                <p className="leading-relaxed">{regSuccessMessage}</p>
              </div>
            )}

            {/* Error Banners */}
            {loginError && authMode === 'login' && (
              <div className="mb-6 p-3.5 rounded-xl bg-rose-950/80 border border-rose-800/80 text-xs text-rose-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{loginError}</span>
              </div>
            )}

            {regError && authMode === 'register' && (
              <div className="mb-6 p-3.5 rounded-xl bg-rose-950/80 border border-rose-800/80 text-xs text-rose-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{regError}</span>
              </div>
            )}

            {/* MODE 1: EMAIL & PASSWORD LOGIN */}
            {authMode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="pb-2">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">
                    Signing In To:
                  </span>
                  <h3 className="text-base font-bold text-white tracking-tight mt-0.5">
                    {selectedPortal === 'ec' ? 'Enrollment Counselor Portal' : 'Leadership & Executive Suite'}
                  </h3>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    placeholder={selectedPortal === 'ec' ? 'e.g. counselor@institution.edu' : 'e.g. uduakumoh77592@gmail.com'}
                    className="w-full px-3.5 py-2.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                    <span>Account Password</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(prev => !prev)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      title={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submittingLogin}
                    className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold tracking-tight shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    {submittingLogin ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Authenticating...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In to {selectedPortal === 'ec' ? 'Counselor Portal' : 'Executive Suite'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

                <div className="pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setLoginError(null);
                    }}
                    className="text-xs text-slate-400 hover:text-blue-400 transition-colors"
                  >
                    Don't have an approved account? <strong className="text-white underline">Request Account Access</strong>
                  </button>
                </div>
              </form>
            ) : (
              /* MODE 2: REQUEST ACCOUNT ACCESS */
              <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
                <div className="pb-1">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                    Access Request & Approval Application
                  </span>
                  <h3 className="text-base font-bold text-white tracking-tight mt-0.5">
                    Submit Access Authorization Request
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Your request will be delivered to <strong>{approverEmail}</strong> for review and role authorization.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={e => setRegName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                      placeholder="name@institution.edu"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Create Password *</label>
                    <div className="relative">
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full pl-3 pr-9 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(prev => !prev)}
                        aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        title={showRegPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 px-2.5 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                      >
                        {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Requested Role *</label>
                    <select
                      value={regRole}
                      onChange={e => {
                        const nextRole = e.target.value as 'ec' | 'leadership';
                        setRegRole(nextRole);
                        if (regTitle === 'Enrollment Counselor' && nextRole === 'leadership') {
                          setRegTitle('Department Leadership');
                        } else if (regTitle === 'Department Leadership' && nextRole === 'ec') {
                          setRegTitle('Enrollment Counselor');
                        }
                      }}
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="leadership">Leadership</option>
                      <option value="ec">Enrollment Counselor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Official Job Title *</label>
                    <input
                      type="text"
                      required
                      value={regTitle}
                      onChange={e => setRegTitle(e.target.value)}
                      placeholder="e.g. Admissions Advisor"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Assigned Department Team</label>
                    <select
                      value={regTeamId}
                      onChange={e => setRegTeamId(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {departmentTeams.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                    {(() => {
                      const activeSelected = teams.find(t => t.id === regTeamId);
                      const fallbackLead = activeSelected?.teamLeadName
                        || departmentTeams.find(t => t.id === regTeamId)?.name.replace(/^Team\s+/i, '').trim()
                        || '';
                      return fallbackLead ? (
                        <p className="text-[11px] text-blue-300 mt-1">
                          Assigned Team Lead: <strong className="text-white">{fallbackLead}</strong>
                        </p>
                      ) : null;
                    })()}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Reason / Access Justification *</label>
                  <textarea
                    required
                    rows={2}
                    value={regReason}
                    onChange={e => setRegReason(e.target.value)}
                    placeholder="Describe your operational counseling role or need for departmental access..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submittingReg}
                    className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold tracking-tight shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    {submittingReg ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Sending Request to Administrator...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Authorization Request to {approverEmail}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="text-xs text-slate-400 hover:text-blue-400 transition-colors"
                  >
                    Already have an approved account? <strong className="text-white underline">Back to Sign In</strong>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-12 border-t border-slate-800/80 px-8 flex items-center justify-between text-[11px] text-slate-500">
        <span>© 2026 {departmentName} · Lead Administrator: {approverEmail}</span>
        <span>Division of Admissions & Strategic Enrollment Management</span>
      </footer>
    </div>
  );
};
