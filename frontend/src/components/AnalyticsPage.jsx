import React from 'react';
import { 
  TrendingUp, BarChart3, Activity, ShieldCheck, CheckCircle2, 
  Target, Zap, ArrowUpRight 
} from 'lucide-react';

export default function AnalyticsPage({ timelineState }) {
  const minute = timelineState?.minute || 0.0;
  
  // Simulated historical safety trend data points for chart
  const trendData = [
    { shift: "08:00", score: 96, incidents: 0 },
    { shift: "10:00", score: 94, incidents: 0 },
    { shift: "12:00", score: 98, incidents: 0 },
    { shift: "14:00 (Shift B)", score: 98, incidents: 0 },
    { shift: "14:15 (Damper Maint)", score: 88, incidents: 1 },
    { shift: "14:30 (Shift C Handoff)", score: 72, incidents: 2 },
    { shift: "14:45 (AI Alert)", score: minute >= 45 ? 64 : 84, incidents: minute >= 45 ? 3 : 1 }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-5">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-cyan-400" /> Executive Safety Analytics & Predictive Accuracy
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Historical safety trends, near-miss reduction metrics, and AI model verification accuracy across Visakhapatnam & Bokaro installations.
        </p>
      </div>

      {/* Top Gauge Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">AI Prediction Accuracy</span>
            <p className="text-4xl font-extrabold text-emerald-400 mt-2">92.4%</p>
            <span className="text-xs text-gray-400 mt-1 block">Verified across 1,200 simulated hours</span>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-400">
            <Target className="w-8 h-8" />
          </div>
        </div>

        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">False Negative Rate</span>
            <p className="text-4xl font-extrabold text-cyan-400 mt-2">0.02%</p>
            <span className="text-xs text-gray-400 mt-1 block">Zero-Harm Target Achieved</span>
          </div>
          <div className="p-4 rounded-2xl bg-cyan-500/10 text-cyan-400">
            <ShieldCheck className="w-8 h-8" />
          </div>
        </div>

        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pre-Emptive Lead Time Avg</span>
            <p className="text-4xl font-extrabold text-blue-400 mt-2">14.6m</p>
            <span className="text-xs text-gray-400 mt-1 block">Before hazardous threshold breach</span>
          </div>
          <div className="p-4 rounded-2xl bg-blue-500/10 text-blue-400">
            <Zap className="w-8 h-8" />
          </div>
        </div>
      </div>

      {/* Custom CSS Bar Chart for Shift Trend */}
      <div className="glass-card p-6 space-y-4">
        <h2 className="text-md font-bold text-white flex items-center justify-between">
          <span>Compound Safety Score Progression (Last 8 Hours)</span>
          <span className="text-xs font-normal text-gray-400">Real-time correlation across 20 zones</span>
        </h2>

        <div className="h-64 flex items-end justify-between gap-3 pt-8 pb-2 border-b border-gray-800">
          {trendData.map((d, i) => {
            const heightPct = Math.max(15, d.score);
            return (
              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-2 group">
                <span className="text-xs font-bold text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity">
                  {d.score}%
                </span>
                <div 
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-t-lg transition-all ${d.score < 75 ? 'bg-gradient-to-t from-rose-600 to-rose-400' : (d.score < 90 ? 'bg-gradient-to-t from-amber-600 to-amber-400' : 'bg-gradient-to-t from-cyan-600 to-emerald-400')} group-hover:brightness-125`}
                />
                <span className="text-[10px] text-gray-400 text-center truncate w-full">{d.shift}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Near-Miss & Intervention Summary Table */}
      <div className="glass-card p-6 space-y-3">
        <h2 className="text-md font-bold text-white">AI Intervention & Near-Miss Log (YTD)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400">
                <th className="pb-2">Incident ID</th>
                <th className="pb-2">Zone & Sector</th>
                <th className="pb-2">Detected Hazard</th>
                <th className="pb-2">AI Interlock Action</th>
                <th className="pb-2">Lead Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              <tr>
                <td className="py-2.5 font-bold text-white">INTER-2026-089</td>
                <td className="py-2.5 text-cyan-400">Z1: Coke Oven East</td>
                <td className="py-2.5 text-gray-300">CO + Hot Work Overlap</td>
                <td className="py-2.5 text-emerald-400 font-semibold">Auto-Suspended PTW-8834</td>
                <td className="py-2.5 text-gray-400">18.2 mins</td>
              </tr>
              <tr>
                <td className="py-2.5 font-bold text-white">INTER-2026-042</td>
                <td className="py-2.5 text-cyan-400">Z3: By-Product Pit</td>
                <td className="py-2.5 text-gray-300">H2S toxic drift accumulation</td>
                <td className="py-2.5 text-emerald-400 font-semibold">Blower Purge 100% actuated</td>
                <td className="py-2.5 text-gray-400">12.5 mins</td>
              </tr>
              <tr>
                <td className="py-2.5 font-bold text-white">INTER-2026-011</td>
                <td className="py-2.5 text-cyan-400">Z7: Blast Furnace Bay</td>
                <td className="py-2.5 text-gray-300">Worker Fatigue &gt; 85%</td>
                <td className="py-2.5 text-emerald-400 font-semibold">Mandated immediate rest rotation</td>
                <td className="py-2.5 text-gray-400">N/A</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
