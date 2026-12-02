import React, { useState } from 'react';
import { Calendar, Plus, Edit2, CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';
import { RegistrationWindow, WindowStatus, User } from '../../types/index.ts';
import { api } from '../../services/api.ts';

interface Props {
  windows: RegistrationWindow[];
  onWindowsUpdated: () => void;
  currentUser: User;
}

export const RegistrationWindowManager: React.FC<Props> = ({
  windows,
  onWindowsUpdated,
  currentUser,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingWindow, setEditingWindow] = useState<RegistrationWindow | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [academicTerm, setAcademicTerm] = useState('Block 1');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [submissionDeadline, setSubmissionDeadline] = useState('');
  const [status, setStatus] = useState<WindowStatus>('upcoming');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpenCreate = () => {
    setEditingWindow(null);
    setName('');
    setAcademicTerm(`Block ${windows.length + 1}`);
    setStartDate(new Date().toISOString().substring(0, 10));
    setEndDate(new Date(Date.now() + 45 * 86400000).toISOString().substring(0, 10));
    setSubmissionDeadline(new Date(Date.now() + 50 * 86400000).toISOString().substring(0, 10));
    setStatus('upcoming');
    setNotes('');
    setErrorMessage(null);
    setShowModal(true);
  };

  const handleOpenEdit = (win: RegistrationWindow) => {
    setEditingWindow(win);
    setName(win.name);
    setAcademicTerm(win.academicTerm);
    setStartDate(win.startDate);
    setEndDate(win.endDate);
    setSubmissionDeadline(win.submissionDeadline);
    setStatus(win.status);
    setNotes(win.notes || '');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editingWindow) {
        await api.updateWindow(editingWindow.id, {
          name: name.trim(),
          academicTerm: academicTerm.trim(),
          startDate,
          endDate,
          submissionDeadline,
          status,
          notes: notes.trim(),
        });
      } else {
        await api.createWindow({
          name: name.trim(),
          academicTerm: academicTerm.trim(),
          startDate,
          endDate,
          submissionDeadline,
          status,
          notes: notes.trim(),
        });
      }
      setShowModal(false);
      setErrorMessage(null);
      onWindowsUpdated();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving registration window');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Registration Window Management
          </h1>
          <p className="text-xs text-slate-500">
            Define, schedule, activate, and close registration windows for academic terms
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Registration Window</span>
        </button>
      </div>

      {/* Windows Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-semibold">Window Name</th>
              <th className="px-4 py-3 font-semibold">Academic Term</th>
              <th className="px-4 py-3 font-semibold">Start Date</th>
              <th className="px-4 py-3 font-semibold">End Date</th>
              <th className="px-4 py-3 font-semibold">Submission Deadline</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-6 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {windows.map(win => (
              <tr key={win.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="px-6 py-4 font-bold text-slate-900">
                  <div>{win.name}</div>
                  {win.notes && <div className="text-[11px] text-slate-400 font-normal">{win.notes}</div>}
                </td>
                <td className="px-4 py-4 text-slate-700 font-medium">{win.academicTerm}</td>
                <td className="px-4 py-4 font-mono text-slate-600">{win.startDate}</td>
                <td className="px-4 py-4 font-mono text-slate-600">{win.endDate}</td>
                <td className="px-4 py-4 font-mono text-slate-900 font-semibold">{win.submissionDeadline}</td>
                <td className="px-4 py-4">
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
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleOpenEdit(win)}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors ml-auto"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Configure</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingWindow ? 'Configure Registration Window' : 'New Registration Window'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              {errorMessage && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Window Title / Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Block 7"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Academic Term / Block *</label>
                  <input
                    type="text"
                    required
                    value={academicTerm}
                    onChange={e => setAcademicTerm(e.target.value)}
                    placeholder="e.g. Block 7"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Window Status *</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as WindowStatus)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="active">Active (Open for Submissions)</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Submission Deadline *</label>
                  <input
                    type="date"
                    required
                    value={submissionDeadline}
                    onChange={e => setSubmissionDeadline(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional context for counselors..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  {saving ? 'Saving...' : editingWindow ? 'Save Changes' : 'Create Window'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
