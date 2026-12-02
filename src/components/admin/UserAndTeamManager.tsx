import React, { useState } from 'react';
import { Users, Plus, Edit2, Shield, CheckCircle2, XCircle, UserCheck, Mail, Send } from 'lucide-react';
import { User, Team, UserRole } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';
import { EditTeamModal } from '../common/EditTeamModal.tsx';

interface Props {
  users: User[];
  teams: Team[];
  onDataUpdated: () => void;
  currentUser: User;
}

export const UserAndTeamManager: React.FC<Props> = ({
  users,
  teams,
  onDataUpdated,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'teams' | 'requests'>('requests');
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [accountRequests, setAccountRequests] = useState<any[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [actionInProgress, setActionInProgress] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [rejectingRequestId, setRejectingRequestId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [emailStatus, setEmailStatus] = useState<{
    configured: boolean;
    provider: string;
    senderLabel: string;
    approverEmail: string;
  } | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{ sent: boolean; message: string } | null>(null);

  // Load account requests & email config status
  const loadRequests = async (silent = false) => {
    try {
      if (!silent) setLoadingRequests(true);
      const [reqs, mailStat] = await Promise.all([
        api.getAccountRequests(),
        api.getEmailStatus().catch(() => null),
      ]);
      setAccountRequests(reqs);
      if (mailStat) setEmailStatus(mailStat);
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoadingRequests(false);
    }
  };

  const handleSendTestEmail = async () => {
    try {
      setTestingEmail(true);
      setTestEmailResult(null);
      const res = await api.sendTestEmail();
      setTestEmailResult({
        sent: res.sent,
        message: res.sent
          ? `Test email delivered to ${res.approverEmail} via ${res.provider.toUpperCase()}.`
          : res.error || 'Email delivery failed.',
      });
    } catch (err: any) {
      setTestEmailResult({ sent: false, message: err.message || 'Failed to send test email' });
    } finally {
      setTestingEmail(false);
    }
  };

  React.useEffect(() => {
    loadRequests(false);
  }, []);

  useRealtimeSubscription(
    ['account_request:created', 'account_request:updated', 'user:updated', 'team:updated', 'sync:reconnected'],
    () => {
      loadRequests(true);
    }
  );

  const handleApproveRequest = async (requestId: string) => {
    try {
      setActionInProgress(true);
      setBannerError(null);
      await api.approveAccountRequest(requestId);
      await loadRequests();
      onDataUpdated();
    } catch (err: any) {
      setBannerError(err.message || 'Error approving account request');
    } finally {
      setActionInProgress(false);
    }
  };

  const handleConfirmRejectRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingRequestId) return;
    try {
      setActionInProgress(true);
      setBannerError(null);
      await api.rejectAccountRequest(rejectingRequestId, rejectReason.trim() || 'Declined by leadership');
      setRejectingRequestId(null);
      setRejectReason('');
      await loadRequests();
      onDataUpdated();
    } catch (err: any) {
      setBannerError(err.message || 'Error rejecting account request');
    } finally {
      setActionInProgress(false);
    }
  };

  // User form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('ec');
  const [title, setTitle] = useState('');
  const [teamId, setTeamId] = useState('');
  const [phone, setPhone] = useState('');
  const [baseline, setBaseline] = useState(60);
  const [status, setStatus] = useState<'active' | 'inactive' | 'pending_approval'>('active');

  const [saving, setSaving] = useState(false);

  const selectedFormTeam = teams.find(t => t.id === teamId);
  const autoAssignedTeamLeadName = selectedFormTeam?.teamLeadName || '';

  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setRole('ec');
    setTitle('Enrollment Counselor');
    setTeamId(teams[0]?.id || '');
    setPhone('(555) 000-0000');
    setBaseline(60);
    setStatus('active');
    setShowUserModal(true);
  };

  const handleOpenEditUser = (u: User) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setRole(u.role);
    setTitle(u.title);
    setTeamId(u.teamId || '');
    setPhone(u.phone || '');
    setBaseline(u.eligibleStudentsBaseline || 60);
    setStatus(u.status);
    setShowUserModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const selectedTeam = teams.find(t => t.id === teamId);

      const payload = {
        name: name.trim(),
        email: email.trim(),
        role,
        title: title.trim(),
        teamId: teamId || undefined,
        teamName: selectedTeam?.name,
        teamLeadId: selectedTeam?.teamLeadId || undefined,
        teamLeadName: selectedTeam?.teamLeadName || undefined,
        phone: phone.trim(),
        eligibleStudentsBaseline: Number(baseline),
        status,
        hireDate: editingUser?.hireDate || new Date().toISOString().substring(0, 10),
      };

      if (editingUser) {
        await api.updateUser(editingUser.id, payload);
      } else {
        await api.createUser(payload);
      }

      setShowUserModal(false);
      setBannerError(null);
      onDataUpdated();
    } catch (err: any) {
      setBannerError(err.message || 'Error saving user account');
    } finally {
      setSaving(false);
    }
  };

  const pendingRequestsCount = accountRequests.filter(r => r.status === 'pending').length;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            User Accounts & Access Approvals
          </h1>
          <p className="text-xs text-slate-500">
            Review account creation requests, authorize staff access, and manage department roster
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg">
            <button
              onClick={() => setActiveTab('requests')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'requests' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Access Requests</span>
              {pendingRequestsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white font-mono text-[10px]">
                  {pendingRequestsCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'users' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Personnel ({users.length})
            </button>
            <button
              onClick={() => setActiveTab('teams')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'teams' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Teams ({teams.length})
            </button>
          </div>

          {activeTab === 'users' && (
            <button
              onClick={handleOpenCreateUser}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create User</span>
            </button>
          )}
        </div>
      </div>

      {bannerError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium flex items-center justify-between">
          <span>{bannerError}</span>
          <button onClick={() => setBannerError(null)} className="text-rose-500 hover:text-rose-700 font-bold ml-3">✕</button>
        </div>
      )}

      {activeTab === 'requests' ? (
        /* Access Requests Table */
        <div className="space-y-4">
          <div className={`p-4 border rounded-xl text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 ${
            emailStatus?.configured
              ? 'bg-blue-50 border-blue-200 text-blue-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            <div className="flex items-start gap-3">
              <Mail className={`w-4 h-4 shrink-0 mt-0.5 ${emailStatus?.configured ? 'text-blue-700' : 'text-amber-700'}`} />
              <div>
                <span className="font-bold block">
                  {emailStatus?.configured
                    ? `Instant Email Approval Active (${emailStatus.provider.toUpperCase()})`
                    : 'Action Required for External Gmail Delivery'}
                </span>
                <p className="mt-0.5 leading-relaxed">
                  {emailStatus?.configured ? (
                    <>
                      New requests appear here in real time AND immediately send a 1-click approval email to{' '}
                      <strong>{emailStatus.approverEmail}</strong>.
                    </>
                  ) : (
                    <>
                      New requests appear here immediately for 1-click approval. To also receive instant emails at{' '}
                      <strong>{emailStatus?.approverEmail || 'uduakumoh77592@gmail.com'}</strong>, add{' '}
                      <code className="px-1 py-0.5 bg-amber-100 rounded font-mono">SMTP_USER</code> +{' '}
                      <code className="px-1 py-0.5 bg-amber-100 rounded font-mono">SMTP_PASS</code> (Gmail App Password) or{' '}
                      <code className="px-1 py-0.5 bg-amber-100 rounded font-mono">RESEND_API_KEY</code> in AI Studio Secrets.
                    </>
                  )}
                </p>
                {testEmailResult && (
                  <p className={`mt-1.5 font-semibold ${testEmailResult.sent ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {testEmailResult.message}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSendTestEmail}
              disabled={testingEmail}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 rounded-lg shadow-2xs shrink-0 self-start md:self-auto"
            >
              <Send className="w-3 h-3" />
              <span>{testingEmail ? 'Sending...' : 'Send Test Email'}</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">Applicant Name & Email</th>
                  <th className="px-4 py-3 font-semibold">Requested Role</th>
                  <th className="px-4 py-3 font-semibold">Title & Team</th>
                  <th className="px-5 py-3 font-semibold">Access Justification</th>
                  <th className="px-4 py-3 font-semibold">Submitted</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Approval Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accountRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                      No account access requests recorded.
                    </td>
                  </tr>
                ) : (
                  accountRequests.map(req => (
                    <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{req.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{req.email}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-800">
                          {req.requestedRole}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        <div>{req.title}</div>
                        <div className="text-[10px] text-slate-400">{req.requestedTeamName || 'General Staff'}</div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 max-w-xs">
                        <p className="line-clamp-2" title={req.reason}>{req.reason}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-500 text-[11px]">
                        {req.submittedAt ? req.submittedAt.substring(0, 10) : 'Recent'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          req.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : req.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        {req.status === 'pending' ? (
                          <>
                            <button
                              onClick={() => handleApproveRequest(req.id)}
                              disabled={actionInProgress}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold text-[11px] transition-colors"
                            >
                              Approve Access
                            </button>
                            <button
                              onClick={() => {
                                setRejectingRequestId(req.id);
                                setRejectReason('');
                              }}
                              disabled={actionInProgress}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-semibold text-[11px] transition-colors"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-mono">
                            {req.reviewedBy ? `Audited by ${req.reviewedBy}` : 'Processed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'users' ? (
        /* Users Table */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold">Name & Email</th>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Assigned Team</th>
                <th className="px-4 py-3 font-semibold">Assigned Team Lead</th>
                <th className="px-4 py-3 font-semibold text-right">Caseload Baseline</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-slate-900">{u.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{u.title}</td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-800">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700">{u.teamName || '—'}</td>
                  <td className="px-4 py-3.5 text-slate-700">
                    {u.teamLeadName || teams.find(t => t.id === u.teamId)?.teamLeadName || '—'}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-700 text-right">{u.eligibleStudentsBaseline}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      u.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => handleOpenEditUser(u)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Teams Table */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-semibold">Team Name</th>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Team Lead</th>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teams.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-900">{t.name}</td>
                  <td className="px-4 py-4 font-mono text-slate-500 font-semibold">{t.code}</td>
                  <td className="px-4 py-4 font-medium text-blue-700">{t.teamLeadName}</td>
                  <td className="px-4 py-4 text-slate-600 truncate max-w-sm">{t.description}</td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700">
                      Active
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => setEditingTeam(t)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit Team</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* User Edit / Create Modal */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingUser ? `Edit Account: ${editingUser.name}` : 'Create New Personnel Account'}
              </h3>
              <button onClick={() => setShowUserModal(false)} className="text-slate-400 hover:text-slate-600 font-bold p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">System Role *</label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="ec">Enrollment Counselor (EC)</option>
                    <option value="team_lead">Team Lead</option>
                    <option value="leadership">Department Leadership</option>
                    <option value="admin">System Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Department Team</label>
                  <select
                    value={teamId}
                    onChange={e => setTeamId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="">None (Leadership / Admin)</option>
                    {teams.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Team Lead</label>
                  <div className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-semibold flex items-center justify-between">
                    <span>
                      {selectedFormTeam
                        ? autoAssignedTeamLeadName
                        : 'Select a department team'}
                    </span>
                    {selectedFormTeam && (
                      <span className="text-[10px] font-medium text-blue-700">Auto-assigned</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Eligible Caseload Baseline</label>
                  <input
                    type="number"
                    value={baseline}
                    onChange={e => setBaseline(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Denominator for true conversion %</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Status</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive (Deactivated)</option>
                    <option value="pending_approval">Pending Approval</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  {saving ? 'Saving...' : 'Save User Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Reject Access Request Modal */}
      {rejectingRequestId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Reject Account Access Request</h3>
              <button onClick={() => setRejectingRequestId(null)} className="text-slate-400 hover:text-slate-600 font-bold p-1">✕</button>
            </div>
            <form onSubmit={handleConfirmRejectRequest} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Rejection</label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Specify why this account request is declined..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectingRequestId(null)}
                  className="px-4 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionInProgress}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs"
                >
                  {actionInProgress ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Team Edit Modal */}
      <EditTeamModal
        team={editingTeam}
        users={users}
        onClose={() => setEditingTeam(null)}
        onSaved={onDataUpdated}
      />
    </div>
  );
};
