import React, { useState } from 'react';
import { 
  FileText, CheckCircle2, AlertTriangle, ShieldAlert, Search, 
  Send, Bot, MapPin, Clock, Users, XCircle 
} from 'lucide-react';

export default function PermitIntelligencePage({ timelineState }) {
  const activePermits = timelineState?.active_permits || [
    { id: "PTW-2026-8821", permit_type: "Cold Work", zone_id: "Z1", status: "ACTIVE", description: "Exhaust fan seal inspection and damper calibration" },
    { id: "PTW-2026-8834", permit_type: "Hot Work", zone_id: "Z1", status: "SUSPENDED (AI Alert)", description: "Structural bracket welding on top battery rail near Coke Oven East" },
    { id: "PTW-2026-8840", permit_type: "Confined Space", zone_id: "Z3", status: "SUSPENDED (AI Alert)", description: "Slag drainage valve replacement inside By-Product Recovery Pit" }
  ];

  const [testZone, setTestZone] = useState('Z1');
  const [testType, setTestType] = useState('Hot Work');
  const [checkbotResult, setCheckbotResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleRunCheckbot(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const resp = await fetch('/api/permits/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zone_id: testZone, permit_type: testType })
      });
      if (resp.ok) {
        const data = await resp.json();
        setCheckbotResult(data);
      } else {
        // Fallback local logic
        setCheckbotResult({
          safe: testZone !== 'Z1' && testZone !== 'Z3',
          status: (testZone === 'Z1' || testZone === 'Z3') ? "DANGER — SIMULTANEOUS OPERATION FLAG" : "APPROVED WITH MONITORING",
          risk_score: (testZone === 'Z1' || testZone === 'Z3') ? 88.0 : 22.0,
          reasoning: (testZone === 'Z1' || testZone === 'Z3') ? `Cannot approve ${testType} in ${testZone} right now. Carbon Monoxide is elevated above safe separation thresholds due to damper maintenance.` : `No overlapping hazardous permits in ${testZone}.`,
          statutory_violation: (testZone === 'Z1' || testZone === 'Z3') ? "OISD-105 Section 4.2 / DGMS Regulation 142" : "None",
          recommended_action: (testZone === 'Z1' || testZone === 'Z3') ? "Postpone Hot Work until CO drops below 25 ppm." : "Maintain routine 30-minute logging."
        });
      }
    } catch (err) {
      setCheckbotResult({
        safe: false,
        status: "DANGER — SIMULTANEOUS OPERATION FLAG",
        risk_score: 88.0,
        reasoning: `Cannot approve ${testType} in ${testZone} during elevated CO drift. OISD separation distance (>15m) violated.`,
        statutory_violation: "OISD-105 Section 4.2",
        recommended_action: "Postpone Hot Work until continuous blower purge is verified."
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-5">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-amber-400" /> Digital Permit Board & AI Checkbot
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Automated Permit-to-Work (PTW) tracking with real-time AI interlocks to prevent dangerous simultaneous operations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Permit Board */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-md font-bold text-white flex items-center justify-between">
            <span>Active Digital Permits across Plant ({activePermits.length})</span>
            <span className="text-xs font-normal text-gray-400">OISD-105 Compliance Monitored</span>
          </h2>

          <div className="space-y-3">
            {activePermits.map((p) => {
              const isSuspended = p.status.includes('SUSPENDED');
              return (
                <div 
                  key={p.id}
                  className={`p-4 rounded-xl border transition-all ${isSuspended ? 'bg-rose-950/40 border-rose-500/60' : 'bg-gray-900/80 border-gray-800'}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${isSuspended ? 'bg-rose-500 text-white animate-pulse' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'}`}>
                        {p.status}
                      </span>
                      <strong className="text-white text-sm">{p.id} ({p.permit_type})</strong>
                    </div>
                    <span className="text-xs font-mono text-cyan-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> Zone: {p.zone_id}
                    </span>
                  </div>

                  <p className="text-xs text-gray-300 mt-2 leading-relaxed">
                    {p.description}
                  </p>

                  {isSuspended && (
                    <div className="mt-3 p-2 rounded.lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span><strong>AI Pre-Emptive Revocation:</strong> Permit suspended due to rising CO/H2S gas drift intersecting separation distance radius.</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 1 Col: AI Checkbot Simulator */}
        <div className="glass-card p-5 border-amber-500/30 space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
            <Bot className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-md font-bold text-white">AI Checkbot Simulator</h3>
              <p className="text-[11px] text-gray-400">Test what-if permit scenarios before approval.</p>
            </div>
          </div>

          <form onSubmit={handleRunCheckbot} className="space-y-3 text-xs">
            <div>
              <label className="block text-gray-400 font-semibold mb-1">Target Zone ID</label>
              <select 
                value={testZone} 
                onChange={(e) => setTestZone(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded p-2 text-white"
              >
                <option value="Z1">Zone Z1 (Coke Oven East — 85 ppm CO)</option>
                <option value="Z3">Zone Z3 (By-Product Pit — 25 ppm H2S)</option>
                <option value="Z7">Zone Z7 (Blast Furnace — 18 ppm CO)</option>
                <option value="Z12">Zone Z12 (Power Turbine — Nominal)</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-400 font-semibold mb-1">Proposed Permit Type</label>
              <select 
                value={testType} 
                onChange={(e) => setTestType(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded p-2 text-white"
              >
                <option value="Hot Work">Hot Work (Welding / Cutting)</option>
                <option value="Confined Space">Confined Space Entry</option>
                <option value="Cold Work">Cold Work Inspection</option>
                <option value="Electrical">Electrical Maintenance</option>
              </select>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="btn-primary w-full justify-center py-2 text-xs"
            >
              {loading ? "Evaluating AI Interlock..." : "Evaluate Simultaneous Operations"}
            </button>
          </form>

          {checkbotResult && (
            <div className={`p-4 rounded-xl border text-xs space-y-2 mt-4 ${checkbotResult.safe ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200' : 'bg-rose-950/40 border-rose-500/60 text-rose-200'}`}>
              <div className="flex items-center justify-between font-bold text-sm">
                <span>{checkbotResult.status}</span>
                <span>Score: {checkbotResult.risk_score}%</span>
              </div>
              <p className="leading-relaxed opacity-90">{checkbotResult.reasoning}</p>
              <div className="pt-2 border-t border-gray-800/80 space-y-1 text-[11px]">
                <p><strong>Statutory Rule:</strong> {checkbotResult.statutory_violation}</p>
                <p><strong>Action Required:</strong> {checkbotResult.recommended_action}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
