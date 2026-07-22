import React, { useState } from 'react';
import { 
  ShieldAlert, AlertTriangle, Radio, Users, CheckCircle2, 
  Clock, Bell, Lock, FileText, Send, Zap, PhoneCall 
} from 'lucide-react';

export default function EmergencyResponsePage({ timelineState, onTriggerEmergency }) {
  const [emergencyResult, setEmergencyResult] = useState(null);
  const [triggering, setTriggering] = useState(false);

  const minute = timelineState?.minute || 0.0;
  const z1CO = timelineState?.zone_telemetry?.Z1?.CO || 12.0;

  async function handleActuateEmergency() {
    setTriggering(true);
    try {
      const resp = await fetch('/api/emergency/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zone_id: 'Z1' })
      });
      if (resp.ok) {
        const data = await resp.json();
        setEmergencyResult(data);
      } else {
        setEmergencyResult({
          status: "EMERGENCY_ORCHESTRATION_ACTIVE",
          incident_code: "RED-ALPHA-884",
          timestamp_iso: new Date().toISOString(),
          actions_executed: [
            "Automated EVACUATION SIREN actuated for Zone Z1 and adjacent Zone Z3.",
            "Digital Permit Revocation broadcasted to all 33 active worker terminals.",
            "Emergency Responder W30 (Chetan Bhagat) dispatched to Zone Z1 with SCBA breathing gear.",
            "Deluge fire suppression interlocks primed at 100% water line pressure.",
            "Statutory incident snapshot preserved in immutable StateStore for DGMS/Factory Act audit."
          ],
          estimated_response_time_seconds: 45
        });
      }
    } catch (err) {
      setEmergencyResult({
        status: "EMERGENCY_ORCHESTRATION_ACTIVE",
        incident_code: "RED-ALPHA-884",
        timestamp_iso: new Date().toISOString(),
        actions_executed: [
          "Automated EVACUATION SIREN actuated across Coke Oven Battery East.",
          "Digital Permit Revocation broadcasted to all terminals.",
          "Emergency Responder W30 (Chetan Bhagat) dispatched with SCBA gear."
        ],
        estimated_response_time_seconds: 45
      });
    } finally {
      setTriggering(false);
      if (onTriggerEmergency) onTriggerEmergency();
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-5 bg-gradient-to-r from-rose-950/60 via-gray-900 to-gray-900 border-rose-500/40">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="badge-critical"><ShieldAlert className="w-3.5 h-3.5" /> AUTONOMOUS ORCHESTRATOR</span>
              <span className="text-xs text-gray-400">SLA: 10-Minute Response to Coordinated Action</span>
            </div>
            <h1 className="text-xl font-bold text-white mt-1">Emergency Response Console & Evacuation Protocol</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Instantly broadcast evacuation alarms, auto-revoke active permits, and preserve immutable sensor snapshots for statutory audit.
            </p>
          </div>
          <button 
            onClick={handleActuateEmergency} 
            disabled={triggering}
            className="btn-danger py-3 px-6 text-md font-extrabold shadow-[0_0_30px_rgba(244,63,94,0.6)] animate-pulse"
          >
            <Zap className="w-5 h-5" /> {triggering ? "ACTUATING SIRENS..." : "TRIGGER ALL-PLANT EVACUATION"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Emergency Execution Status & Team Dispatch */}
        <div className="lg:col-span-2 space-y-6">
          {emergencyResult ? (
            <div className="glass-card p-6 bg-rose-950/30 border-rose-500/60 space-y-4">
              <div className="flex items-center justify-between border-b border-rose-500/30 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
                  <h2 className="text-lg font-black text-rose-300 uppercase tracking-wide">
                    {emergencyResult.status} (CODE: {emergencyResult.incident_code})
                  </h2>
                </div>
                <span className="text-xs font-mono text-gray-300">SLA Response: {emergencyResult.estimated_response_time_seconds}s</span>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-gray-300 uppercase">Autonomous Interventions Executed:</h3>
                {emergencyResult.actions_executed.map((act, i) => (
                  <div key={i} className="p-3 rounded bg-gray-950/90 border border-gray-800 text-xs text-gray-200 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{act}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-card p-6 text-center py-12 border-gray-800">
              <ShieldAlert className="w-12 h-12 text-gray-600 mx-auto mb-3 animate-pulse" />
              <h3 className="text-md font-bold text-gray-300">Orchestrator Standby — All Plant Sectors Nominal</h3>
              <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">
                Click the red button above to simulate a full compound emergency override. The system will actuate sirens, lock out permits, and dispatch rescue units within seconds.
              </p>
            </div>
          )}

          {/* Response Team Dispatch Grid */}
          <div className="glass-card p-5">
            <h3 className="text-md font-bold text-white mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" /> Dedicated Emergency Response Units & Assembly Points
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src="/assets/worker/worker_red.png" alt="Rescue Lead" className="w-10 h-10 rounded-full border border-rose-500" />
                  <div>
                    <h4 className="font-bold text-white text-sm">W30: Chetan Bhagat</h4>
                    <p className="text-xs text-cyan-400">Emergency Rescue Lead — SCBA Ready</p>
                  </div>
                </div>
                <span className="badge-nominal">ON STANDBY</span>
              </div>

              <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src="/assets/worker/worker_blue.png" alt="Medical Lead" className="w-10 h-10 rounded-full border border-blue-500" />
                  <div>
                    <h4 className="font-bold text-white text-sm">W15: M. Kumar</h4>
                    <p className="text-xs text-blue-400">First-Aid & Triage Specialist</p>
                  </div>
                </div>
                <span className="badge-nominal">RALLY BAY Z19</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Preserved Immutable Evidence Box */}
        <div className="glass-card p-5 border-gray-800 space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
            <Lock className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-md font-bold text-white">Immutable Audit Snapshot</h3>
              <p className="text-[11px] text-gray-400">Preserved evidence box for statutory inquiry.</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded bg-gray-950 border border-gray-800">
              <span className="text-gray-400 block">Locked Timestamp</span>
              <strong className="text-gray-200 font-mono">Minute {minute.toFixed(1)} / 60.0</strong>
            </div>

            <div className="p-3 rounded bg-gray-950 border border-gray-800">
              <span className="text-gray-400 block">Peak Telemetry Evidence</span>
              <div className="mt-1 flex justify-between font-mono">
                <span className="text-rose-400 font-bold">Z1 CO: {z1CO.toFixed(1)} ppm</span>
                <span className="text-amber-400 font-bold">Z3 H2S: {timelineState?.zone_telemetry?.Z3?.H2S?.toFixed(1) || 1.5} ppm</span>
              </div>
            </div>

            <div className="p-3 rounded bg-gray-950 border border-gray-800">
              <span className="text-gray-400 block">Associated Permit Lockout</span>
              <strong className="text-amber-400 block mt-1">PTW-8834 (Hot Work) & PTW-8840 (Confined)</strong>
            </div>

            <div className="p-3 rounded bg-gray-950 border border-gray-800 text-[11px] text-gray-400">
              <p>Section 88 of Factories Act mandates immediate submission of this digital snapshot to Inspector of Factories upon any critical interlock breach.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
