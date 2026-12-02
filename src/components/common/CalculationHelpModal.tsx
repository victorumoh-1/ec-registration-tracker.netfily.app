import React from 'react';
import { X, HelpCircle, Calculator, CheckCircle2, ShieldAlert } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const CalculationHelpModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-700" />
            <h2 className="text-base font-semibold text-slate-900">Official Calculation Methodology</h2>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-sm text-slate-700">
          <div>
            <h3 className="font-semibold text-slate-900 text-sm mb-1 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Verified Registrations per EC
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Count of unique student registrations with verified status and valid primary EC attribution. 
              Submissions that are pending or rejected are strictly excluded. If multiple counselors submit the 
              same student within a registration window, exactly one primary attribution is counted based on 
              departmental multi-touch rules (First-Touch, Final-Touch, or Executive Override).
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3 font-mono text-xs">
            <div className="border-b border-slate-200 pb-2">
              <span className="font-semibold text-blue-800">EC Contribution Percentage:</span>
              <p className="text-slate-600 mt-0.5">
                (Verified registrations attributed to EC ÷ Total verified EC-attributed registrations) × 100%
              </p>
            </div>

            <div className="border-b border-slate-200 pb-2">
              <span className="font-semibold text-blue-800">Team Contribution Percentage:</span>
              <p className="text-slate-600 mt-0.5">
                (Verified registrations attributed to team ÷ Total verified EC-attributed registrations) × 100%
              </p>
            </div>

            <div className="border-b border-slate-200 pb-2">
              <span className="font-semibold text-blue-800">Average Registrations per EC:</span>
              <p className="text-slate-600 mt-0.5">
                Verified registrations attributed to team ÷ Number of eligible active ECs assigned to that team during the selected period
              </p>
            </div>

            <div>
              <span className="font-semibold text-blue-800">EC Conversion Rate:</span>
              <p className="text-slate-600 mt-0.5">
                (Unique verified registrations ÷ Eligible student caseload baseline) × 100%
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 text-sm mb-1 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              Caseload Denominator Integrity Policy
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              In accordance with institutional guidelines, conversion rates are only calculated when the system 
              has audited caseload baseline data for the total eligible prospective students assigned to that counselor. 
              The raw submission count is never used as a proxy denominator to prevent distorting performance metrics.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-200 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Close Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
