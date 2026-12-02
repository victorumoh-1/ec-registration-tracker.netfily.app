import React, { useState, useEffect } from 'react';
import { Edit2, Users, AlertCircle } from 'lucide-react';
import { Team, User } from '../../types/index.ts';
import { api } from '../../services/api.ts';

interface Props {
  team: Team | null;
  users: User[];
  onClose: () => void;
  onSaved: () => void;
}

export const EditTeamModal: React.FC<Props> = ({ team, users, onClose, onSaved }) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [teamLeadId, setTeamLeadId] = useState('');
  const [teamLeadName, setTeamLeadName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (team) {
      setName(team.name);
      setCode(team.code);
      setTeamLeadId(team.teamLeadId || '');
      setTeamLeadName(team.teamLeadName || '');
      setDescription(team.description || '');
      setError(null);
    }
  }, [team]);

  if (!team) return null;

  const eligibleLeads = users.filter(
    u =>
      u.status === 'active' &&
      (u.role === 'team_lead' || u.role === 'ec' || u.role === 'leadership' || u.role === 'admin')
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Team name is required.');
      return;
    }

    try {
      setSaving(true);
      const matchedLead = users.find(u => u.id === teamLeadId);
      const resolvedLeadId = teamLeadId === '__current__' ? '' : (teamLeadId || '');
      const resolvedLeadName = matchedLead
        ? matchedLead.name
        : teamLeadName.trim() || team.teamLeadName || name.trim().replace(/^Team\s+/i, '').trim();
      await api.updateTeam(team.id, {
        name: name.trim(),
        code: code.trim().toUpperCase() || team.code,
        teamLeadId: resolvedLeadId,
        teamLeadName: resolvedLeadName,
        description: description.trim(),
      });
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update team details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Edit2 className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Edit Department Team</h3>
              <span className="text-[11px] text-slate-500 block">
                Rename team or reassign Team Lead when personnel changes
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold p-1"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Team Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Team Victor"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Team Code</label>
              <input
                type="text"
                maxLength={6}
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase())}
                placeholder="VIC"
                className="w-full px-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span>Assigned Team Lead</span>
            </label>
            <select
              value={eligibleLeads.some(u => u.id === teamLeadId) ? teamLeadId : (teamLeadId || '__current__')}
              onChange={e => {
                const id = e.target.value;
                if (id === '__current__') {
                  setTeamLeadId('');
                  setTeamLeadName(team.teamLeadName || '');
                  return;
                }
                setTeamLeadId(id);
                const found = users.find(u => u.id === id);
                if (found) setTeamLeadName(found.name);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {!eligibleLeads.some(u => u.id === teamLeadId) && (
                <option value={teamLeadId || '__current__'}>
                  {team.teamLeadName || name.trim()} (Current Team Lead)
                </option>
              )}
              {eligibleLeads.map(u => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role === 'admin' ? 'Administrator' : u.role === 'team_lead' ? 'Team Lead' : u.role === 'leadership' ? 'Leadership' : 'Counselor'})
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              Renaming the team updates counselor rosters, dashboards, and account request options across the system.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Team Scope / Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-xs"
            >
              {saving ? 'Saving Changes...' : 'Save Team Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
