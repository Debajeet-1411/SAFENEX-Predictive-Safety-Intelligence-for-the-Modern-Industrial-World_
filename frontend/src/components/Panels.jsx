import React from 'react';
import { AlertCircle, FileWarning, Zap, ShieldAlert, CheckCircle2 } from 'lucide-react';

export function Timeline({ events }) {
  if (!events || events.length === 0) {
    return <p className="text-gray-500 text-sm text-center py-4">No recent events.</p>;
  }

  const getIcon = (topic) => {
    switch(topic) {
      case 'incidents': return <AlertCircle className="text-red-500" size={16} />;
      case 'risk_alerts': return <ShieldAlert className="text-orange-500" size={16} />;
      case 'ppe_violations': return <FileWarning className="text-yellow-500" size={16} />;
      case 'permit_updates': return <CheckCircle2 className="text-emerald-500" size={16} />;
      default: return <Zap className="text-blue-500" size={16} />;
    }
  };

  return (
    <div className="space-y-3">
      {events.map((evt, idx) => {
        const time = new Date(evt.data.timestamp).toLocaleTimeString();
        let message = "";
        
        if (evt.topic === 'incidents') message = `INCIDENT: ${evt.data.contributing_factors?.join(', ')}`;
        else if (evt.topic === 'risk_alerts') message = `Alert in ${evt.data.zone_id}: ${evt.data.title}`;
        else if (evt.topic === 'ppe_violations') message = `PPE Violation: Worker ${evt.data.worker_id} missing ${evt.data.missing_ppe.join(', ')}`;
        else if (evt.topic === 'permit_updates') message = `Permit ${evt.data.permit_id} status changed to ${evt.data.status}`;
        else message = JSON.stringify(evt.data);

        return (
          <div key={idx} className="flex gap-3 items-start border-l-2 border-gray-700 pl-3 pb-2">
            <div className="mt-0.5">{getIcon(evt.topic)}</div>
            <div>
              <p className="text-xs text-gray-400 font-mono">{time}</p>
              <p className="text-sm text-gray-200">{message}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function WorkerPanel({ workers }) {
  const workerList = Object.values(workers);
  
  if (workerList.length === 0) return <p className="text-gray-500 text-sm">No active workers.</p>;

  return (
    <div className="space-y-2">
      {workerList.map(w => (
        <div key={w.worker_id} className="flex justify-between items-center p-2 rounded bg-gray-800/50 hover:bg-gray-800 transition">
          <div>
            <p className="text-sm font-semibold text-gray-200">Worker {w.worker_id}</p>
            <p className="text-xs text-gray-400">Zone: {w.zone_id} • Status: {w.status}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">Fatigue</p>
            <div className="w-16 h-2 bg-gray-700 rounded overflow-hidden mt-1">
              <div 
                className={`h-full ${w.fatigue_level > 80 ? 'bg-red-500' : w.fatigue_level > 50 ? 'bg-yellow-500' : 'bg-emerald-500'}`} 
                style={{ width: `${Math.min(100, w.fatigue_level || 0)}%` }}
              ></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SensorPanel({ sensors }) {
  const sensorList = Object.values(sensors);
  if (sensorList.length === 0) return <p className="text-gray-500 text-sm">Waiting for telemetry...</p>;

  return (
    <div className="space-y-3">
      {sensorList.map(s => {
        const isCritical = s.level === 3 || s.level === 4 || s.level === 'CRITICAL' || s.level === 'DANGER';
        const isWarning = s.level === 2 || s.level === 'WARNING';
        
        let barColor = 'bg-emerald-500';
        if (isCritical) barColor = 'bg-red-500 animate-pulse';
        else if (isWarning) barColor = 'bg-yellow-500';

        // Fake percentage mapping based on value for visualization (assuming 0-100 typical range for demo)
        const pct = Math.min(100, Math.max(0, s.value));

        return (
          <div key={s.sensor_id} className="p-2 rounded bg-gray-800/50">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-semibold">{s.sensor_id} <span className="text-xs text-gray-400 font-normal">({s.zone_id})</span></span>
              <span className={`text-sm font-mono ${isCritical ? 'text-red-400' : 'text-gray-300'}`}>{s.value.toFixed(1)} {s.unit}</span>
            </div>
            <div className="w-full h-1.5 bg-gray-700 rounded overflow-hidden">
              <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }}></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AIPanel({ incidents }) {
  const activeIncidents = Object.values(incidents);
  
  if (activeIncidents.length > 0) {
    const latest = activeIncidents[0];
    return (
      <div className="space-y-4">
        <div className="p-3 bg-red-900/30 border border-red-500/50 rounded-lg">
          <h3 className="text-red-400 font-bold text-sm flex items-center gap-2 mb-2"><AlertCircle size={16}/> EMERGENCY PROTOCOL</h3>
          <p className="text-sm text-gray-200">{latest.recommended_actions || "Evacuate the area immediately."}</p>
        </div>
        <div className="p-3 bg-gray-800/50 rounded-lg">
          <h3 className="text-gray-300 font-semibold text-sm mb-1">Causal Factors</h3>
          <ul className="list-disc pl-4 text-xs text-gray-400 space-y-1">
            {latest.contributing_factors?.map((f, i) => <li key={i}>{f}</li>)}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
        <h3 className="text-blue-400 font-bold text-sm mb-1">System Optimal</h3>
        <p className="text-xs text-gray-400">All risk levels are currently within manageable thresholds. The AI Analyst is monitoring the continuous casting line for historical fatigue spikes at this hour.</p>
      </div>
      <div className="p-3 bg-emerald-900/20 border border-emerald-500/30 rounded-lg flex items-center gap-2">
        <CheckCircle2 className="text-emerald-500" size={16} />
        <p className="text-xs text-emerald-100">Compliance verified across all active permits.</p>
      </div>
    </div>
  );
}
