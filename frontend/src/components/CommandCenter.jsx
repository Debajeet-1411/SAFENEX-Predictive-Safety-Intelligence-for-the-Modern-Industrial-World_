import React, { useState } from 'react';
import { 
  ShieldAlert, Activity, Users, CheckCircle2, AlertTriangle, 
  TrendingUp, Radio, Clock, Eye, Zap, FileText, ArrowUpRight, ZoomIn 
} from 'lucide-react';

export default function CommandCenter({ 
  state, 
  onNavigate, 
  timelineState, 
  predictionTree, 
  aiAnalysis, 
  onTriggerEmergency 
}) {
  const [previewMode, setPreviewMode] = useState('pixel_sim'); // 'pixel_sim' or 'cards'
  const minute = timelineState?.minute || 0.0;
  const shiftName = timelineState?.shift_name || "Shift B (14:00 - 22:00)";
  const shiftStatus = timelineState?.shift_status || "Nominal Operations";
  const activeBranchId = predictionTree?.active_branch_id || "branch_a";
  
  // Calculate dynamic KPIs from state
  const workers = state?.workers || {};
  const activeWorkersCount = Object.keys(workers).length || 33;
  const avgFatigue = timelineState?.avg_worker_fatigue || 38.4;
  
  const z1CO = timelineState?.zone_telemetry?.Z1?.CO || 12.0;
  const z3H2S = timelineState?.zone_telemetry?.Z3?.H2S || 1.5;

  const safetyScore = activeBranchId === "branch_c" ? 64 : (activeBranchId === "branch_b" ? 82 : 98);
  const complianceScore = activeBranchId === "branch_c" ? 62 : (activeBranchId === "branch_b" ? 88 : 95);

  const alerts = timelineState?.milestone_events || [
    { minute: 0.0, type: "INFO", zone_id: "GLOBAL", title: "Shift B Operations Normal", desc: "All 20 zones nominal." }
  ];

  function openFullscreenSim() {
    const frame = document.getElementById('command_pixel_frame');
    if (frame && frame.requestFullscreen) {
      frame.requestFullscreen();
    } else {
      window.open('/simulation/industrial_facility_pixel_map.html', '_blank');
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header Banner / Executive Summary */}
      <div className="glass-card p-6 bg-gradient-to-r from-gray-900/90 via-gray-900/60 to-cyan-950/30 border-cyan-500/30">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 tracking-wider">
                SAFENEX DIGITAL TWIN LIVE
              </span>
              <span className="text-gray-400 text-sm flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-cyan-400" /> Sim Minute: <strong className="text-gray-200">{minute.toFixed(1)} / 60.0</strong> ({shiftName})
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white mt-2">
              SAFENEX — The Next Generation of Industrial Safety.
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              AI Compound Risk Intelligence Layer active across Visakhapatnam Steel Plant Complex. Continuous correlation of SCADA telemetry, PTW permits, and CCTV tracking.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => onNavigate('LIVE PLANT MAP')}
              className="btn-primary"
            >
              <Eye className="w-4 h-4" /> Live Digital Twin & Heatmap
            </button>
            <button 
              onClick={() => onNavigate('AI RISK INVESTIGATION')}
              className="btn-secondary"
            >
              <Activity className="w-4 h-4 text-cyan-400" /> AI Scrubber
            </button>
          </div>
        </div>
      </div>

      {/* Executive KPIs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Compound Safety Score</p>
              <p className={`text-3xl font-extrabold mt-2 ${safetyScore < 70 ? 'text-rose-500' : (safetyScore < 90 ? 'text-amber-400' : 'text-emerald-400')}`}>
                {safetyScore}%
              </p>
              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> +14% vs baseline industry avg
              </p>
            </div>
            <div className={`p-3 rounded-xl ${safetyScore < 70 ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
              <ShieldAlert className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="glass-card p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Statutory Compliance</p>
              <p className={`text-3xl font-extrabold mt-2 ${complianceScore < 75 ? 'text-rose-400' : 'text-cyan-400'}`}>
                {complianceScore}%
              </p>
              <p className="text-xs text-gray-400 mt-1">
                OISD / DGMS / Factory Act 1948
              </p>
            </div>
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="glass-card p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Workers & PPE</p>
              <p className="text-3xl font-extrabold text-white mt-2">
                {activeWorkersCount} <span className="text-xs font-normal text-gray-400">Tracked</span>
              </p>
              <p className="text-xs text-emerald-400 mt-1">
                98.5% PPE Compliance
              </p>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="glass-card p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Prediction Trajectory</p>
              <div className="mt-2">
                {activeBranchId === "branch_c" ? (
                  <span className="badge-critical animate-pulse"><AlertTriangle className="w-3.5 h-3.5" /> CRITICAL BRANCH C</span>
                ) : activeBranchId === "branch_b" ? (
                  <span className="badge-warning"><AlertTriangle className="w-3.5 h-3.5" /> WARNING BRANCH B</span>
                ) : (
                  <span className="badge-nominal"><CheckCircle2 className="w-3.5 h-3.5" /> NOMINAL BRANCH A</span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-1.5 truncate">
                {predictionTree?.prediction_summary || "Trajectory stable across all sectors."}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
              <Radio className="w-6 h-6 animate-pulse" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Live Digital Twin Preview + AI Compound Alert Center */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Live Digital Map & Zone Overview */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-cyan-400" /> SAFENEX Live Interactive Digital Twin Preview
                </h2>
                <p className="text-xs text-gray-400">Real-time 2D simulation, zone status, and telemetry drift across critical bays.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={openFullscreenSim}
                  className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1 shadow"
                >
                  <ZoomIn className="w-3.5 h-3.5" /> Fullscreen 2D
                </button>
                <div className="bg-gray-950 p-1 rounded-lg border border-gray-800 flex gap-1">
                  <button
                    onClick={() => setPreviewMode('pixel_sim')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${previewMode === 'pixel_sim' ? 'bg-cyan-500 text-gray-950' : 'text-gray-400 hover:text-white'}`}
                  >
                    2D Simulation
                  </button>
                  <button
                    onClick={() => setPreviewMode('cards')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${previewMode === 'cards' ? 'bg-cyan-500 text-gray-950' : 'text-gray-400 hover:text-white'}`}
                  >
                    Zone Status Cards
                  </button>
                </div>
              </div>
            </div>

            {/* Simulated Live Visual Map Panel */}
            {previewMode === 'pixel_sim' ? (
              <div className="relative rounded-xl border border-gray-800 bg-black p-1 h-[380px] overflow-hidden flex flex-col">
                <iframe
                  id="command_pixel_frame"
                  src="/simulation/industrial_facility_pixel_map.html"
                  title="SAFENEX 2D Industrial Pixel Map"
                  className="w-full h-full rounded-lg border-0"
                />
              </div>
            ) : (
            <div className="relative rounded-xl border border-gray-800 bg-gray-950 p-6 h-[380px] overflow-hidden flex flex-col justify-between scanline-effect">
              {/* Background isometric grid styling */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293710_1px,transparent_1px),linear-gradient(to_bottom,#1f293710_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
              
              {/* Zone Cards Grid inside preview */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 z-10">
                {/* Zone Z1 */}
                <div 
                  onClick={() => onNavigate('LIVE PLANT MAP')}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${z1CO > 80 ? 'bg-rose-950/40 border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.3)]' : (z1CO > 35 ? 'bg-amber-950/40 border-amber-500/60' : 'bg-gray-900/70 border-gray-800')}`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-gray-300">
                    <span>Z1: Coke Battery East</span>
                    <span className={z1CO > 80 ? 'text-rose-400 font-extrabold' : (z1CO > 35 ? 'text-amber-400' : 'text-emerald-400')}>
                      {z1CO.toFixed(0)} ppm CO
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1 flex justify-between">
                    <span>Workers: 8</span>
                    <span>Permit: Hot Work</span>
                  </div>
                </div>

                {/* Zone Z3 */}
                <div 
                  onClick={() => onNavigate('LIVE PLANT MAP')}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${z3H2S > 20 ? 'bg-rose-950/40 border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.3)]' : (z3H2S > 8 ? 'bg-amber-950/40 border-amber-500/60' : 'bg-gray-900/70 border-gray-800')}`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-gray-300">
                    <span>Z3: By-Product Pit</span>
                    <span className={z3H2S > 20 ? 'text-rose-400 font-extrabold' : (z3H2S > 8 ? 'text-amber-400' : 'text-emerald-400')}>
                      {z3H2S.toFixed(1)} ppm H2S
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1 flex justify-between">
                    <span>Workers: 5</span>
                    <span>Permit: Confined</span>
                  </div>
                </div>

                {/* Zone Z7 */}
                <div className="p-3 rounded-lg border bg-gray-900/70 border-gray-800 cursor-pointer">
                  <div className="flex items-center justify-between text-xs font-bold text-gray-300">
                    <span>Z7: Blast Furnace Bay</span>
                    <span className="text-emerald-400">18 ppm CO</span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1 flex justify-between">
                    <span>Workers: 12</span>
                    <span>Permit: None</span>
                  </div>
                </div>
              </div>

              {/* Bottom status bar of live map */}
              <div className="z-10 flex items-center justify-between bg-gray-900/90 border border-gray-800 px-4 py-2.5 rounded-lg">
                <div className="flex items-center gap-2 text-xs text-gray-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>CCTV PPE Compliance: <strong>98.5%</strong></span>
                  <span className="mx-2 text-gray-600">|</span>
                  <span>Exhaust Dampers: <strong className={minute >= 15 ? 'text-amber-400' : 'text-emerald-400'}>{minute >= 15 ? '65% (Maintenance)' : '100% Nominal'}</strong></span>
                </div>
                <button 
                  onClick={() => onNavigate('LIVE PLANT MAP')}
                  className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
                >
                  Explore 20 Zones &rarr;
                </button>
              </div>
            </div>
            )}
          </div>

          {/* Shift & Active Operations Summary */}
          <div className="glass-card p-5">
            <h3 className="text-md font-bold text-white mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" /> Shift Handoff & Supervisory Log
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-3.5 rounded-lg bg-gray-950 border border-gray-800">
                <span className="text-xs text-gray-400 block">Current Schedule</span>
                <strong className="text-white mt-0.5 block">{shiftName}</strong>
                <span className="text-xs text-cyan-400 mt-1 block">{shiftStatus}</span>
              </div>
              <div className="p-3.5 rounded-lg bg-gray-950 border border-gray-800">
                <span className="text-xs text-gray-400 block">Active High-Risk Permits</span>
                <strong className="text-white mt-0.5 block">{timelineState?.active_permits?.length || 2} Active Permits</strong>
                <span className="text-xs text-amber-400 mt-1 block">PTW-8834 (Hot Work) & PTW-8840 (Confined)</span>
              </div>
              <div className="p-3.5 rounded-lg bg-gray-950 border border-gray-800">
                <span className="text-xs text-gray-400 block">Emergency Response Team</span>
                <strong className="text-white mt-0.5 block">W30 Chetan Bhagat (Lead)</strong>
                <span className="text-xs text-emerald-400 mt-1 block">SCBA Gear Ready — 45s Response SLA</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Live Alerts Feed & Groq Intelligence Brief */}
        <div className="space-y-6">
          {/* Live Alerts Stream */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Live Compound Alerts
              </h3>
              <span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded">
                {alerts.length} Events
              </span>
            </div>
            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {alerts.map((evt, idx) => (
                <div 
                  key={idx} 
                  className={`p-3 rounded-lg border text-xs ${evt.type === 'CRITICAL' ? 'bg-rose-950/40 border-rose-500/50 text-rose-200' : (evt.type === 'DANGER' ? 'bg-amber-950/40 border-amber-500/50 text-amber-200' : (evt.type === 'WARNING' ? 'bg-amber-900/20 border-amber-600/40 text-amber-300' : 'bg-gray-950 border-gray-800 text-gray-300'))}`}
                >
                  <div className="flex items-center justify-between font-bold mb-1">
                    <span>{evt.title} ({evt.zone_id})</span>
                    <span className="text-[10px] opacity-80">Min {evt.minute}</span>
                  </div>
                  <p className="opacity-90 leading-relaxed">{evt.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Groq + Gemini AI Brief Summary */}
          <div className="glass-card p-5 border-cyan-500/30">
            <h3 className="text-md font-bold text-white flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-cyan-400" /> Dual-Model AI Intelligence Summary
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed bg-gray-950 p-3 rounded-lg border border-gray-800">
              {aiAnalysis?.gemini_report?.executive_summary || 
               "Continuous Groq + Gemini monitoring active. No critical deviations detected at current minute."}
            </p>
            <div className="mt-3 flex gap-2">
              <button 
                onClick={() => onNavigate('AI RISK INVESTIGATION')}
                className="btn-primary w-full justify-center text-xs py-2"
              >
                Deep AI Investigation & Scrubber &rarr;
              </button>
            </div>
          </div>

          {/* Quick Emergency Trigger Box */}
          <div className="glass-card p-4 bg-rose-950/20 border-rose-500/40">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-rose-400">Emergency Orchestrator</h4>
                <p className="text-[11px] text-gray-400">1-click autonomous evacuation & permit cutoff.</p>
              </div>
              <button 
                onClick={() => onNavigate('EMERGENCY RESPONSE')}
                className="btn-danger text-xs px-3 py-1.5"
              >
                Open Console
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
