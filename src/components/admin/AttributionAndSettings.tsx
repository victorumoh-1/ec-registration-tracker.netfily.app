import React, { useState, useEffect } from 'react';
import { 
  Settings2, ShieldAlert, CheckCircle2, Search, Plus, Trash2, 
  Edit2, Download, AlertTriangle, Layers, CalendarDays, Sliders, ListPlus, Building2
} from 'lucide-react';
import { 
  SystemSettings, User as UserType, StudentSubmission, Team, 
  RegistrationWindow, CustomFieldDefinition, WindowStatus 
} from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { EditTeamModal } from '../common/EditTeamModal.tsx';

interface Props {
  currentUser: UserType;
  users: UserType[];
  teams: Team[];
  windows: RegistrationWindow[];
  onSettingsUpdated?: (updated: SystemSettings) => void;
  onDataUpdated?: () => void;
  onWindowsUpdated?: () => void;
}

export const AttributionAndSettings: React.FC<Props> = ({
  currentUser,
  users,
  teams,
  windows,
  onSettingsUpdated,
  onDataUpdated,
  onWindowsUpdated,
}) => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Outreach Channel Builder
  const [newChannelName, setNewChannelName] = useState('');

  // Custom Form Field Builder
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'select'>('text');
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [newFieldOptions, setNewFieldOptions] = useState('');

  // Quick Team Create / Edit
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [showNewTeam, setShowNewTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamCode, setNewTeamCode] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');

  // Quick Block Create
  const [showNewBlock, setShowNewBlock] = useState(false);
  const [newBlockName, setNewBlockName] = useState('');
  const [newBlockStatus, setNewBlockStatus] = useState<WindowStatus>('active');

  // Attribution Override state
  const [overrideStudentId, setOverrideStudentId] = useState('');
  const [foundSubmissions, setFoundSubmissions] = useState<StudentSubmission[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedSub, setSelectedSub] = useState<StudentSubmission | null>(null);
  const [newEcId, setNewEcId] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [overriding, setOverriding] = useState(false);
  const [overrideSuccess, setOverrideSuccess] = useState<string | null>(null);

  // Clear Data Confirmation
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearingData, setClearingData] = useState(false);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(console.error);
  }, []);

  const persistSettings = async (nextSettings: SystemSettings, message = 'Settings saved and applied across portals.') => {
    try {
      setSavingSettings(true);
      setErrorBanner(null);
      const updated = await api.updateSettings(nextSettings);
      setSettings(updated);
      if (onSettingsUpdated) onSettingsUpdated(updated);
      setSaveMessage(message);
      setTimeout(() => setSaveMessage(null), 3500);
    } catch (err: any) {
      setErrorBanner(err.message || 'Error updating settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await persistSettings(settings);
  };

  const handleAddChannel = () => {
    if (!settings) return;
    const clean = newChannelName.trim();
    if (!clean) return;
    if (settings.outreachChannels.some(c => c.toLowerCase() === clean.toLowerCase())) {
      setErrorBanner(`Channel "${clean}" already exists.`);
      return;
    }
    const next = { ...settings, outreachChannels: [...settings.outreachChannels, clean] };
    setNewChannelName('');
    persistSettings(next, `Added outreach channel "${clean}".`);
  };

  const handleRemoveChannel = (ch: string) => {
    if (!settings) return;
    if (settings.outreachChannels.length <= 1) {
      setErrorBanner('At least one outreach channel must remain active.');
      return;
    }
    const next = {
      ...settings,
      outreachChannels: settings.outreachChannels.filter(c => c !== ch),
    };
    persistSettings(next, `Removed outreach channel "${ch}".`);
  };

  const handleAddCustomField = () => {
    if (!settings) return;
    const label = newFieldLabel.trim();
    if (!label) {
      setErrorBanner('Custom field label is required.');
      return;
    }
    const options =
      newFieldType === 'select'
        ? newFieldOptions.split(',').map(s => s.trim()).filter(Boolean)
        : undefined;
    if (newFieldType === 'select' && (!options || options.length === 0)) {
      setErrorBanner('Dropdown fields require comma-separated options.');
      return;
    }
    const newField: CustomFieldDefinition = {
      id: `cf-${Date.now()}`,
      label,
      type: newFieldType,
      required: newFieldRequired,
      options,
    };
    const next = {
      ...settings,
      customFields: [...(settings.customFields || []), newField],
    };
    setNewFieldLabel('');
    setNewFieldOptions('');
    setNewFieldRequired(false);
    persistSettings(next, `Added custom submission field "${label}".`);
  };

  const handleRemoveCustomField = (id: string) => {
    if (!settings) return;
    const next = {
      ...settings,
      customFields: (settings.customFields || []).filter(f => f.id !== id),
    };
    persistSettings(next, 'Custom submission field removed.');
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim() || !newTeamCode.trim()) return;
    try {
      setErrorBanner(null);
      await api.createTeam({
        name: newTeamName.trim(),
        code: newTeamCode.trim().toUpperCase(),
        description: newTeamDesc.trim() || 'Enrollment Counseling Team',
        teamLeadId: '',
        teamLeadName: newTeamName.trim().replace(/^Team\s+/i, '').trim() || newTeamName.trim(),
        active: true,
      });
      setNewTeamName('');
      setNewTeamCode('');
      setNewTeamDesc('');
      setShowNewTeam(false);
      setSaveMessage('New department team created.');
      setTimeout(() => setSaveMessage(null), 3000);
      if (onDataUpdated) onDataUpdated();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to create team');
    }
  };

  const handleDeleteTeam = async (team: Team) => {
    try {
      setErrorBanner(null);
      await api.deleteTeam(team.id);
      setSaveMessage(`Removed team "${team.name}".`);
      setTimeout(() => setSaveMessage(null), 3000);
      if (onDataUpdated) onDataUpdated();
    } catch (err: any) {
      setErrorBanner(err.message || 'Could not delete team');
    }
  };

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockName.trim()) return;
    try {
      setErrorBanner(null);
      const today = new Date().toISOString().substring(0, 10);
      const plus60 = new Date(Date.now() + 60 * 86400000).toISOString().substring(0, 10);
      await api.createWindow({
        name: newBlockName.trim(),
        academicTerm: newBlockName.trim(),
        startDate: today,
        endDate: plus60,
        submissionDeadline: plus60,
        status: newBlockStatus,
        notes: `Registration Window — ${newBlockName.trim()}`,
      });
      setNewBlockName('');
      setShowNewBlock(false);
      setSaveMessage('New registration block added.');
      setTimeout(() => setSaveMessage(null), 3000);
      if (onWindowsUpdated) onWindowsUpdated();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to create block');
    }
  };

  const handleToggleBlockStatus = async (win: RegistrationWindow, nextStatus: WindowStatus) => {
    try {
      setErrorBanner(null);
      await api.updateWindow(win.id, { status: nextStatus });
      setSaveMessage(`Updated "${win.name}" to ${nextStatus.toUpperCase()}.`);
      setTimeout(() => setSaveMessage(null), 3000);
      if (onWindowsUpdated) onWindowsUpdated();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to update block status');
    }
  };

  const handleSearchSubmissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideStudentId.trim()) return;
    try {
      setSearching(true);
      setErrorBanner(null);
      setSelectedSub(null);
      setOverrideSuccess(null);
      const all = await api.getSubmissions();
      const q = overrideStudentId.trim().toUpperCase();
      const matches = all.filter(s => s.studentIdNumber.toUpperCase().includes(q) || s.studentName.toUpperCase().includes(q));
      setFoundSubmissions(matches);
      if (matches.length > 0) {
        setSelectedSub(matches[0]);
        setNewEcId(users.filter(u => u.role === 'ec' && u.status === 'active')[0]?.id || '');
      } else {
        setErrorBanner(`No submitted student records matched "${overrideStudentId.trim()}".`);
      }
    } catch (err: any) {
      setErrorBanner(err.message || 'Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleExecuteOverride = async () => {
    if (!selectedSub || !newEcId || !overrideReason.trim()) {
      setErrorBanner('Please select a target counselor and specify an audit rationale.');
      return;
    }
    try {
      setOverriding(true);
      setErrorBanner(null);
      const updated = await api.overrideAttribution(selectedSub.id, newEcId, overrideReason.trim());
      setOverrideSuccess(`Successfully transferred attribution for ${updated.studentName} (${updated.studentIdNumber}) to ${updated.primaryAttributedEcName}.`);
      setSelectedSub(updated);
      setOverrideReason('');
    } catch (err: any) {
      setErrorBanner(err.message || 'Error overriding attribution');
    } finally {
      setOverriding(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const backup = await api.exportBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ec_tracker_backup_${new Date().toISOString().substring(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSaveMessage('Full database backup exported to JSON.');
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to export backup');
    }
  };

  const handleClearSubmissions = async () => {
    try {
      setClearingData(true);
      setErrorBanner(null);
      await api.clearAllSubmissions();
      setConfirmClear(false);
      setSaveMessage('All submission records cleared.');
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to clear submissions');
    } finally {
      setClearingData(false);
    }
  };

  const counselors = users.filter(u => u.role === 'ec' && u.status === 'active');

  if (!settings) {
    return <div className="p-8 text-slate-400 text-xs">Loading system configuration...</div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <span>Self-Service App Configuration</span>
            <span>·</span>
            <span>Leadership Controls</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Application Settings & Feature Controls
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize portal branding, registration recording workflow, custom form fields, outreach channels, teams, and blocks directly.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportBackup}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors self-start"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Full Backup (JSON)</span>
        </button>
      </div>

      {/* Global Status Banners */}
      {saveMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {errorBanner && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-800 font-semibold">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Main Configuration Form */}
      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Branding & Access Authority */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5 text-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-blue-700" />
            <h3 className="text-sm font-bold text-slate-900">1. Portal Branding & Access Governance</h3>
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">Portal Display Name</label>
            <input
              type="text"
              value={settings.portalDisplayName}
              onChange={e => setSettings({ ...settings, portalDisplayName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">Department Name</label>
            <input
              type="text"
              value={settings.departmentName}
              onChange={e => setSettings({ ...settings, departmentName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Account Approver Email</label>
              <input
                type="email"
                value={settings.approverEmail}
                onChange={e => setSettings({ ...settings, approverEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Receives new account access requests</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1">Default EC Caseload Baseline</label>
              <input
                type="number"
                min={0}
                value={settings.defaultCaseloadBaseline}
                onChange={e => setSettings({ ...settings, defaultCaseloadBaseline: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Assigned to newly approved ECs</span>
            </div>
          </div>
        </div>

        {/* 2. Recording Workflow & Attribution Rules */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5 text-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-bold text-slate-900">2. Recording Workflow & Dashboard Features</h3>
          </div>

          <div className="space-y-3">
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50/60 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoVerifySubmissions}
                onChange={e => setSettings({ ...settings, autoVerifySubmissions: e.target.checked })}
                className="mt-0.5 rounded text-emerald-600"
              />
              <div>
                <span className="font-bold text-slate-900 block">
                  Direct Registration Recording (Auto-Record Without Manual Verification)
                </span>
                <span className="text-slate-600 text-[11px] block mt-0.5">
                  When enabled, student registrations submitted by ECs are immediately counted as official verified registrations.
                </span>
              </div>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.allowEcSubmissionsToAllBlocks}
                onChange={e => setSettings({ ...settings, allowEcSubmissionsToAllBlocks: e.target.checked })}
                className="rounded text-blue-600"
              />
              <span className="font-semibold text-slate-800">Allow ECs to record registrations across all Blocks</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.strictDuplicatePrevention}
                onChange={e => setSettings({ ...settings, strictDuplicatePrevention: e.target.checked })}
                className="rounded text-blue-600"
              />
              <span className="font-semibold text-slate-800">Enforce Unique Student ID Count per Block</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireAdditionalNotes}
                onChange={e => setSettings({ ...settings, requireAdditionalNotes: e.target.checked })}
                className="rounded text-blue-600"
              />
              <span className="font-semibold text-slate-800">Require Additional Notes on EC Registration Form</span>
            </label>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showConversionRates}
                  onChange={e => setSettings({ ...settings, showConversionRates: e.target.checked })}
                  className="rounded text-blue-600"
                />
                <span className="font-semibold text-slate-700">Show Conversion Rate Column</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showChannelBreakdown}
                  onChange={e => setSettings({ ...settings, showChannelBreakdown: e.target.checked })}
                  className="rounded text-blue-600"
                />
                <span className="font-semibold text-slate-700">Show Outreach Channel Chart</span>
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <label className="block font-bold text-slate-800 mb-2">Multi-Touch Attribution Model</label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="attributionRule"
                  checked={settings.primaryAttributionRule === 'first_touch'}
                  onChange={() => setSettings({ ...settings, primaryAttributionRule: 'first_touch' })}
                />
                <span className="font-semibold text-slate-800">First-Touch Credit</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="attributionRule"
                  checked={settings.primaryAttributionRule === 'final_touch'}
                  onChange={() => setSettings({ ...settings, primaryAttributionRule: 'final_touch' })}
                />
                <span className="font-semibold text-slate-800">Final-Touch Credit</span>
              </label>
            </div>
          </div>
        </div>

        {/* Save Bar across form */}
        <div className="lg:col-span-2 flex items-center justify-end bg-slate-900 text-white px-6 py-3.5 rounded-xl">
          <span className="text-xs text-slate-300 mr-auto">
            Apply changes to branding, recording workflow, attribution policy, and dashboard display toggles.
          </span>
          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2 text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors"
          >
            {savingSettings ? 'Saving Configuration...' : 'Save Configuration Changes'}
          </button>
        </div>
      </form>

      {/* 3 & 4: Outreach Channels & Custom Form Fields Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 3. Outreach Channels */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Settings2 className="w-4 h-4 text-slate-700" />
            <h3 className="text-sm font-bold text-slate-900">3. Outreach Channels Manager</h3>
          </div>
          <p className="text-slate-500">
            Add or remove outreach channels available in the Counselor Submission Form and Dashboard Filters.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={newChannelName}
              onChange={e => setNewChannelName(e.target.value)}
              placeholder="e.g. Campus Walk-In, WhatsApp, SMS..."
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="button"
              onClick={handleAddChannel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {settings.outreachChannels.map(ch => (
              <div key={ch} className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="font-medium text-slate-800">{ch}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveChannel(ch)}
                  className="text-slate-400 hover:text-rose-600 p-1 rounded"
                  title="Remove channel"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Custom Form Fields Builder */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <ListPlus className="w-4 h-4 text-purple-700" />
            <h3 className="text-sm font-bold text-slate-900">4. Custom Registration Form Fields</h3>
          </div>
          <p className="text-slate-500">
            Add extra fields (e.g., Campus Location, Program Track, Term Type) to the EC Registration Submission Form without code changes.
          </p>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newFieldLabel}
                onChange={e => setNewFieldLabel(e.target.value)}
                placeholder="Field Label (e.g. Program Track)"
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <select
                value={newFieldType}
                onChange={e => setNewFieldType(e.target.value as 'text' | 'select')}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="text">Text Input</option>
                <option value="select">Dropdown Select</option>
              </select>
            </div>

            {newFieldType === 'select' && (
              <input
                type="text"
                value={newFieldOptions}
                onChange={e => setNewFieldOptions(e.target.value)}
                placeholder="Comma-separated options (e.g. Nursing, Business, Engineering)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            )}

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newFieldRequired}
                  onChange={e => setNewFieldRequired(e.target.checked)}
                  className="rounded text-blue-600"
                />
                <span className="font-semibold text-slate-700">Required field</span>
              </label>

              <button
                type="button"
                onClick={handleAddCustomField}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Field</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {(settings.customFields || []).length === 0 ? (
              <div className="px-4 py-6 text-center text-slate-400">
                No custom form fields configured yet.
              </div>
            ) : (
              settings.customFields.map(field => (
                <div key={field.id} className="px-3.5 py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900">{field.label}</span>
                    <span className="text-[11px] text-slate-500 ml-2">
                      ({field.type === 'select' ? `Dropdown: ${field.options?.join(', ')}` : 'Text'})
                      {field.required ? ' · Required' : ' · Optional'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomField(field.id)}
                    className="text-slate-400 hover:text-rose-600 p-1 rounded"
                    title="Remove field"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 5 & 6: Teams Manager & Registration Blocks Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 5. Teams Manager */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-700" />
              <h3 className="text-sm font-bold text-slate-900">5. Department Teams & Leads</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowNewTeam(!showNewTeam)}
              className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Team</span>
            </button>
          </div>

          {showNewTeam && (
            <form onSubmit={handleCreateTeam} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={newTeamName}
                  onChange={e => setNewTeamName(e.target.value)}
                  placeholder="Team Name"
                  className="col-span-2 px-3 py-1.5 rounded border border-slate-300 bg-white"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={newTeamCode}
                  onChange={e => setNewTeamCode(e.target.value.toUpperCase())}
                  placeholder="Code"
                  className="px-3 py-1.5 rounded border border-slate-300 bg-white font-mono uppercase"
                />
              </div>
              <input
                type="text"
                value={newTeamDesc}
                onChange={e => setNewTeamDesc(e.target.value)}
                placeholder="Optional description"
                className="w-full px-3 py-1.5 rounded border border-slate-300 bg-white"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewTeam(false)} className="px-3 py-1 text-slate-600">Cancel</button>
                <button type="submit" className="px-3 py-1 bg-blue-600 text-white font-semibold rounded">Create Team</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {teams.map(team => (
              <div key={team.id} className="px-4 py-3 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{team.name}</span>
                  <span className="text-[11px] text-slate-500 block">
                    Lead: {team.teamLeadName || team.name} · Code: {team.code}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingTeam(team)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  {teams.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteTeam(team)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                      title="Delete team"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6. Blocks Manager */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-900">6. Registration Blocks & Status</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowNewBlock(!showNewBlock)}
              className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Block</span>
            </button>
          </div>

          {showNewBlock && (
            <form onSubmit={handleCreateBlock} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center gap-2">
              <input
                type="text"
                required
                value={newBlockName}
                onChange={e => setNewBlockName(e.target.value)}
                placeholder="e.g. Block 7"
                className="flex-1 px-3 py-1.5 rounded border border-slate-300 bg-white"
              />
              <select
                value={newBlockStatus}
                onChange={e => setNewBlockStatus(e.target.value as WindowStatus)}
                className="px-2.5 py-1.5 rounded border border-slate-300 bg-white"
              >
                <option value="active">Active</option>
                <option value="upcoming">Upcoming</option>
                <option value="closed">Closed</option>
              </select>
              <button type="submit" className="px-3 py-1.5 bg-emerald-600 text-white font-semibold rounded">Add</button>
            </form>
          )}

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-64 overflow-y-auto">
            {windows.map(win => (
              <div key={win.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{win.name}</span>
                  <span className="text-[11px] text-slate-400 block font-mono">
                    {win.startDate} to {win.endDate}
                  </span>
                </div>
                <select
                  value={win.status}
                  onChange={e => handleToggleBlockStatus(win, e.target.value as WindowStatus)}
                  className="px-2 py-1 text-[11px] font-semibold rounded border border-slate-300 bg-white"
                >
                  <option value="active">ACTIVE</option>
                  <option value="upcoming">UPCOMING</option>
                  <option value="closed">CLOSED</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 7. Attribution Reassignment & Repository Reset */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attribution Override Tool */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5 text-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <ShieldAlert className="w-4 h-4 text-purple-700" />
            <h3 className="text-sm font-bold text-slate-900">7. Executive Attribution Reassignment</h3>
          </div>

          <p className="text-slate-600 leading-relaxed">
            Transfer registration attribution credit between approved counselors with a permanent audit log entry.
          </p>

          <form onSubmit={handleSearchSubmissions} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search Student ID or Name..."
                value={overrideStudentId}
                onChange={e => setOverrideStudentId(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-600 font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              {searching ? 'Finding...' : 'Find Record'}
            </button>
          </form>

          {overrideSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg">
              {overrideSuccess}
            </div>
          )}

          {selectedSub && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4 text-xs">
              <div className="pb-3 border-b border-slate-200">
                <span className="font-bold text-slate-900 text-sm block">{selectedSub.studentName} ({selectedSub.studentIdNumber})</span>
                <span className="text-slate-500 block text-[11px] mt-0.5">
                  Current Attribution: <strong>{selectedSub.primaryAttributedEcName}</strong> ({selectedSub.primaryAttributedTeamName})
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Reassign Primary Credit To:</label>
                <select
                  value={newEcId}
                  onChange={e => setNewEcId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
                >
                  {counselors.length === 0 && <option value="">No active counselors available</option>}
                  {counselors.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.teamName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Audit Justification *</label>
                <textarea
                  rows={2}
                  value={overrideReason}
                  onChange={e => setOverrideReason(e.target.value)}
                  placeholder="Specify reason for attribution reassignment..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleExecuteOverride}
                  disabled={overriding || counselors.length === 0}
                  className="px-4 py-2 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 disabled:opacity-50 rounded-lg shadow-xs transition-colors"
                >
                  {overriding ? 'Logging Override...' : 'Commit Attribution Override'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 8. Repository Data Management */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5 text-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">8. Data Backup & Repository Maintenance</h3>
          </div>

          <p className="text-slate-600 leading-relaxed">
            Download a snapshot of all teams, blocks, counselor accounts, and student registration records, or reset submission data when starting a fresh cycle.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-2 px-4 py-2 font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download JSON Backup</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 px-4 py-2 font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Registration Submissions</span>
              </button>
            ) : (
              <div className="w-full p-3.5 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
                <p className="font-bold text-rose-900">
                  Confirm: Permanently clear all recorded student submissions and reset dashboard stats to zero?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={clearingData}
                    onClick={handleClearSubmissions}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded"
                  >
                    {clearingData ? 'Clearing...' : 'Yes, Clear All Submissions'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Team Modal */}
      <EditTeamModal
        team={editingTeam}
        users={users}
        onClose={() => setEditingTeam(null)}
        onSaved={() => {
          if (onDataUpdated) onDataUpdated();
        }}
      />
    </div>
  );
};
