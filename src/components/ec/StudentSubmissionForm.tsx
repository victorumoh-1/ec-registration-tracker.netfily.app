import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, AlertTriangle, Info, Send, Calendar, 
  User, ShieldCheck, ArrowLeft, RefreshCw 
} from 'lucide-react';
import { User as UserType, RegistrationWindow, OutreachChannel, SystemSettings } from '../../types/index.ts';
import { api } from '../../services/api.ts';

interface Props {
  currentUser: UserType;
  windows: RegistrationWindow[];
  settings?: SystemSettings | null;
  onSubmissionSuccess: () => void;
  onCancel: () => void;
}

export const StudentSubmissionForm: React.FC<Props> = ({
  currentUser,
  windows,
  settings: propSettings,
  onSubmissionSuccess,
  onCancel,
}) => {
  const [loadedSettings, setLoadedSettings] = useState<SystemSettings | null>(propSettings || null);
  useEffect(() => {
    if (propSettings) {
      setLoadedSettings(propSettings);
    } else {
      api.getSettings().then(setLoadedSettings).catch(console.error);
    }
  }, [propSettings]);

  const activeWindow = windows.find(w => w.status === 'active') || windows[0];
  const autoVerify = loadedSettings?.autoVerifySubmissions !== false;
  const channelOptions = loadedSettings?.outreachChannels?.length
    ? loadedSettings.outreachChannels
    : ['Phone Call', 'Email', 'Text Message', 'Virtual Meeting', 'In-Person', 'Other'];
  const customFields = loadedSettings?.customFields || [];
  const requireNotes = loadedSettings?.requireAdditionalNotes === true;

  const [studentName, setStudentName] = useState('');
  const [studentIdNumber, setStudentIdNumber] = useState('');
  const [registrationWindowId, setRegistrationWindowId] = useState(activeWindow?.id || '');
  const [studentRegistrationDate, setStudentRegistrationDate] = useState(new Date().toISOString().substring(0, 10));
  const [outreachDate, setOutreachDate] = useState(new Date().toISOString().substring(0, 10));
  const [outreachChannel, setOutreachChannel] = useState<OutreachChannel>(channelOptions[0] || 'Phone Call');
  const [assistanceDescription, setAssistanceDescription] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [existingInteractions, setExistingInteractions] = useState<any[]>([]);
  const [checkingDuplicate, setCheckingDuplicate] = useState(false);
  const [successBanner, setSuccessBanner] = useState<{
    studentName: string;
    studentId: string;
    status: string;
    isDuplicate: boolean;
    warning?: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live duplicate check on studentIdNumber debounce
  useEffect(() => {
    if (!studentIdNumber.trim() || !registrationWindowId) {
      setDuplicateWarning(null);
      setExistingInteractions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setCheckingDuplicate(true);
        const res = await api.checkDuplicate(registrationWindowId, studentIdNumber.trim());
        if (res.isDuplicate) {
          setDuplicateWarning(`Student ID ${studentIdNumber.trim().toUpperCase()} has ${res.count} existing submission(s) in this registration window.`);
          setExistingInteractions(res.existingSubmissions);
        } else {
          setDuplicateWarning(null);
          setExistingInteractions([]);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setCheckingDuplicate(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [studentIdNumber, registrationWindowId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!studentName.trim()) {
      setErrorMessage('Student Full Name is required.');
      return;
    }
    if (!studentIdNumber.trim()) {
      setErrorMessage('Student ID Number is required.');
      return;
    }
    if (!assistanceDescription.trim()) {
      setErrorMessage('Please provide a description of the assistance provided to this student.');
      return;
    }
    if (requireNotes && !additionalNotes.trim()) {
      setErrorMessage('Additional Notes are required by department settings.');
      return;
    }
    for (const field of customFields) {
      if (field.required && !(customFieldValues[field.id] || '').trim()) {
        setErrorMessage(`Please complete the required field: ${field.label}.`);
        return;
      }
    }

    try {
      setSubmitting(true);
      const res = await api.createSubmission({
        studentName: studentName.trim(),
        studentIdNumber: studentIdNumber.trim().toUpperCase(),
        registrationWindowId,
        studentRegistrationDate,
        outreachDate,
        outreachChannel,
        assistanceDescription: assistanceDescription.trim(),
        additionalNotes: additionalNotes.trim(),
        customFieldValues: Object.keys(customFieldValues).length > 0 ? customFieldValues : undefined,
      });

      setSuccessBanner({
        studentName: res.submission.studentName,
        studentId: res.submission.studentIdNumber,
        status: res.submission.status,
        isDuplicate: res.isDuplicate,
        warning: res.warning,
      });

      // Reset fields
      setStudentName('');
      setStudentIdNumber('');
      setAssistanceDescription('');
      setAdditionalNotes('');
      setCustomFieldValues({});
      setDuplicateWarning(null);
      setExistingInteractions([]);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit registration record.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedWindow = windows.find(w => w.id === registrationWindowId);

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {autoVerify ? 'Record Student Registration' : 'Submit Student Registration Record'}
          </h1>
          <p className="text-xs text-slate-500">
            {autoVerify
              ? 'Submitted student registrations are automatically recorded directly to your counselor attribution total.'
              : 'Submit student enrollment assistance for verification and attribution credit.'}
          </p>
        </div>
      </div>

      {/* Success Banner */}
      {successBanner && (
        <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-emerald-900">
                Registration Successfully Recorded
              </h3>
              <p className="text-xs text-emerald-700 mt-0.5">
                {successBanner.status === 'verified' ? (
                  <>
                    Registration for <strong>{successBanner.studentName}</strong> ({successBanner.studentId}) has been immediately recorded as your verified registration.
                  </>
                ) : (
                  <>
                    Record for <strong>{successBanner.studentName}</strong> ({successBanner.studentId}) has been logged in Pending verification status.
                  </>
                )}
              </p>
              {successBanner.isDuplicate && (
                <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
                  <strong>Attribution Note:</strong> {successBanner.warning || 'Existing touchpoint recorded. Multi-touch attribution logged.'}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => setSuccessBanner(null)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold transition-colors"
            >
              Submit Another Student
            </button>
            <button
              onClick={onSubmissionSuccess}
              className="px-3 py-1.5 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50 rounded text-xs font-semibold transition-colors"
            >
              Go to My Submissions
            </button>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-xs text-rose-800">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-xs divide-y divide-slate-100">
        {/* Authenticated Counselor Context (Auto-recorded, Non-editable) */}
        <div className="p-6 bg-slate-50/70">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
            <ShieldCheck className="w-4 h-4 text-blue-700" />
            <span>Authenticated Counselor Identity (Automatically Recorded)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-slate-500 block">Submitting Counselor:</span>
              <span className="font-semibold text-slate-900">{currentUser.name} ({currentUser.email})</span>
            </div>
            <div>
              <span className="text-slate-500 block">Assigned Team:</span>
              <span className="font-semibold text-slate-900">{currentUser.teamName || 'Enrollment Counseling'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Assigned Team Lead Reviewer:</span>
              <span className="font-semibold text-slate-900">{currentUser.teamLeadName || 'Department Reviewer'}</span>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Student Full Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Student Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={studentName}
                onChange={e => setStudentName(e.target.value)}
                placeholder="Enter student full name"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            {/* Student ID Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Student ID Number <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={studentIdNumber}
                  onChange={e => setStudentIdNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. STU-90250"
                  className="w-full px-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
                {checkingDuplicate && (
                  <RefreshCw className="w-3.5 h-3.5 text-slate-400 animate-spin absolute right-3 top-2.5" />
                )}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Official institutional ID used for duplicate checking & SIS reconciliation.
              </span>
            </div>
          </div>

          {/* Duplicate Warning Callout */}
          {duplicateWarning && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Duplicate Outreach Record Detected</span>
              </div>
              <p className="text-xs text-amber-800">
                {duplicateWarning}
              </p>
              {existingInteractions.length > 0 && (
                <div className="mt-2 bg-white/80 p-2.5 rounded border border-amber-200 divide-y divide-amber-100 text-[11px]">
                  <span className="font-semibold block pb-1">Prior Submissions:</span>
                  {existingInteractions.map((ex, i) => (
                    <div key={i} className="py-1 flex items-center justify-between">
                      <span>Submitted by <strong>{ex.ecName}</strong> on {ex.outreachDate} ({ex.channel})</span>
                      <span className="font-mono uppercase text-amber-700">{ex.status}</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-amber-700 italic">
                Note: Submitting this student will not silently overwrite prior submissions. It will record your follow-up interaction and trigger multi-touch attribution analysis for the reviewer.
              </p>
            </div>
          )}

          {/* Registration Window */}
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Registration Window <span className="text-rose-600">*</span>
            </label>
            <select
              value={registrationWindowId}
              onChange={e => setRegistrationWindowId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent bg-white"
            >
              {windows.map(w => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.academicTerm}) — {w.status.toUpperCase()} [{w.startDate} to {w.endDate}]
                </option>
              ))}
            </select>
            {selectedWindow && (
              <span className="text-[11px] text-slate-500 mt-1 block">
                Window submission deadline: <strong>{selectedWindow.submissionDeadline}</strong> · Status: <strong>{selectedWindow.status.toUpperCase()}</strong>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {/* Student Registration Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Student Registration Date <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={studentRegistrationDate}
                onChange={e => setStudentRegistrationDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            {/* Date of EC Outreach */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Date of EC Outreach <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={outreachDate}
                onChange={e => setOutreachDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            {/* Outreach Channel */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Outreach Channel <span className="text-rose-600">*</span>
              </label>
              <select
                value={outreachChannel}
                onChange={e => setOutreachChannel(e.target.value as OutreachChannel)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent bg-white"
              >
                {channelOptions.map(ch => (
                  <option key={ch} value={ch}>{ch}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Description of Assistance Provided */}
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Description of Assistance Provided <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={assistanceDescription}
              onChange={e => setAssistanceDescription(e.target.value)}
              placeholder="Describe the counseling provided (e.g., cleared financial aid hold, conducted degree audit, resolved prerequisite registration error, registered for 15 credits)..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          {/* Additional Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Additional Notes {requireNotes ? <span className="text-rose-600">*</span> : '(Optional)'}
            </label>
            <input
              type="text"
              required={requireNotes}
              value={additionalNotes}
              onChange={e => setAdditionalNotes(e.target.value)}
              placeholder="Optional supporting notes..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          {/* Custom Department Fields (Configured in Leadership Settings) */}
          {customFields.length > 0 && (
            <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {customFields.map(field => (
                <div key={field.id}>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    {field.label} {field.required && <span className="text-rose-600">*</span>}
                  </label>
                  {field.type === 'select' && field.options && field.options.length > 0 ? (
                    <select
                      required={field.required}
                      value={customFieldValues[field.id] || ''}
                      onChange={e => setCustomFieldValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="">Select {field.label}...</option>
                      {field.options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required={field.required}
                      value={customFieldValues[field.id] || ''}
                      onChange={e => setCustomFieldValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                      placeholder={`Enter ${field.label.toLowerCase()}...`}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-xs transition-colors disabled:opacity-50"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Recording Registration...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>{autoVerify ? 'Record Student Registration' : 'Submit for Verification'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
