import React, { useState, useEffect } from 'react';
import { 
  GitCompare, Upload, FileCheck, AlertTriangle, 
  CheckCircle2, XCircle, Users, ArrowRight, RefreshCw, FileText 
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';
import { OfficialRegistration, ReconciliationReport, RegistrationWindow, User } from '../../types/index.ts';

interface Props {
  currentUser: User;
  windows?: RegistrationWindow[];
}

export const ReconciliationModule: React.FC<Props> = ({ currentUser, windows = [] }) => {
  const blockOptions = windows.length > 0
    ? Array.from(new Set(windows.map(w => w.academicTerm || w.name)))
    : ['Block 1', 'Block 2', 'Block 3', 'Block 4', 'Block 5', 'Block 6'];

  const [academicTerm, setAcademicTerm] = useState(blockOptions[0] || 'Block 1');
  const [report, setReport] = useState<ReconciliationReport | null>(null);
  const [officialRecords, setOfficialRecords] = useState<OfficialRegistration[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [official, rep] = await Promise.all([
        api.getOfficialRegistrations(),
        api.runReconciliation(academicTerm),
      ]);
      setOfficialRecords(official);
      setReport(rep);
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, [academicTerm]);

  useRealtimeSubscription(
    ['submission:created', 'submission:updated', 'submissions:cleared', 'reconciliation:updated', 'sync:reconnected'],
    () => {
      loadData(true);
    }
  );

  // Handle uploading CSV
  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      const text = await file.text();
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      
      const records = [];
      // Assume CSV header: studentId,studentName,term,date,credits,program
      const startIndex = lines[0].toLowerCase().includes('id') ? 1 : 0;
      for (let i = startIndex; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim().replace(/^"|"$/g, ''));
        if (parts.length >= 2) {
          records.push({
            studentIdNumber: parts[0],
            studentName: parts[1] || 'Unknown',
            academicTerm: parts[2] || academicTerm,
            officialRegistrationDate: parts[3] || new Date().toISOString().substring(0, 10),
            credits: Number(parts[4]) || 12,
            program: parts[5] || 'General Studies',
            status: 'Enrolled',
          });
        }
      }

      if (records.length === 0) {
        setErrorMessage('No valid records parsed from CSV file.');
        return;
      }

      setErrorMessage(null);
      const res = await api.importOfficialRegistrations(records);
      setImportStatus(`Successfully imported ${res.importedCount} SIS official records. ${res.duplicates} duplicates flagged.`);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error processing CSV file');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = (report?.items || []).filter(item => {
    if (activeCategory === 'all') return true;
    return item.reconciliationCategory === activeCategory;
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <span>Official Records Audit</span>
            <span>·</span>
            <span>SIS Registration Reconciliation</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Official Registration Reconciliation Engine
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare counselor registration claims directly against official Student Information System (SIS) records.
          </p>
        </div>

        {/* Block Switcher */}
        <div className="flex items-center gap-3">
          <select
            value={academicTerm}
            onChange={e => setAcademicTerm(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {blockOptions.map(term => (
              <option key={term} value={term}>
                {term}
              </option>
            ))}
          </select>

          <button
            onClick={() => loadData(false)}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            title="Re-run reconciliation"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Upload & Import Actions */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900">Upload Official SIS Records (CSV / Excel)</h3>
          <p className="text-xs text-slate-500">
            Import authoritative registrar files containing Student ID, Name, Block/Term, Date, Credits, and Program.
          </p>
          {importStatus && (
            <p className="text-xs text-emerald-700 font-semibold mt-1">{importStatus}</p>
          )}
          {errorMessage && (
            <p className="text-xs text-rose-700 font-semibold mt-1">{errorMessage}</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs cursor-pointer transition-colors whitespace-nowrap">
            <Upload className="w-4 h-4" />
            <span>Upload Official SIS CSV</span>
            <input
              type="file"
              accept=".csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Reconciliation Summary Cards */}
      {report && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Official SIS Registrations</span>
            <span className="text-2xl font-bold font-mono text-slate-900 block mt-1">{report.totalOfficial}</span>
            <span className="text-[10px] text-slate-400">Total enrollees in SIS</span>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Confirmed Matches</span>
            <span className="text-2xl font-bold font-mono text-emerald-700 block mt-1">{report.matchedVerified}</span>
            <span className="text-[10px] text-slate-400">Verified by EC & in SIS</span>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Pending Verification</span>
            <span className="text-2xl font-bold font-mono text-amber-600 block mt-1">{report.matchedPending}</span>
            <span className="text-[10px] text-slate-400">In SIS, but pending audit</span>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Unmatched EC Claims</span>
            <span className="text-2xl font-bold font-mono text-rose-600 block mt-1">{report.unmatchedSubmissions}</span>
            <span className="text-[10px] text-slate-400">Submitted by EC, not in SIS</span>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">Unattributed SIS Enrollees</span>
            <span className="text-2xl font-bold font-mono text-purple-700 block mt-1">{report.unattributedOfficial}</span>
            <span className="text-[10px] text-slate-400">Enrolled without EC outreach</span>
          </div>
        </div>
      )}

      {/* Interactive Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'All Records' },
          { key: 'Confirmed Match', label: 'Confirmed Matches' },
          { key: 'Pending Verification', label: 'Pending Verification Matches' },
          { key: 'Unmatched EC Claim', label: 'Unmatched EC Claims' },
          { key: 'Unattributed SIS Reg', label: 'Unattributed SIS Registrations' },
        ].map(cat => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeCategory === cat.key
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Reconciliation Audit Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Reconciliation Detailed Match Log</h3>
            <p className="text-xs text-slate-500">Student-by-student verification against institutional registrar file</p>
          </div>
          <span className="text-xs font-medium text-slate-500">{filteredItems.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold">Student ID</th>
                <th className="px-5 py-3 font-semibold">Student Name</th>
                <th className="px-4 py-3 font-semibold">SIS Official Status</th>
                <th className="px-4 py-3 font-semibold">EC Submission Status</th>
                <th className="px-4 py-3 font-semibold">Attributed Counselor</th>
                <th className="px-4 py-3 font-semibold">Reconciliation Category</th>
                <th className="px-5 py-3 font-semibold">Audit Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-800">{item.studentId}</td>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{item.studentName}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                      item.sisStatus === 'Enrolled' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {item.sisStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                      item.ecSubmissionStatus === 'Verified'
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.ecSubmissionStatus === 'Pending'
                        ? 'bg-amber-50 text-amber-700'
                        : item.ecSubmissionStatus === 'None'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-rose-50 text-rose-700'
                    }`}>
                      {item.ecSubmissionStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 font-medium">
                    {item.matchedEcName || '—'}
                  </td>
                  <td className="px-4 py-3.5 font-semibold">
                    <span className={`text-[11px] ${
                      item.reconciliationCategory === 'Confirmed Match'
                        ? 'text-emerald-700'
                        : item.reconciliationCategory === 'Pending Verification'
                        ? 'text-amber-700'
                        : item.reconciliationCategory === 'Unmatched EC Claim'
                        ? 'text-rose-700'
                        : 'text-purple-700'
                    }`}>
                      {item.reconciliationCategory}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-500 truncate max-w-[220px]" title={item.notes}>
                    {item.notes || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
