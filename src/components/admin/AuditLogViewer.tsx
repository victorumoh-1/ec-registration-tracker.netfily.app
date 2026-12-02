import React, { useState, useEffect } from 'react';
import { ShieldAlert, Search, Filter, RefreshCw, Calendar, User, FileText } from 'lucide-react';
import { AuditLog, User as UserType } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';

interface Props {
  currentUser: UserType;
  users: UserType[];
}

export const AuditLogViewer: React.FC<Props> = ({ currentUser, users }) => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedAction, setSelectedAction] = useState('all');
  const [selectedEntity, setSelectedEntity] = useState('all');
  const [selectedUserId, setSelectedUserId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadLogs = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const params: Record<string, string> = {};
      if (selectedAction !== 'all') params.action = selectedAction;
      if (selectedEntity !== 'all') params.entityType = selectedEntity;
      if (selectedUserId !== 'all') params.userId = selectedUserId;

      const data = await api.getAuditLogs(params);
      setLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(false);
  }, [selectedAction, selectedEntity, selectedUserId]);

  useRealtimeSubscription(
    [
      'submission:created',
      'submission:updated',
      'submissions:cleared',
      'account_request:created',
      'account_request:updated',
      'user:updated',
      'team:updated',
      'window:updated',
      'settings:updated',
      'reconciliation:updated',
      'sync:reconnected',
    ],
    () => {
      loadLogs(true);
    }
  );

  const filtered = logs.filter(l => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      l.details.toLowerCase().includes(q) ||
      l.userName.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.entityId.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <span>Security & Compliance</span>
            <span>·</span>
            <span>Immutable Audit Trail</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Institutional Audit Logs
          </h1>
          <p className="text-xs text-slate-500">
            Immutable log of all submission events, verifications, rejections, attribution adjustments, and user changes.
          </p>
        </div>

        <button
          onClick={() => loadLogs(false)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Audit Trail</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search audit details, actor, or entity ID..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <select
          value={selectedAction}
          onChange={e => setSelectedAction(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="all">All Action Types</option>
          <option value="CREATE_SUBMISSION">CREATE_SUBMISSION</option>
          <option value="VERIFY_SUBMISSION">VERIFY_SUBMISSION</option>
          <option value="REJECT_SUBMISSION">REJECT_SUBMISSION</option>
          <option value="OVERRIDE_ATTRIBUTION">OVERRIDE_ATTRIBUTION</option>
          <option value="USER_CREATED">USER_CREATED</option>
          <option value="USER_UPDATED">USER_UPDATED</option>
          <option value="WINDOW_CREATED">WINDOW_CREATED</option>
          <option value="WINDOW_UPDATED">WINDOW_UPDATED</option>
          <option value="IMPORT_OFFICIAL_REGISTRATIONS">IMPORT_OFFICIAL_REGISTRATIONS</option>
          <option value="SETTINGS_UPDATED">SETTINGS_UPDATED</option>
        </select>

        <select
          value={selectedEntity}
          onChange={e => setSelectedEntity(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="all">All Entity Types</option>
          <option value="submission">Submissions</option>
          <option value="attribution">Attribution Overrides</option>
          <option value="user">Users</option>
          <option value="window">Registration Windows</option>
          <option value="import">SIS Imports</option>
          <option value="settings">Settings</option>
        </select>

        <select
          value={selectedUserId}
          onChange={e => setSelectedUserId(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="all">All Staff Members</option>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
          ))}
        </select>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Actor / User</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-6 py-3 font-semibold">Audit Details & Record Context</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 font-sans text-xs">
                    Loading audit trail...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500 font-sans text-xs">
                    No audit records match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map(entry => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3 text-slate-500 whitespace-nowrap">
                      {entry.timestamp.replace('T', ' ').substring(0, 19)}
                    </td>
                    <td className="px-4 py-3 font-sans font-bold text-slate-900 whitespace-nowrap">
                      {entry.userName}
                    </td>
                    <td className="px-4 py-3 font-sans">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] uppercase font-semibold bg-slate-100 text-slate-700">
                        {entry.userRole}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        entry.action.includes('VERIFY')
                          ? 'bg-emerald-50 text-emerald-800'
                          : entry.action.includes('REJECT')
                          ? 'bg-rose-50 text-rose-800'
                          : entry.action.includes('OVERRIDE')
                          ? 'bg-purple-50 text-purple-800'
                          : 'bg-blue-50 text-blue-800'
                      }`}>
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-sans text-slate-600 uppercase text-[10px]">
                      {entry.entityType} ({entry.entityId.substring(0, 10)})
                    </td>
                    <td className="px-6 py-3 font-sans text-slate-700 leading-relaxed">
                      {entry.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
