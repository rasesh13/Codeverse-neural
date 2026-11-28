import React from 'react';
import { DecisionAlternative } from '../types';
import { X, CheckCircle2, XCircle, Sliders, TrendingUp, Leaf } from 'lucide-react';

interface AlternativesModalProps {
  alternatives: DecisionAlternative[];
  cycleId: string;
  onClose: () => void;
}

export const AlternativesModal: React.FC<AlternativesModalProps> = ({
  alternatives,
  cycleId,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1220]/35 p-4 backdrop-blur-md">
      <div className="surya-clay-surface flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-900/[0.06] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ecfeff] text-[#0891b2] shadow-inner">
              <Sliders className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0b1220]">Evaluated Candidate Strategies</h2>
              <p className="text-xs text-slate-500 font-mono">
                Cycle ID: {cycleId} • {alternatives.length} Candidates Scored
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="surya-clay-pill-light p-2 text-slate-600 hover:text-[#0b1220]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Alternatives List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {alternatives.length > 0 ? (
            alternatives.map((alt) => (
              <div
                key={alt.id}
                className={`rounded-2xl p-4.5 transition-all ${
                  alt.is_selected
                    ? 'border border-emerald-500/40 bg-emerald-50/70 shadow-sm'
                    : 'surya-clay-recessed border border-slate-200/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {alt.is_selected ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 text-slate-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[#0b1220]">{alt.strategy_description}</h3>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            alt.is_selected
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-slate-200/80 text-slate-600'
                          }`}
                        >
                          {alt.is_selected ? 'Selected Candidate' : 'Rejected Alternative'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        Candidate ID: {alt.candidate_id}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Score</div>
                    <div className="text-base font-bold text-[#0b1220] mt-0.5">{alt.score.toFixed(2)}</div>
                  </div>
                </div>

                {/* Score Breakdown Pills */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <div className="flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-slate-700 border border-slate-200/80 shadow-xs">
                    <TrendingUp className="h-3 w-3 text-emerald-600" />
                    <span>Cost Score: <b>{alt.cost_component.toFixed(2)}</b></span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-slate-700 border border-slate-200/80 shadow-xs">
                    <Leaf className="h-3 w-3 text-cyan-600" />
                    <span>Carbon Score: <b>{alt.carbon_component.toFixed(2)}</b></span>
                  </div>
                </div>

                {/* Rejection Rationale */}
                {!alt.is_selected && alt.rejected_reason && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-900">
                    <span className="font-semibold text-amber-950">Evaluation Outcome: </span>
                    <span>{alt.rejected_reason}</span>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              No alternative candidates recorded for this decision cycle.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200/80 px-6 py-3 bg-[#edf2f8] text-xs text-slate-600">
          <span>Multi-objective formulation: Economic Yield (w=0.6) &amp; Carbon Abatement (w=0.4)</span>
          <button
            onClick={onClose}
            className="surya-clay-pill-light px-4 py-1.5 font-semibold text-[#0b1220] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
