import React, { useState, useEffect } from 'react';
import { 
  Eye, Layers, AlertTriangle, CheckCircle2, Users, Radio, 
  Settings, ZoomIn, ZoomOut, RefreshCw, ShieldAlert, Activity 
} from 'lucide-react';

export default function LivePlantMapPage({ state, timelineState, onSelectZone }) {
  const [viewMode, setViewMode] = useState('pixel_sim'); // 'pixel_sim', 'heatmap', or 'isometric'
  const [selectedZoneId, setSelectedZoneId] = useState('Z1');
  
  const minute = timelineState?.minute || 0.0;
  const zonesData = timelineState?.zone_telemetry || {};
  const activePermits = timelineState?.active_permits || [];
  
  function getMaxGas(zoneId) {
    const data = zonesData[zoneId] || {};
    return {
      co: data.CO || (zoneId === 'Z1' ? 12.0 : 5.0),
      ch4: data.CH4 || 0.1,
      h2s: data.H2S || 0.5
    };
  }

  const selectedGas = getMaxGas(selectedZoneId);
  const maxCO = getMaxGas('Z1').co;
  const maxH2S = getMaxGas('Z3').h2s;

  // Simulated worker coordinates & sprites mapping
  const workersList = [
    { id: "W1", name: "A. Sharma", role: "Welder Lead", zone: "Z1", sprite: "/assets/worker/worker_red.png", fatigue: 52, ppe: "100%" },
    { id: "W2", name: "R. Verma", role: "Gas Inspector", zone: "Z1", sprite: "/assets/worker/worker_blue.png", fatigue: 38, ppe: "100%" },
    { id: "W3", name: "K. Rao", role: "Coke Battery Operator", zone: "Z1", sprite: "/assets/worker/worker_yellow.png", fatigue: 64, ppe: "100%" },
    { id: "W14", name: "S. Patel", role: "Valve Technician", zone: "Z3", sprite: "/assets/worker/worker_green.png", fatigue: 45, ppe: "100%" },
    { id: "W15", name: "M. Kumar", role: "Pit Supervisor", zone: "Z3", sprite: "/assets/worker/worker_blue.png", fatigue: 41, ppe: "100%" },
    { id: "W30", name: "Chetan Bhagat", role: "Emergency Lead", zone: "Z19", sprite: "/assets/worker/worker_red.png", fatigue: 22, ppe: "SCBA Ready" }
  ];

  // Machinery assets list
  const machineryAssets = [
    { id: "M01", name: "Coke Oven Battery East (#1)", zone: "Z1", img: "/assets/machinery/m01.png", status: "RUNNING" },
    { id: "M03", name: "Exhaust Damper Cluster", zone: "Z1", img: "/assets/machinery/m03.png", status: maxCO > 35 ? "MAINTENANCE" : "RUNNING" },
    { id: "M05", name: "By-Product Slag Pump", zone: "Z3", img: "/assets/machinery/m05 blasterwice.png", status: "RUNNING" },
    { id: "M08", name: "Blast Furnace Gas Bay", zone: "Z7", img: "/assets/machinery/m08 brp storagee.png", status: "RUNNING" },
    { id: "M12", name: "Power Boiler Turbine", zone: "Z12", img: "/assets/machinery/m12 gas meeting shop.png", status: "RUNNING" }
  ];

  function openFullscreenSimulation() {
    const frame = document.getElementById('pixel_sim_frame');
    if (frame && frame.requestFullscreen) {
      frame.requestFullscreen();
    } else {
      window.open('/simulation/industrial_facility_pixel_map.html', '_blank');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="glass-card p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" /> SAFENEX Live Geospatial Digital Twin & Heatmap
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            The Next Generation of Industrial Safety. Real-time synchronization with SCADA telemetry, CCTV sprites, and 2D pixel simulations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={openFullscreenSimulation}
            className="btn-primary py-1.5 text-xs flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold"
          >
            <ZoomIn className="w-4 h-4" /> Fullscreen 2D Simulation
          </button>
          <div className="bg-gray-950 p-1 rounded-lg border border-gray-800 flex gap-1">
            <button 
              onClick={() => setViewMode('pixel_sim')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-all ${viewMode === 'pixel_sim' ? 'bg-cyan-500 text-gray-950 shadow' : 'text-gray-400 hover:text-white'}`}
            >
              2D Simulation
            </button>
            <button 
              onClick={() => setViewMode('heatmap')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-all ${viewMode === 'heatmap' ? 'bg-cyan-500 text-gray-950 shadow' : 'text-gray-400 hover:text-white'}`}
            >
              Thermal Heatmap Grid
            </button>
            <button 
              onClick={() => setViewMode('isometric')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-all ${viewMode === 'isometric' ? 'bg-cyan-500 text-gray-950 shadow' : 'text-gray-400 hover:text-white'}`}
            >
              Isometric Machinery Sprites
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Map & Inspector Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left 3 Cols: The Interactive Canvas / Map Stage */}
        <div className="lg:col-span-3 glass-card p-6 relative min-h-[620px] flex flex-col justify-between bg-gray-950/95 border border-gray-800 overflow-hidden">
          {/* Background Grid */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293718_1px,transparent_1px),linear-gradient(to_bottom,#1f293718_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
          
          {/* Top Stage Badges */}
          <div className="z-10 flex flex-wrap items-center justify-between gap-3 bg-gray-900/80 backdrop-blur border border-gray-800 p-3 rounded-xl mb-4">
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" /> 20 Zones Active
              </span>
              <span className="flex items-center gap-1.5 text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400" /> 33 Workers Tracked
              </span>
              <span className="flex items-center gap-1.5 text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" /> {activePermits.length} High-Risk Permits
              </span>
            </div>
            <div className="text-xs font-mono text-cyan-400">
              FRAME SYNC: 30 FPS | SCADA LATENCY: 12ms
            </div>
          </div>

          {/* Interactive Stage */}
          {viewMode === 'pixel_sim' ? (
            <div className="z-10 relative flex-1 flex flex-col">
              <div className="flex justify-between items-center mb-2 text-xs text-gray-400">
                <span>Interactive 2D Canvas (`/simulation/industrial_facility_pixel_map.html`)</span>
                <span className="text-cyan-400">Drag to Pan · Scroll to Zoom · Click Fullscreen for immersion</span>
              </div>
              <iframe
                id="pixel_sim_frame"
                src="/simulation/industrial_facility_pixel_map.html"
                title="SAFENEX 2D Industrial Pixel Simulation"
                className="w-full h-[540px] rounded-xl border border-gray-800 bg-black shadow-2xl"
              />
            </div>
          ) : viewMode === 'heatmap' ? (
            /* Thermal & Gas Hazard Heatmap Grid View */
            <div className="z-10 my-2 grid grid-cols-4 sm:grid-cols-5 gap-3.5">
              {Array.from({ length: 20 }, (_, i) => {
                const zId = `Z${i + 1}`;
                const isZ1 = zId === 'Z1';
                const isZ3 = zId === 'Z3';
                const co = isZ1 ? maxCO : (isZ3 ? maxCO * 0.8 : 12.0);
                const isDangerous = co > 80 || (isZ3 && maxH2S > 20);
                const isWarning = co > 35 || (isZ3 && maxH2S > 8);

                return (
                  <div 
                    key={zId}
                    onClick={() => setSelectedZoneId(zId)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between h-28 relative overflow-hidden ${selectedZoneId === zId ? 'ring-2 ring-cyan-400 scale-[1.02] shadow-lg' : ''} ${isDangerous ? 'bg-gradient-to-br from-rose-950 via-rose-900/60 to-gray-950 border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.4)] animate-pulse' : (isWarning ? 'bg-gradient-to-br from-amber-950 via-amber-900/50 to-gray-950 border-amber-500' : 'bg-gradient-to-br from-gray-900/90 via-gray-900/40 to-gray-950 border-gray-800')}`}
                  >
                    <div className="flex justify-between items-center text-xs font-bold">
                      <span className="px-1.5 py-0.5 rounded bg-gray-950/80 text-gray-300 border border-gray-800">{zId}</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${isDangerous ? 'bg-rose-500 animate-ping' : (isWarning ? 'bg-amber-400' : 'bg-emerald-400')}`} />
                    </div>
                    
                    <div className="my-1">
                      <div className="w-full bg-gray-950 h-1.5 rounded-full overflow-hidden mt-1">
                        <div 
                          className={`h-full ${isDangerous ? 'bg-rose-500' : (isWarning ? 'bg-amber-400' : 'bg-emerald-400')}`} 
                          style={{ width: `${Math.min(100, (co / 100) * 100)}%` }} 
                        />
                      </div>
                    </div>

                    <div>
                      <p className={`text-sm font-black ${isDangerous ? 'text-rose-300' : (isWarning ? 'text-amber-300' : 'text-emerald-400')}`}>
                        {isZ3 ? `${maxH2S.toFixed(1)} ppm H2S` : `${co.toFixed(0)} ppm CO`}
                      </p>
                      <p className="text-[10px] text-gray-400 truncate mt-0.5 font-medium">
                        {isZ1 ? 'Hot Work PTW' : (isZ3 ? 'Confined Space' : 'Nominal Thermal')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Isometric Sprites View */
            <div className="z-10 my-4 grid grid-cols-2 md:grid-cols-3 gap-6 relative">
              {/* Zone Z1: Coke Battery East */}
              <div 
                onClick={() => setSelectedZoneId('Z1')}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all relative overflow-hidden ${selectedZoneId === 'Z1' ? 'ring-2 ring-cyan-400' : ''} ${maxCO > 80 ? 'bg-rose-950/60 border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.4)] animate-pulse' : (maxCO > 35 ? 'bg-amber-950/50 border-amber-500/80' : 'bg-gray-900/80 border-gray-800')}`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300">ZONE Z1</span>
                    <h3 className="text-sm font-bold text-white mt-1">Coke Oven Battery East</h3>
                  </div>
                  <span className={`text-sm font-black ${maxCO > 80 ? 'text-rose-400' : (maxCO > 35 ? 'text-amber-400' : 'text-emerald-400')}`}>
                    {maxCO.toFixed(0)} ppm CO
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between bg-gray-950/80 p-3 rounded-lg border border-gray-800/80">
                  <div className="flex items-center gap-2">
                    <img src="/assets/machinery/m01.png" alt="Machinery" className="w-10 h-10 object-contain drop-shadow" onError={(e) => { e.target.style.display='none'; }} />
                    <div className="text-[11px]">
                      <p className="font-bold text-gray-200">Battery East #1</p>
                      <p className="text-gray-400">Status: {maxCO > 35 ? 'MAINTENANCE' : 'RUNNING'}</p>
                    </div>
                  </div>
                  <div className="flex -space-x-2">
                    <img src="/assets/worker/worker_red.png" alt="Worker Red" className="w-7 h-7 rounded-full border border-gray-800" />
                    <img src="/assets/worker/worker_blue.png" alt="Worker Blue" className="w-7 h-7 rounded-full border border-gray-800" />
                  </div>
                </div>

                {maxCO > 35 && (
                  <div className="mt-3 p-2 rounded bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Hot Work PTW-8834 Active near Gas Drift!</span>
                  </div>
                )}
              </div>

              {/* Zone Z3: By-Product Recovery Pit */}
              <div 
                onClick={() => setSelectedZoneId('Z3')}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all relative overflow-hidden ${selectedZoneId === 'Z3' ? 'ring-2 ring-cyan-400' : ''} ${maxH2S > 20 ? 'bg-rose-950/60 border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.4)] animate-pulse' : (maxH2S > 8 ? 'bg-amber-950/50 border-amber-500/80' : 'bg-gray-900/80 border-gray-800')}`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300">ZONE Z3</span>
                    <h3 className="text-sm font-bold text-white mt-1">By-Product Recovery Pit</h3>
                  </div>
                  <span className={`text-sm font-black ${maxH2S > 20 ? 'text-rose-400' : (maxH2S > 8 ? 'text-amber-400' : 'text-emerald-400')}`}>
                    {maxH2S.toFixed(1)} ppm H2S
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between bg-gray-950/80 p-3 rounded-lg border border-gray-800/80">
                  <div className="flex items-center gap-2">
                    <img src="/assets/machinery/m05.png" alt="Machinery" className="w-10 h-10 object-contain drop-shadow" onError={(e) => { e.target.style.display='none'; }} />
                    <div className="text-[11px]">
                      <p className="font-bold text-gray-200">Slag Pump Bay</p>
                      <p className="text-gray-400">Status: RUNNING</p>
                    </div>
                  </div>
                  <div className="flex -space-x-2">
                    <img src="/assets/worker/worker_green.png" alt="Worker Green" className="w-7 h-7 rounded-full border border-gray-800" />
                  </div>
                </div>

                {maxH2S > 8 && (
                  <div className="mt-3 p-2 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Confined Space Entry PTW-8840 Active</span>
                  </div>
                )}
              </div>

              {/* Zone Z7: Blast Furnace Bay */}
              <div 
                onClick={() => setSelectedZoneId('Z7')}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all bg-gray-900/80 border-gray-800 ${selectedZoneId === 'Z7' ? 'ring-2 ring-cyan-400' : ''}`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300">ZONE Z7</span>
                    <h3 className="text-sm font-bold text-white mt-1">Blast Furnace Gas Bay</h3>
                  </div>
                  <span className="text-sm font-black text-emerald-400">18.0 ppm CO</span>
                </div>

                <div className="mt-4 flex items-center justify-between bg-gray-950/80 p-3 rounded-lg border border-gray-800/80">
                  <div className="flex items-center gap-2">
                    <img src="/assets/machinery/m08.png" alt="Machinery" className="w-10 h-10 object-contain drop-shadow" onError={(e) => { e.target.style.display='none'; }} />
                    <div className="text-[11px]">
                      <p className="font-bold text-gray-200">Blast Furnace #2</p>
                      <p className="text-gray-400">Status: RUNNING</p>
                    </div>
                  </div>
                  <div className="flex -space-x-2">
                    <img src="/assets/worker/worker_yellow.png" alt="Worker Yellow" className="w-7 h-7 rounded-full border border-gray-800" />
                  </div>
                </div>
              </div>

              {/* Zones Z12, Z15, Z19 */}
              {["Z12: Power Boiler Turbine", "Z15: Oxygen Plant Corridor", "Z19: Emergency Command Rally Bay"].map((zTitle) => {
                const zCode = zTitle.split(':')[0];
                return (
                  <div 
                    key={zCode}
                    onClick={() => setSelectedZoneId(zCode)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all bg-gray-900/80 border-gray-800 ${selectedZoneId === zCode ? 'ring-2 ring-cyan-400' : ''}`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300">ZONE {zCode}</span>
                        <h3 className="text-sm font-bold text-white mt-1">{zTitle.split(': ')[1]}</h3>
                      </div>
                      <span className="text-sm font-black text-emerald-400">NOMINAL</span>
                    </div>
                    <div className="mt-4 flex items-center justify-between bg-gray-950/80 p-3 rounded-lg border border-gray-800/80 text-[11px] text-gray-400">
                      <span>Telemetry Poll: 0.5s</span>
                      <span>Permits: None</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Legend */}
          <div className="z-10 bg-gray-900/90 border border-gray-800 px-4 py-2 rounded-lg flex flex-wrap items-center justify-between text-xs text-gray-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500/20 border border-emerald-500" /> Safe Baseline</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-500/20 border border-amber-500" /> Gas Drift Warning (&gt;35 ppm)</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-500/20 border border-rose-500 animate-pulse" /> Critical Compound Breach (&gt;80 ppm)</span>
            </div>
            <span className="font-mono text-cyan-400">Click any zone to inspect live workers & interlocks</span>
          </div>
        </div>

        {/* Right 1 Col: Zone Inspector & Active Worker Details Drawer */}
        <div className="glass-card p-5 space-y-6">
          <div>
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h2 className="text-md font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-cyan-400" /> Zone Inspector: {selectedZoneId}
              </h2>
              <span className="badge-nominal">LIVE POLLING</span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="p-3 bg-gray-950 rounded-lg border border-gray-800">
                <span className="text-xs text-gray-400 block">Carbon Monoxide (CO) Level</span>
                <div className="flex justify-between items-baseline mt-1">
                  <strong className={`text-xl font-black ${selectedGas.co > 80 ? 'text-rose-400' : (selectedGas.co > 35 ? 'text-amber-400' : 'text-emerald-400')}`}>
                    {selectedGas.co.toFixed(1)} ppm
                  </strong>
                  <span className="text-[11px] text-gray-500">Threshold: 80 ppm</span>
                </div>
              </div>

              <div className="p-3 bg-gray-950 rounded-lg border border-gray-800">
                <span className="text-xs text-gray-400 block">Methane / H2S Concentration</span>
                <div className="flex justify-between items-baseline mt-1">
                  <strong className="text-xl font-black text-gray-200">
                    {selectedZoneId === 'Z3' ? `${selectedGas.h2s.toFixed(1)} ppm H2S` : `${selectedGas.ch4.toFixed(2)}% CH4`}
                  </strong>
                  <span className="text-[11px] text-gray-500">LEL Safe</span>
                </div>
              </div>

              <div className="p-3 bg-gray-950 rounded-lg border border-gray-800">
                <span className="text-xs text-gray-400 block">Active Permit Status</span>
                <strong className="text-sm text-amber-400 block mt-1">
                  {selectedZoneId === 'Z1' ? 'PTW-8834 (Hot Work — Welding Rail)' : (selectedZoneId === 'Z3' ? 'PTW-8840 (Confined Space — Slag Pump)' : 'No Hazardous Permits Active')}
                </strong>
              </div>
            </div>
          </div>

          {/* Personnel in Zone */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" /> Tracked Personnel in Zone ({workersList.filter(w => w.zone === selectedZoneId || selectedZoneId === 'Z1').length})
            </h3>
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {workersList
                .filter(w => w.zone === selectedZoneId || selectedZoneId === 'Z1')
                .map((w) => (
                  <div key={w.id} className="p-2.5 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <img src={w.sprite} alt={w.name} className="w-8 h-8 rounded-full border border-gray-700 object-cover" />
                      <div>
                        <p className="font-bold text-gray-200">{w.name} ({w.id})</p>
                        <p className="text-gray-400 text-[11px]">{w.role}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`block font-semibold ${w.fatigue > 60 ? 'text-amber-400' : 'text-gray-300'}`}>
                        Fatigue: {w.fatigue}%
                      </span>
                      <span className="text-[10px] text-emerald-400">PPE: {w.ppe}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
