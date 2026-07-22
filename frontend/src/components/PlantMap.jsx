import React from 'react';

const ZONES_CONFIG = [
  {id: "Z1", name: "Blast Furnace Area", x: 0, y: 0, w: 1000, h: 800},
  {id: "Z2", name: "Coke Oven Battery", x: 1200, y: 0, w: 1200, h: 800},
  {id: "Z3", name: "Continuous Casting", x: 0, y: 1000, w: 1500, h: 1000},
  {id: "Z4", name: "Rolling Mill", x: 1700, y: 1000, w: 2000, h: 1000},
  {id: "Z5", name: "Logistics Yard", x: 0, y: 2100, w: 3800, h: 400},
];
const MAP_W = 4000;
const MAP_H = 2500;

function getRiskColor(severity) {
  if (!severity) return 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400';
  const level = typeof severity === 'string' ? severity : severity.value || severity;
  
  if (level === 4 || level === 'EXTREME' || level === 'CRITICAL') return 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)] bg-red-500/20 text-red-400';
  if (level === 3 || level === 'HIGH') return 'border-orange-500 bg-orange-500/20 text-orange-400';
  if (level === 2 || level === 'MEDIUM') return 'border-yellow-500 bg-yellow-500/20 text-yellow-400';
  return 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400';
}

export default function PlantMap({ workers, zones }) {
  return (
    <div className="w-full h-full relative border border-gray-800 rounded-lg overflow-hidden bg-gray-900/80">
      {/* Draw Zones */}
      {ZONES_CONFIG.map(z => {
        const liveZone = zones[z.id] || {};
        const colorClasses = getRiskColor(liveZone.severity);
        
        const left = (z.x / MAP_W) * 100;
        const top = (z.y / MAP_H) * 100;
        const width = (z.w / MAP_W) * 100;
        const height = (z.h / MAP_H) * 100;

        return (
          <div 
            key={z.id}
            className={`absolute border-2 rounded-md transition-colors duration-500 flex flex-col justify-center items-center ${colorClasses}`}
            style={{
              left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`
            }}
          >
            <span className="font-bold tracking-wide uppercase text-sm opacity-80">{z.name}</span>
            {liveZone.risk_score && (
              <span className="text-xs font-mono mt-1 opacity-90">Risk: {liveZone.risk_score.toFixed(0)}</span>
            )}
          </div>
        );
      })}

      {/* Draw Workers */}
      {Object.values(workers).map(w => {
        // Workers also use 4000x2500 coordinate space
        const left = (w.x / MAP_W) * 100;
        const top = (w.y / MAP_H) * 100;
        const isFatigued = w.fatigue_level > 70;
        
        return (
          <div
            key={w.worker_id}
            className={`absolute w-3 h-3 rounded-full transition-all duration-300 transform -translate-x-1/2 -translate-y-1/2 shadow-lg ${
              isFatigued ? 'bg-orange-500 animate-pulse' : 'bg-blue-400'
            }`}
            style={{ left: `${left}%`, top: `${top}%` }}
            title={`${w.worker_id} (${w.status})`}
          />
        );
      })}
    </div>
  );
}
