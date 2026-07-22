import React, { useState } from 'react';
import { 
  Activity, Play, Pause, SkipForward, RotateCcw, GitBranch, 
  Cpu, FileText, CheckCircle2, AlertTriangle, ShieldAlert, Clock, ArrowRight 
} from 'lucide-react';

export default function AIRiskInvestigationPage({ timelineState, predictionTree, aiAnalysis, onTimelineControl }) {
  const [isPlaying, setIsPlaying] = useState(false);
  
  const minute = timelineState?.minute || 0.0;
  const shiftName = timelineState?.shift_name || "Shift B (14:00 - 22:00)";
  const activeBranchId = predictionTree?.active_branch_id || "branch_a";
  const branches = predictionTree?.branches || [];
  const leadTime = predictionTree?.lead_time_to_critical_incident;

  const groqData = aiAnalysis?.groq_analysis || {};
  const geminiData = aiAnalysis?.gemini_report || {};

  function handleScrub(e) {
    const targetMin = parseFloat(e.target.value);
    if (onTimelineControl) {
      onTimelineControl('jump', targetMin);
    }
  }

  function handleStep(dt) {
    if (onTimelineControl) {
      onTimelineControl('step', dt);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner: 1-Hour Timeline Scrubber */}
      <div className="glass-card p-6 border-cyan-500/40">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <div>
            <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-cyan-500/20 text-cyan-400 uppercase tracking-wider">
              AI COMPOUND INVESTIGATION — 1-HOUR TIMELINE REPLAY
            </span>
            <h1 className="text-xl font-bold text-white mt-1 flex items-center gap-2">
              <Clock className="w-5 h-5 text-cyan-400" /> Plant Operations Scrubber ({shiftName})
            </h1>
            <p className="text-xs text-gray-400">
              Scrub across the 60-minute window to observe how exhaust damper maintenance and shift changes compound risk into explosive branches.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => handleStep(-5.0)} 
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              -5 Min
            </button>
            <button 
              onClick={() => handleStep(1.0)} 
              className="btn-primary px-3 py-1.5 text-xs"
            >
              +1 Min <SkipForward className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => handleStep(5.0)} 
              className="btn-primary px-3 py-1.5 text-xs"
            >
              +5 Min <SkipForward className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => { if (onTimelineControl) onTimelineControl('jump', 0.0); }} 
              className="btn-secondary px-3 py-1.5 text-xs text-gray-300"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Scrubber Range Slider */}
        <div className="bg-gray-950 p-4 rounded-xl border border-gray-800">
          <div className="flex justify-between text-xs font-semibold text-gray-300 mb-2">
            <span>Min 0.0 (Shift B Normal)</span>
            <span>Min 15.0 (Damper Maint)</span>
            <span>Min 30.0 (Shift C Handoff + Welding)</span>
            <span>Min 45.0 (Compound Alert)</span>
            <span>Min 60.0 (Critical Breach)</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="60" 
            step="0.5" 
            value={minute} 
            onChange={handleScrub}
            className="w-full h-2.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between items-center mt-3 text-xs">
            <span className="text-gray-400">Current Position: <strong className="text-cyan-400 text-sm">{minute.toFixed(1)} mins</strong></span>
            <span className="text-gray-400">Active Risk Score: <strong className={activeBranchId === 'branch_c' ? 'text-rose-400' : (activeBranchId === 'branch_b' ? 'text-amber-400' : 'text-emerald-400')}>{activeBranchId === 'branch_c' ? '96%' : (activeBranchId === 'branch_b' ? '68%' : '18%')}</strong></span>
          </div>
        </div>
      </div>

      {/* Main Grid: Prediction Tree Branching + AI Dual-Model Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Prediction Tree Visualizer */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-purple-400" /> Forward Trajectory Prediction Tree
              </h2>
              {leadTime !== undefined && leadTime !== null && leadTime > 0 ? (
                <span className="badge-critical">
                  <Clock className="w-3.5 h-3.5" /> Lead Time to Breach: {leadTime.toFixed(1)} Mins
                </span>
              ) : (
                <span className="badge-nominal">All Trajectories Stable</span>
              )}
            </div>

            {/* Branches Display */}
            <div className="space-y-4">
              {branches.map((b) => {
                const isSelected = b.branch_id === activeBranchId;
                return (
                  <div 
                    key={b.branch_id}
                    className={`p-4 rounded-xl border-2 transition-all ${isSelected ? (b.status === 'CRITICAL' ? 'bg-rose-950/50 border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.3)]' : (b.status === 'WARNING' ? 'bg-amber-950/40 border-amber-500' : 'bg-emerald-950/40 border-emerald-500')) : 'bg-gray-950/80 border-gray-800 opacity-70'}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-extrabold uppercase ${b.status === 'CRITICAL' ? 'bg-rose-500 text-white' : (b.status === 'WARNING' ? 'bg-amber-400 text-gray-950' : 'bg-emerald-400 text-gray-950')}`}>
                          {b.status}
                        </span>
                        <h3 className="font-bold text-white text-md">{b.name}</h3>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-gray-400">Probability:</span>
                        <span className="text-lg font-extrabold text-cyan-400">{b.probability}%</span>
                      </div>
                    </div>

                    <p className="text-xs text-gray-300 mt-2 leading-relaxed">
                      {b.description}
                    </p>

                    {/* Required Interventions for this branch */}
                    {b.interventions_required && b.interventions_required.length > 0 && (
                      <div className="mt-3 bg-gray-900/90 p-3 rounded-lg border border-gray-800/80">
                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Recommended AI Interventions:
                        </p>
                        <ul className="space-y-1">
                          {b.interventions_required.map((act, i) => (
                            <li key={i} className="text-xs text-gray-200 flex items-start gap-2">
                              <span className="text-cyan-400 mt-0.5">&bull;</span>
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Groq Analytical Engine & Google Gemini Report */}
        <div className="space-y-6">
          {/* Stage 1: Groq Analytical Card */}
          <div className="glass-card p-5 border-blue-500/30">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-blue-400" /> Stage 1: Groq Analytical Brain
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300">
                Llama-3.3-70B / Kimi-k2
              </span>
            </div>
            <div className="space-y-3 text-xs text-gray-300">
              <div className="p-3 bg-gray-950 rounded-lg border border-gray-800">
                <span className="text-gray-400 block">Confidence Score</span>
                <strong className="text-lg text-blue-400">{((groqData.confidence_score || 0.94) * 100).toFixed(0)}%</strong>
              </div>
              <div className="p-3 bg-gray-950 rounded-lg border border-gray-800">
                <span className="text-gray-400 block font-semibold mb-1">Compound Correlations Identified:</span>
                <ul className="space-y-1.5">
                  {(groqData.compound_correlations || [
                    "Carbon Monoxide (CO) concentration at 85+ ppm in Coke Oven Battery East (Z1) co-occurs with active Hot Work welding permit PTW-8834.",
                    "Exhaust fan damper maintenance restriction has reduced gas evacuation rate by 35%."
                  ]).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5 leading-relaxed text-gray-300">
                      <span className="text-blue-400 mt-0.5">&bull;</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Stage 2: Google Gemini Executive Report Card */}
          <div className="glass-card p-5 border-cyan-500/30">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-cyan-400" /> Stage 2: Google Gemini Report
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300">
                Gemini-3.5-Flash
              </span>
            </div>
            <div className="space-y-3 text-xs text-gray-300">
              <div className="p-3 bg-gray-950 rounded-lg border border-gray-800">
                <span className="text-gray-400 font-semibold block mb-1">Executive Briefing:</span>
                <p className="leading-relaxed text-gray-200">
                  {geminiData.executive_summary || "Continuous AI monitoring active. Operational metrics nominal."}
                </p>
              </div>

              {geminiData.regulatory_compliance_audit && (
                <div className="p-3 bg-gray-950 rounded-lg border border-gray-800">
                  <span className="text-gray-400 font-semibold block mb-1.5">Statutory Audit Findings:</span>
                  <div className="space-y-1.5">
                    {Object.entries(geminiData.regulatory_compliance_audit).map(([framework, status], i) => (
                      <div key={i} className="text-[11px]">
                        <strong className="text-cyan-400">{framework.replace(/_/g, ' ')}:</strong>{' '}
                        <span className={status.includes('VIOLATION') || status.includes('CRITICAL') || status.includes('BREACH') ? 'text-rose-400' : 'text-gray-300'}>{status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
