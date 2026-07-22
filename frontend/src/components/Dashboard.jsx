import React from 'react';
import { Shield, Users, AlertTriangle, Activity, Zap, CheckCircle } from 'lucide-react';
import PlantMap from './PlantMap';
import RiskHeatmap from './RiskHeatmap';
import { Timeline, WorkerPanel, SensorPanel, AIPanel } from './Panels';

export default function Dashboard({ state, timeline, readyState, ReadyState }) {
  const { workers, zones, sensors, incidents, permits } = state;

  const totalWorkers = Object.keys(workers).length;
  const activeIncidents = Object.keys(incidents).length;
  const activePermits = Object.values(permits).filter(p => p.status === 1).length; // 1=ACTIVE
  const criticalAlerts = Object.values(zones).reduce((acc, z) => acc + (z.active_alert_count || 0), 0);
  const avgRisk = Object.values(zones).length > 0 
    ? Object.values(zones).reduce((acc, z) => acc + (z.risk_score || 0), 0) / Object.values(zones).length 
    : 0;

  const connectionStatus = {
    [ReadyState.CONNECTING]: 'Connecting...',
    [ReadyState.OPEN]: 'Live',
    [ReadyState.CLOSING]: 'Closing...',
    [ReadyState.CLOSED]: 'Offline',
    [ReadyState.UNINSTANTIATED]: 'Uninstantiated',
  }[readyState] || 'Unknown';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header className="flex justify-between items-center mb-2">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
            SAFENEX Digital Twin
          </h1>
          <p className="text-gray-400 text-sm mt-1">The Next Generation of Industrial Safety.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 glass-panel px-4 py-2">
            <span className="relative flex h-3 w-3">
              {readyState === ReadyState.OPEN && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${readyState === ReadyState.OPEN ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
            </span>
            <span className="text-sm font-medium text-gray-300">{connectionStatus}</span>
          </div>
        </div>
      </header>

      {/* Top Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard title="Total Workers" value={totalWorkers} icon={<Users className="text-blue-400" />} />
        <StatCard title="Active Incidents" value={activeIncidents} icon={<AlertTriangle className="text-red-400" />} highlight={activeIncidents > 0} />
        <StatCard title="Critical Alerts" value={criticalAlerts} icon={<Activity className="text-orange-400" />} highlight={criticalAlerts > 0} />
        <StatCard title="Active Permits" value={activePermits} icon={<CheckCircle className="text-emerald-400" />} />
        <StatCard title="Plant Risk Score" value={avgRisk.toFixed(1)} icon={<Shield className="text-purple-400" />} />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[800px]">
        {/* Left Column: Map */}
        <div className="lg:col-span-2 glass-panel flex flex-col h-full">
          <div className="p-4 border-b border-gray-800">
            <h2 className="text-lg font-semibold flex items-center gap-2"><Activity size={18} /> Live Plant Map</h2>
          </div>
          <div className="flex-1 p-4 relative bg-gray-950/50">
            <PlantMap workers={workers} zones={zones} />
          </div>
        </div>

        {/* Right Column: Heatmap & Sensors */}
        <div className="flex flex-col gap-6 h-full">
          <div className="glass-panel flex-1 flex flex-col min-h-[300px]">
            <div className="p-4 border-b border-gray-800">
              <h2 className="text-lg font-semibold flex items-center gap-2"><Zap size={18} /> Risk Heatmap</h2>
            </div>
            <div className="flex-1 p-4">
              <RiskHeatmap zones={zones} />
            </div>
          </div>
          <div className="glass-panel flex-1 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-gray-800">
              <h2 className="text-lg font-semibold flex items-center gap-2"><Activity size={18} /> Sensor Telemetry</h2>
            </div>
            <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
              <SensorPanel sensors={sensors} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[400px]">
        <div className="glass-panel overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-800">
            <h2 className="text-lg font-semibold">Incident Timeline</h2>
          </div>
          <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
            <Timeline events={timeline} />
          </div>
        </div>
        <div className="glass-panel overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-800">
            <h2 className="text-lg font-semibold">Worker Monitoring</h2>
          </div>
          <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
            <WorkerPanel workers={workers} />
          </div>
        </div>
        <div className="glass-panel overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-800 bg-gradient-to-r from-blue-900/20 to-purple-900/20">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-blue-400"><Zap size={18} /> Safety Analyst AI</h2>
          </div>
          <div className="flex-1 p-4 overflow-y-auto custom-scrollbar bg-gradient-to-r from-blue-900/10 to-purple-900/10">
            <AIPanel incidents={incidents} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, highlight }) {
  return (
    <div className={`glass-panel p-5 flex items-center justify-between transition-all duration-300 ${highlight ? 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : ''}`}>
      <div>
        <p className="text-sm font-medium text-gray-400 mb-1">{title}</p>
        <p className="text-3xl font-bold text-gray-100">{value}</p>
      </div>
      <div className="p-3 bg-gray-800/80 rounded-xl">
        {icon}
      </div>
    </div>
  );
}
