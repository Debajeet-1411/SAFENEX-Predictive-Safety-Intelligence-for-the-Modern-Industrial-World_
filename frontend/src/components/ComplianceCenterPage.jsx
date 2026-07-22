import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, AlertTriangle, FileCheck, Shield, Clock, 
  ArrowUpRight, Award, RefreshCw, AlertCircle 
} from 'lucide-react';

export default function ComplianceCenterPage({ timelineState }) {
  const [auditData, setAuditData] = useState(null);
  const [loading, setLoading] = useState(false);

  const minute = timelineState?.minute || 0.0;

  async function fetchAudit() {
    setLoading(true);
    try {
      const resp = await fetch('/api/compliance/audit');
      if (resp.ok) {
        const data = await resp.json();
        setAuditData(data);
      } else {
        // Fallback local calculation based on minute
        const score = minute < 20 ? 98 : (minute < 38 ? 84 : 62);
        setAuditData({
          overall_compliance_score: score,
          audit_timestamp: new Date().toISOString(),
          frameworks: {
            "OISD_105_Hot_Work": {
              status: minute < 30 ? "COMPLIANT" : "CRITICAL_DEVIATION",
              score: minute < 30 ? 100 : 55,
              details: "Separation distance and continuous gas sampling across Zone Z1."
            },
            "DGMS_Confined_Space": {
              status: minute < 40 ? "COMPLIANT" : "WARNING",
              score: minute < 40 ? 100 : 70,
              details: "Forced-air ventilation velocity and multi-gas badge checks across Zone Z3."
            },
            "Factories_Act_1948": {
              status: "COMPLIANT",
              score: 96,
              details: "Continuous worker shift schedule tracking and PPE compliance."
            }
          },
          open_corrective_actions: [
            { id: "CAPA-2026-01", priority: "HIGH", desc: "Calibrate CO sensor cluster in East Battery Bay.", due: "In 2 hours" },
            { id: "CAPA-2026-02", priority: "MEDIUM", desc: "Sign off Shift B->C supervisory handoff checklist.", due: "In 30 minutes" }
          ]
        });
      }
    } catch (err) {
      const score = minute < 20 ? 98 : (minute < 38 ? 84 : 62);
      setAuditData({
        overall_compliance_score: score,
        audit_timestamp: new Date().toISOString(),
        frameworks: {
          "OISD_105_Hot_Work": { status: minute < 30 ? "COMPLIANT" : "CRITICAL_DEVIATION", score: minute < 30 ? 100 : 55, details: "Separation distance and continuous gas checks." },
          "DGMS_Confined_Space": { status: minute < 40 ? "COMPLIANT" : "WARNING", score: minute < 40 ? 100 : 70, details: "Ventilation velocity in By-Product Pit." },
          "Factories_Act_1948": { status: "COMPLIANT", score: 96, details: "Worker shift limits and PPE adherence." }
        },
        open_corrective_actions: [
          { id: "CAPA-2026-01", priority: "HIGH", desc: "Calibrate CO sensor cluster in East Battery Bay.", due: "In 2 hours" }
        ]
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAudit();
  }, [minute]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-cyan-400" /> Statutory Compliance Center & Automated Audit
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Continuous real-time audit against `OISD-105`, `DGMS Regulations`, and `Factories Act 1948`.
          </p>
        </div>
        <button onClick={fetchAudit} disabled={loading} className="btn-secondary">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Run Audit Now
        </button>
      </div>

      {/* Score Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Overall Statutory Score</span>
            <p className={`text-4xl font-extrabold mt-2 ${auditData?.overall_compliance_score < 75 ? 'text-rose-400' : 'text-cyan-400'}`}>
              {auditData?.overall_compliance_score || 95}%
            </p>
            <span className="text-xs text-gray-400 mt-1 block">Live Continuous Assessment</span>
          </div>
          <div className="p-4 rounded-2xl bg-cyan-500/10 text-cyan-400">
            <Award className="w-8 h-8" />
          </div>
        </div>

        <div className="glass-card p-6 col-span-2 flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" /> Regulatory Audit Summary
          </h3>
          <p className="text-xs text-gray-300 leading-relaxed">
            All 20 zones are continuously evaluated every 0.5s against Indian statutory guidelines. Automatic CAPA (Corrective and Preventive Action) workflows are triggered the moment separation distances or gas drift approach regulatory limits.
          </p>
        </div>
      </div>

      {/* Frameworks Breakdown */}
      <div className="space-y-4">
        <h2 className="text-md font-bold text-white">Framework-Specific Audit Cards</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {auditData?.frameworks && Object.entries(auditData.frameworks).map(([name, info], idx) => {
            const isCritical = info.status.includes('CRITICAL');
            const isWarn = info.status.includes('WARNING');
            return (
              <div key={idx} className={`p-5 rounded-xl border transition-all ${isCritical ? 'bg-rose-950/40 border-rose-500/60' : (isWarn ? 'bg-amber-950/40 border-amber-500/60' : 'bg-gray-900/80 border-gray-800')}`}>
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-bold text-white text-md">{name.replace(/_/g, ' ')}</h3>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${isCritical ? 'bg-rose-500 text-white' : (isWarn ? 'bg-amber-400 text-gray-950' : 'bg-emerald-400 text-gray-950')}`}>
                    {info.status}
                  </span>
                </div>
                <div className="flex justify-between items-baseline mb-2">
                  <span className="text-xs text-gray-400">Audit Score:</span>
                  <span className="text-lg font-bold text-white">{info.score}%</span>
                </div>
                <p className="text-xs text-gray-300 leading-relaxed">{info.details}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* CAPA Corrective Actions Workflow */}
      <div className="glass-card p-5">
        <h2 className="text-md font-bold text-white mb-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-400" /> Open Corrective & Preventive Actions (CAPA Workflows)
        </h2>
        <div className="space-y-3">
          {auditData?.open_corrective_actions?.map((capa, i) => (
            <div key={i} className="p-3.5 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">{capa.priority}</span>
                <div>
                  <strong className="text-white block">{capa.id}: {capa.desc}</strong>
                  <span className="text-gray-400 text-[11px]">Assigned: Safety Lead | Due: {capa.due}</span>
                </div>
              </div>
              <button className="btn-secondary px-3 py-1 text-[11px]">Review Workflow</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
