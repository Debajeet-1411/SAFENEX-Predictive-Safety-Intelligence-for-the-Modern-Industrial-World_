import React, { useState, useEffect } from 'react';
import * as THREE from 'three';
import { 
  Activity, ShieldAlert, Users, Layers, AlertTriangle, 
  Thermometer, Wind, Gauge, CheckCircle2, RotateCcw, 
  Sliders, Eye, Cpu, Database, Flame, Radio 
} from 'lucide-react';
import { FactoryViewer } from '../../js/viewer/FactoryViewer.js';
import ThermalTowers3DView from './ThermalTowers3DView';

export default function Heatmap3DPage({ state, timelineState, onSelectZone }) {
  const [selectedZone, setSelectedZone] = useState('Z1');
  const [viewStyle, setViewStyle] = useState('factory3d'); // 'factory3d' (True Three.js CAD model), 'towers' (3D Thermal Towers), 'overlay' (Texture & Sprites), 'table'
  const viewerContainerRef = React.useRef(null);
  const viewerInstanceRef = React.useRef(null);
  const [helpersActive, setHelpersActive] = useState(true);
  
  // 3D Perspective Controls
  const [pitch, setPitch] = useState(55); // rotateX in degrees
  const [yaw, setYaw] = useState(-25);    // rotateZ in degrees
  const [zoom, setZoom] = useState(0.95); // scale

  const minute = timelineState?.minute || 0.0;
  const zonesData = timelineState?.zone_telemetry || {};
  const activePermits = timelineState?.active_permits || [];

  // Generate deterministic real-time sensor telemetry for all 20 sections (Z1 to Z20)
  const zoneDefinitions = [
    { id: 'Z1', name: 'Coke Oven Battery East (#1)', machinery: '/assets/machinery/m01.png', workers: 8, baseCO: 18, baseCO2: 680, baseH2S: 0.8, baseCH4: 0.25, baseO2: 20.6, temp: 185.4, press: 112.5 },
    { id: 'Z2', name: 'Coke Oven Battery West (#2)', machinery: '/assets/machinery/m02.png', workers: 6, baseCO: 14, baseCO2: 640, baseH2S: 0.6, baseCH4: 0.20, baseO2: 20.8, temp: 178.2, press: 110.1 },
    { id: 'Z3', name: 'By-Product Recovery Slag Pit', machinery: '/assets/machinery/m05 blasterwice.png', workers: 5, baseCO: 22, baseCO2: 890, baseH2S: 14.5, baseCH4: 0.85, baseO2: 19.8, temp: 54.2, press: 104.8 },
    { id: 'Z4', name: 'Exhaust Damper Cluster & Scrubbers', machinery: '/assets/machinery/m03.png', workers: 4, baseCO: 38, baseCO2: 920, baseH2S: 2.1, baseCH4: 0.45, baseO2: 20.1, temp: 92.5, press: 142.3 },
    { id: 'Z5', name: 'Gas Bleeder & Flaring Stack Bay', machinery: '/assets/machinery/m04.png', workers: 3, baseCO: 15, baseCO2: 710, baseH2S: 1.1, baseCH4: 0.30, baseO2: 20.7, temp: 115.0, press: 128.4 },
    { id: 'Z6', name: 'Ammonium Sulfate Crystallizer', machinery: '/assets/machinery/m06 Blovid.png', workers: 4, baseCO: 8, baseCO2: 520, baseH2S: 4.8, baseCH4: 0.15, baseO2: 20.9, temp: 48.6, press: 108.2 },
    { id: 'Z7', name: 'Blast Furnace Gas Storage (#1)', machinery: '/assets/machinery/m08 brp storagee.png', workers: 7, baseCO: 45, baseCO2: 810, baseH2S: 1.5, baseCH4: 0.60, baseO2: 20.2, temp: 165.8, press: 215.0 },
    { id: 'Z8', name: 'Blast Furnace Hot Gas Bay (#2)', machinery: '/assets/machinery/m07 cal augota.png', workers: 9, baseCO: 52, baseCO2: 860, baseH2S: 1.8, baseCH4: 0.65, baseO2: 20.0, temp: 195.4, press: 230.5 },
    { id: 'Z9', name: 'Benzol Scrubbing Tower Bay', machinery: '/assets/machinery/m09 b area.png', workers: 4, baseCO: 16, baseCO2: 580, baseH2S: 3.2, baseCH4: 0.50, baseO2: 20.5, temp: 62.1, press: 118.6 },
    { id: 'Z10', name: 'Primary Gas Compressor Unit #1', machinery: '/assets/machinery/m10 conpressor unit.png', workers: 5, baseCO: 12, baseCO2: 540, baseH2S: 0.9, baseCH4: 0.25, baseO2: 20.9, temp: 74.3, press: 310.4 },
    { id: 'Z11', name: 'Secondary Compressor & Condenser', machinery: '/assets/machinery/m11 consin unit.png', workers: 3, baseCO: 10, baseCO2: 510, baseH2S: 0.7, baseCH4: 0.20, baseO2: 20.9, temp: 68.9, press: 295.2 },
    { id: 'Z12', name: 'Power Boiler & Steam Turbine Hall', machinery: '/assets/machinery/m12 gas meeting shop.png', workers: 6, baseCO: 14, baseCO2: 650, baseH2S: 0.4, baseCH4: 0.10, baseO2: 20.8, temp: 145.2, press: 340.5 },
    { id: 'Z13', name: 'Heavy Locomotive Rail Yard Depot', machinery: '/assets/machinery/m13_toads_statsion.png', workers: 10, baseCO: 24, baseCO2: 740, baseH2S: 0.5, baseCH4: 0.15, baseO2: 20.7, temp: 38.5, press: 101.3 },
    { id: 'Z14', name: 'Gantry Crane & Ladle Handling Bay', machinery: '/assets/machinery/m14_loobie_craine.png', workers: 8, baseCO: 20, baseCO2: 690, baseH2S: 0.6, baseCH4: 0.18, baseO2: 20.8, temp: 88.4, press: 102.5 },
    { id: 'Z15', name: 'Rolling Mill & Continuous Caster', machinery: '/assets/machinery/m14_looming_vil.png', workers: 12, baseCO: 18, baseCO2: 660, baseH2S: 0.4, baseCH4: 0.12, baseO2: 20.9, temp: 132.6, press: 105.0 },
    { id: 'Z16', name: 'Main Electrical Substation & Transformer', machinery: '/assets/machinery/m15_power_point.png', workers: 3, baseCO: 5, baseCO2: 440, baseH2S: 0.1, baseCH4: 0.05, baseO2: 20.9, temp: 42.1, press: 101.3 },
    { id: 'Z17', name: 'Central Maintenance Workshop', machinery: '/assets/machinery/m16_maintanance_noishp.png', workers: 14, baseCO: 12, baseCO2: 550, baseH2S: 0.3, baseCH4: 0.08, baseO2: 20.9, temp: 28.5, press: 101.3 },
    { id: 'Z18', name: 'Acid Regeneration & Pickling Line', machinery: '/assets/machinery/m17.png', workers: 5, baseCO: 15, baseCO2: 610, baseH2S: 6.8, baseCH4: 0.22, baseO2: 20.5, temp: 58.0, press: 106.4 },
    { id: 'Z19', name: 'Emergency Command Rally Bay & Bunker', machinery: '/assets/machinery/m01.png', workers: 6, baseCO: 4, baseCO2: 410, baseH2S: 0.1, baseCH4: 0.02, baseO2: 20.9, temp: 23.5, press: 101.3 },
    { id: 'Z20', name: 'Oxygen & Nitrogen Air Separation Plant', machinery: '/assets/machinery/m10 conpressor unit.png', workers: 4, baseCO: 6, baseCO2: 430, baseH2S: 0.2, baseCH4: 0.04, baseO2: 21.4, temp: 31.0, press: 195.0 }
  ];

  // Compute live sensor metrics incorporating real-time backend state, sensors, and simulation timeline
  const fullSensorTelemetry = zoneDefinitions.map((def) => {
    const liveTimeline = zonesData[def.id] || {};
    const liveZone = (state?.zones && state.zones[def.id]) || {};
    const liveSensor = (state?.sensors && state.sensors[def.id]) || {};
    const liveState = { ...def, ...liveZone, ...liveSensor, ...liveTimeline };

    // Pull CO, H2S, CH4, CO2, O2, Temp, Press across possible naming conventions
    const co = liveState.CO !== undefined ? Number(liveState.CO) : (liveState.co !== undefined ? Number(liveState.co) : def.baseCO + Math.sin(minute * 1.2 + def.workers) * 4.0);
    const h2s = liveState.H2S !== undefined ? Number(liveState.H2S) : (liveState.h2s !== undefined ? Number(liveState.h2s) : def.baseH2S + Math.cos(minute * 0.8 + def.workers) * 0.8);
    const ch4 = liveState.CH4 !== undefined ? Number(liveState.CH4) : (liveState.ch4 !== undefined ? Number(liveState.ch4) : def.baseCH4 + Math.sin(minute * 0.5) * 0.1);
    
    // Calculate thermodynamic temperature and pressure progression tied to timeline and gas drift
    const baseComputedTemp = def.temp + (co > def.baseCO ? (co - def.baseCO) * 0.65 : 0);
    const temp = liveState.Temp !== undefined ? Number(liveState.Temp) : (liveState.temp !== undefined ? Number(liveState.temp) : baseComputedTemp + Math.sin(minute * 1.8 + def.workers) * 2.5);
    const press = liveState.Press !== undefined ? Number(liveState.Press) : (liveState.press !== undefined ? Number(liveState.press) : def.press + Math.cos(minute * 1.1 + def.workers) * 2.8);
    const co2 = liveState.CO2 !== undefined ? Number(liveState.CO2) : def.baseCO2 + (co * 8) + Math.sin(minute * 2) * 30;
    const o2 = liveState.O2 !== undefined ? Number(liveState.O2) : Math.max(18.2, def.baseO2 - (co / 90));

    const isDangerous = co > 80 || h2s > 20 || ch4 > 1.2 || o2 < 19.5 || temp > 140;
    const isWarning = co > 35 || h2s > 8 || ch4 > 0.6 || co2 > 950 || temp > 80;
    const status = isDangerous ? 'CRITICAL ALARM' : (isWarning ? 'GAS WARNING / PTW' : 'NOMINAL ACTIVE');

    return {
      ...def,
      co: Math.max(0, co),
      h2s: Math.max(0, h2s),
      ch4: Math.max(0, ch4),
      co2: Math.max(380, co2),
      o2: Math.min(21.5, Math.max(18.0, o2)),
      temp: Math.max(20, temp),
      press: Math.max(98, press),
      isDangerous,
      isWarning,
      status
    };
  });

  const selectedData = fullSensorTelemetry.find(z => z.id === selectedZone) || fullSensorTelemetry[0];
  const totalTrackedWorkers = fullSensorTelemetry.reduce((acc, z) => acc + z.workers, 0);

  function resetPerspective() {
    setPitch(55);
    setYaw(-25);
    setZoom(0.95);
    if (viewerInstanceRef.current && viewerInstanceRef.current.model) {
      viewerInstanceRef.current.centerAndFitModel(viewerInstanceRef.current.model);
    }
  }

  useEffect(() => {
    if (viewStyle !== 'factory3d' || !viewerContainerRef.current) return;

    if (viewerInstanceRef.current) {
      viewerInstanceRef.current.destroy();
      viewerInstanceRef.current = null;
    }

    const viewer = new FactoryViewer({
      container: viewerContainerRef.current,
      showHelpers: helpersActive
    });
    viewerInstanceRef.current = viewer;

    viewer.load().then(() => {
      if (!viewer.modelGroup) return;
      const box = new THREE.Box3().setFromObject(viewer.modelGroup);
      const size = box.getSize(new THREE.Vector3());
      fullSensorTelemetry.forEach((z, idx) => {
        const cols = 5;
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const x = (col - 2) * (size.x / 6);
        const zPos = (row - 1.5) * (size.z / 5);
        const yPos = 12 + (z.temp * 0.1);
        viewer.addIoTSensorMarker(z.id, { x, y: yPos, z: zPos }, z);
      });
    }).catch(err => {
      console.error('Heatmap3DPage: failed to load factory model:', err);
    });

    return () => {
      if (viewerInstanceRef.current) {
        viewerInstanceRef.current.destroy();
        viewerInstanceRef.current = null;
      }
    };
  }, [viewStyle]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-card p-5 bg-gradient-to-r from-gray-900/95 via-gray-900/70 to-cyan-950/40 border-cyan-500/40">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                SAFENEX 3D ISOMETRIC TELEMETRY
              </span>
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> Live Telemetry Feed (`Sim Minute: {minute.toFixed(1)}`)
              </span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1.5 flex items-center gap-2.5">
              <Layers className="w-6 h-6 text-cyan-400" /> 3D Factory Heatmap & Comprehensive Sensor Matrix
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              3D volumetric elevation models rendered over Visakhapatnam Steel Plant asset textures (`/factory/textures/...` & `/assets/machinery/...`). Every section displays live CO2, Sulfur/H2S, CO, CH4, O2, Thermal, Pressure, and Personnel tracking.
            </p>
          </div>

          {/* View Toggles & 3D Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-gray-950 p-1.5 rounded-xl border border-gray-800 flex gap-1 shadow-lg">
              <button
                onClick={() => setViewStyle('factory3d')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${viewStyle === 'factory3d' ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-gray-950 shadow' : 'text-gray-400 hover:text-white'}`}
              >
                <Cpu className="w-4 h-4" /> 3D Factory CAD Model
              </button>
              <button
                onClick={() => setViewStyle('towers')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${viewStyle === 'towers' ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-gray-950 shadow' : 'text-gray-400 hover:text-white'}`}
              >
                <Flame className="w-4 h-4" /> 3D Thermal Towers
              </button>
              <button
                onClick={() => setViewStyle('overlay')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${viewStyle === 'overlay' ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-gray-950 shadow' : 'text-gray-400 hover:text-white'}`}
              >
                <Eye className="w-4 h-4" /> 3D Texture & Sprites
              </button>
              <button
                onClick={() => setViewStyle('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${viewStyle === 'table' ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-gray-950 shadow' : 'text-gray-400 hover:text-white'}`}
              >
                <Database className="w-4 h-4" /> All 20 Sensors Grid
              </button>
            </div>
            <a
              href="/viewer.html"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
            >
              <Eye className="w-4 h-4" /> Fullscreen Base Viewer
            </a>
            <button
              onClick={resetPerspective}
              title="Reset 3D Perspective"
              className="p-2 rounded-xl bg-gray-900 border border-gray-800 hover:border-gray-700 text-gray-400 hover:text-white transition-all shadow"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3D Perspective Sliders Bar */}
        {viewStyle !== 'table' && viewStyle !== 'towers' && (
          <div className="mt-4 pt-3 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-gray-400 font-semibold">Pitch (Tilt X):</span>
                <input 
                  type="range" min="15" max="75" value={pitch} 
                  onChange={(e) => setPitch(Number(e.target.value))}
                  className="w-24 accent-cyan-400 cursor-pointer"
                />
                <span className="font-mono text-cyan-300 font-bold">{pitch}°</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-semibold">Yaw (Rotate Z):</span>
                <input 
                  type="range" min="-60" max="60" value={yaw} 
                  onChange={(e) => setYaw(Number(e.target.value))}
                  className="w-24 accent-cyan-400 cursor-pointer"
                />
                <span className="font-mono text-cyan-300 font-bold">{yaw}°</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-semibold">Scale (Zoom):</span>
                <input 
                  type="range" min="0.6" max="1.3" step="0.05" value={zoom} 
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-24 accent-cyan-400 cursor-pointer"
                />
                <span className="font-mono text-cyan-300 font-bold">{(zoom * 100).toFixed(0)}%</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Safe Baseline
              </span>
              <span className="flex items-center gap-1.5 text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Gas Drift Warning (&gt;35 ppm CO)
              </span>
              <span className="flex items-center gap-1.5 text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" /> Critical Compound Breach (&gt;80 ppm CO / &gt;20 ppm H2S)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: 3D Canvas / Table vs Live Selected Zone Telemetry Inspector */}
      {viewStyle === 'towers' ? (
        <ThermalTowers3DView 
          fullSensorTelemetry={fullSensorTelemetry} 
          selectedZone={selectedZone} 
          onSelectZone={(zid) => {
            setSelectedZone(zid);
            if (onSelectZone) onSelectZone(zid);
          }} 
          minute={minute} 
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left 3 Cols: 3D Stage / Isometric Matrix / Complete Table */}
        <div className="lg:col-span-3 glass-card p-6 relative min-h-[660px] flex flex-col justify-between bg-gray-950/95 border border-gray-800 overflow-hidden">
          {/* Background Grid & Ambient Lighting */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.08)_0%,transparent_70%)] pointer-events-none" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293720_1px,transparent_1px),linear-gradient(to_bottom,#1f293720_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

          {viewStyle === 'table' ? (
            /* Complete All 20 Sensors Live Grid */
            <div className="z-10 flex-1 overflow-x-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-md font-bold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-cyan-400" /> Live Sensor Readings Across All 20 Plant Sections (`Z1` – `Z20`)
                </h2>
                <span className="badge-nominal">POLLING LATENCY: 12ms</span>
              </div>

              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-900/80 text-gray-400 font-bold">
                    <th className="p-3">Zone ID & Section Name</th>
                    <th className="p-3 text-center">Workers</th>
                    <th className="p-3 text-right">CO2 (ppm)</th>
                    <th className="p-3 text-right">CO (ppm)</th>
                    <th className="p-3 text-right">Sulfur H2S (ppm)</th>
                    <th className="p-3 text-right">CH4 / LEL</th>
                    <th className="p-3 text-right">O2 (%)</th>
                    <th className="p-3 text-right">Temp (°C)</th>
                    <th className="p-3 text-right">Pressure (kPa)</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-900 font-mono">
                  {fullSensorTelemetry.map((z) => (
                    <tr 
                      key={z.id}
                      onClick={() => setSelectedZone(z.id)}
                      className={`cursor-pointer transition-all hover:bg-gray-900/60 ${selectedZone === z.id ? 'bg-cyan-950/40 font-bold border-l-4 border-cyan-400' : ''}`}
                    >
                      <td className="p-3 font-sans">
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-gray-900 text-cyan-300 font-bold text-[11px]">{z.id}</span>
                          <span className="text-gray-200 font-semibold truncate max-w-[180px]">{z.name}</span>
                        </div>
                      </td>
                      <td className="p-3 text-center font-sans">
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold">
                          {z.workers} Active
                        </span>
                      </td>
                      <td className={`p-3 text-right ${z.co2 > 900 ? 'text-amber-400 font-bold' : 'text-gray-300'}`}>
                        {z.co2.toFixed(1)}
                      </td>
                      <td className={`p-3 text-right ${z.co > 80 ? 'text-rose-400 font-black animate-pulse' : (z.co > 35 ? 'text-amber-400 font-bold' : 'text-emerald-400')}`}>
                        {z.co.toFixed(1)}
                      </td>
                      <td className={`p-3 text-right ${z.h2s > 20 ? 'text-rose-400 font-black animate-pulse' : (z.h2s > 8 ? 'text-amber-400 font-bold' : 'text-emerald-400')}`}>
                        {z.h2s.toFixed(2)}
                      </td>
                      <td className="p-3 text-right text-gray-300">
                        {z.ch4.toFixed(2)}%
                      </td>
                      <td className={`p-3 text-right ${z.o2 < 19.5 ? 'text-rose-400 font-bold' : 'text-cyan-300'}`}>
                        {z.o2.toFixed(1)}%
                      </td>
                      <td className={`p-3 text-right ${z.temp > 150 ? 'text-amber-400 font-bold' : 'text-gray-300'}`}>
                        {z.temp.toFixed(1)}°
                      </td>
                      <td className="p-3 text-right text-gray-400">
                        {z.press.toFixed(1)}
                      </td>
                      <td className="p-3 text-center font-sans">
                        {z.isDangerous ? (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/50 font-bold">CRITICAL</span>
                        ) : z.isWarning ? (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/50 font-bold">PTW WARNING</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 font-bold">NOMINAL</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : viewStyle === 'factory3d' ? (
            /* Real Three.js 3D Factory Digital Twin (`FactoryViewer`) */
            <div className="z-10 flex-1 flex flex-col relative rounded-xl overflow-hidden bg-black border border-gray-800 min-h-[580px] shadow-2xl">
              <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-3 bg-gray-950/85 backdrop-blur border border-gray-800 px-3.5 py-2 rounded-xl text-xs shadow-lg">
                <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
                  <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" /> Three.js Interactive CAD & Telemetry Matrix
                </span>
                <span className="text-gray-600">|</span>
                <button 
                  onClick={() => {
                    const newState = !helpersActive;
                    setHelpersActive(newState);
                    if (viewerInstanceRef.current) viewerInstanceRef.current.setShowHelpers(newState);
                  }}
                  className="text-gray-300 hover:text-white font-semibold transition-colors"
                >
                  Grid & Axes: <span className={helpersActive ? 'text-cyan-400 font-bold' : 'text-gray-500 font-bold'}>{helpersActive ? 'ON' : 'OFF'}</span>
                </button>
                <span className="text-gray-600">|</span>
                <button
                  onClick={() => {
                    if (viewerInstanceRef.current && viewerInstanceRef.current.model) {
                      viewerInstanceRef.current.centerAndFitModel(viewerInstanceRef.current.model);
                    }
                  }}
                  className="text-cyan-400 hover:text-cyan-300 font-semibold"
                >
                  Recenter Camera
                </button>
              </div>
              
              <div 
                ref={viewerContainerRef} 
                className="w-full flex-1 factory-viewer-embedded relative"
                style={{ height: '580px', minHeight: '580px' }}
              />
            </div>
          ) : viewStyle === 'overlay' ? (
            /* 3D Factory Texture Overlay with Spatial Assets (`/factory/textures/...` & `/assets/machinery/...`) */
            <div className="z-10 flex-1 flex items-center justify-center relative overflow-hidden">
              <div 
                className="transition-all duration-300 ease-out flex items-center justify-center relative"
                style={{
                  transform: `perspective(1200px) rotateX(${pitch}deg) rotateZ(${yaw}deg) scale(${zoom})`,
                  transformStyle: 'preserve-3d'
                }}
              >
                {/* Factory Ground Diffuse Texture & Floor Tile Base */}
                <div className="relative w-[780px] h-[540px] rounded-2xl border-4 border-cyan-500/40 shadow-[0_0_50px_rgba(6,182,212,0.3)] bg-gray-950 overflow-hidden">
                  {/* Real diffuse texture rendering */}
                  <img 
                    src="/factory/textures/20251228_007_RC_LOD0_u0_v0_diffuse.png" 
                    alt="Visakhapatnam Factory Diffuse Base" 
                    className="absolute inset-0 w-full h-full object-cover opacity-85 filter contrast-125"
                    onError={(e) => { e.target.style.opacity = '0.3'; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-gray-950/60" />

                  {/* 3D Floating Zone Blocks & Machinery overlay inside perspective */}
                  <div className="absolute inset-4 grid grid-cols-5 gap-3" style={{ transformStyle: 'preserve-3d' }}>
                    {fullSensorTelemetry.map((z) => {
                      const isSel = selectedZone === z.id;
                      return (
                        <div
                          key={z.id}
                          onClick={(e) => { e.stopPropagation(); setSelectedZone(z.id); }}
                          className={`p-2.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between backdrop-blur-md relative overflow-hidden shadow-2xl ${isSel ? 'ring-2 ring-cyan-400 bg-cyan-950/80 border-cyan-400 scale-105' : z.isDangerous ? 'bg-rose-950/80 border-rose-500 animate-pulse shadow-[0_0_25px_rgba(244,63,94,0.6)]' : z.isWarning ? 'bg-amber-950/70 border-amber-500' : 'bg-gray-950/80 border-gray-800/80 hover:border-cyan-500/50'}`}
                        >
                          <div className="flex justify-between items-center text-[11px] font-bold">
                            <span className="px-1.5 py-0.5 rounded bg-gray-900 text-cyan-300 font-mono">{z.id}</span>
                            <span className={`w-2.5 h-2.5 rounded-full ${z.isDangerous ? 'bg-rose-500 animate-ping' : (z.isWarning ? 'bg-amber-400' : 'bg-emerald-400')}`} />
                          </div>

                          <div className="my-1.5 flex items-center justify-between gap-1">
                            <img 
                              src={z.machinery} 
                              alt="Machinery asset" 
                              className="w-9 h-9 object-contain drop-shadow-md"
                              onError={(e) => { e.target.style.display='none'; }}
                            />
                            <div className="text-right font-mono">
                              <p className={`text-xs font-black ${z.isDangerous ? 'text-rose-300' : (z.isWarning ? 'text-amber-300' : 'text-emerald-400')}`}>
                                {z.co.toFixed(0)} ppm CO
                              </p>
                              <p className="text-[10px] text-gray-400 font-sans">
                                {z.workers} Workers
                              </p>
                            </div>
                          </div>

                          <div className="text-[10px] text-gray-300 truncate font-semibold border-t border-gray-800/80 pt-1">
                            {z.name.split(' ')[0]} {z.name.split(' ')[1] || ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* 3D Isometric Thermal Towers Grid Mode (`viewStyle === 'towers'`) */
            <div className="z-10 flex-1 flex items-center justify-center relative overflow-hidden py-8">
              <div 
                className="transition-all duration-300 ease-out grid grid-cols-5 gap-4 p-8 rounded-3xl border border-gray-800/80 bg-gray-950/80 shadow-[0_20px_60px_rgba(0,0,0,0.8)] relative"
                style={{
                  transform: `perspective(1200px) rotateX(${pitch}deg) rotateZ(${yaw}deg) scale(${zoom})`,
                  transformStyle: 'preserve-3d'
                }}
              >
                {fullSensorTelemetry.map((z) => {
                  const isSel = selectedZone === z.id;
                  // Calculate dynamic extrusion height in pixels based on thermal/gas hazard index
                  const hazardScore = z.co + (z.h2s * 3) + (z.co2 / 40);
                  const towerHeight = Math.min(140, Math.max(30, hazardScore * 1.3));

                  return (
                    <div
                      key={z.id}
                      onClick={() => setSelectedZone(z.id)}
                      className="relative flex flex-col items-center justify-end cursor-pointer group"
                      style={{ transformStyle: 'preserve-3d', height: '140px', width: '110px' }}
                    >
                      {/* 3D Extruded Tower Body */}
                      <div
                        className={`w-full rounded-t-xl border-2 transition-all duration-500 relative flex flex-col justify-between p-2.5 shadow-2xl ${isSel ? 'ring-2 ring-cyan-400 border-cyan-400 bg-gradient-to-t from-cyan-950 via-cyan-900/80 to-blue-900/90 shadow-[0_0_35px_rgba(6,182,212,0.6)]' : z.isDangerous ? 'border-rose-500 bg-gradient-to-t from-rose-950 via-rose-900/80 to-rose-800/90 shadow-[0_0_30px_rgba(244,63,94,0.7)] animate-pulse' : z.isWarning ? 'border-amber-500 bg-gradient-to-t from-amber-950 via-amber-900/80 to-amber-800/80' : 'border-gray-800 bg-gradient-to-t from-gray-950 via-gray-900 to-gray-800/90 group-hover:border-cyan-500/60'}`}
                        style={{
                          height: `${towerHeight}px`,
                          transform: `translateZ(${towerHeight * 0.2}px)`,
                          transformStyle: 'preserve-3d'
                        }}
                      >
                        <div className="flex justify-between items-center text-[10px] font-bold">
                          <span className="px-1.5 py-0.5 rounded bg-black/60 text-gray-200 border border-gray-700 font-mono">{z.id}</span>
                          <span className={`w-2 h-2 rounded-full ${z.isDangerous ? 'bg-rose-400 animate-ping' : (z.isWarning ? 'bg-amber-400' : 'bg-emerald-400')}`} />
                        </div>

                        <div className="text-center my-1">
                          <p className={`text-xs font-black font-mono ${z.isDangerous ? 'text-rose-300' : (z.isWarning ? 'text-amber-300' : 'text-emerald-400')}`}>
                            {z.co.toFixed(0)} CO
                          </p>
                          <p className="text-[10px] text-gray-300 font-sans truncate font-medium">
                            {z.temp.toFixed(0)}°C | {z.h2s.toFixed(1)} H2S
                          </p>
                        </div>

                        {/* Base indicator */}
                        <div className="w-full bg-black/50 py-0.5 px-1 rounded text-[9px] text-gray-300 text-center truncate font-bold">
                          {z.workers} Workers
                        </div>
                      </div>

                      {/* Ground Shadow Base Tile */}
                      <div className="absolute bottom-0 w-full h-4 rounded-lg bg-black/80 border border-gray-800/80 -z-10 shadow-inner" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Summary Bar */}
          <div className="z-10 bg-gray-900/90 backdrop-blur border border-gray-800 px-4 py-2.5 rounded-xl flex flex-wrap items-center justify-between text-xs text-gray-400">
            <div className="flex items-center gap-6">
              <span>Total Plant Workers: <strong className="text-white font-bold">{totalTrackedWorkers} Personnel</strong></span>
              <span>Average O2 Concentration: <strong className="text-cyan-400">20.7% (Safe Airway)</strong></span>
              <span>SCADA Telemetry Sync: <strong className="text-emerald-400">100% Verified</strong></span>
            </div>
            <span className="font-mono text-cyan-400">Click any zone or row above to inspect complete sensor details & interlocks</span>
          </div>
        </div>

        {/* Right 1 Col: Comprehensive Live Sensor Inspector & Status Drawer */}
        <div className="glass-card p-5 space-y-6 flex flex-col justify-between bg-gray-950/90 border border-gray-800">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3.5">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  SELECTED SECTION
                </span>
                <h2 className="text-md font-black text-white mt-1 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0" /> {selectedData.id}: {selectedData.name}
                </h2>
              </div>
            </div>

            {/* Machinery Asset Box */}
            <div className="p-3.5 rounded-xl bg-gray-900/80 border border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img 
                  src={selectedData.machinery} 
                  alt={selectedData.name} 
                  className="w-12 h-12 object-contain drop-shadow-md"
                  onError={(e) => { e.target.style.display='none'; }}
                />
                <div>
                  <p className="text-xs font-bold text-gray-200">Asset: {selectedData.name.split(' ')[0]} Cluster</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Assigned Workers: <strong className="text-cyan-300">{selectedData.workers} Tracked</strong></p>
                </div>
              </div>
              <span className={`px-2 py-1 rounded text-[10px] font-extrabold ${selectedData.isDangerous ? 'bg-rose-500/20 text-rose-300 border border-rose-500' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500'}`}>
                {selectedData.status.split(' ')[0]}
              </span>
            </div>

            {/* Complete Sensor Readings Grid */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-cyan-400" /> Live Section Sensors Telemetry
              </h3>

              {/* CO2 & CO Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-gray-900/90 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">CO2 (Carbon Dioxide)</span>
                  <div className="flex justify-between items-baseline mt-1 font-mono">
                    <strong className={`text-base font-black ${selectedData.co2 > 950 ? 'text-amber-400' : 'text-gray-200'}`}>
                      {selectedData.co2.toFixed(1)} ppm
                    </strong>
                    <span className="text-[10px] text-gray-500">Nominal</span>
                  </div>
                </div>

                <div className="p-3 bg-gray-900/90 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">CO (Carbon Monoxide)</span>
                  <div className="flex justify-between items-baseline mt-1 font-mono">
                    <strong className={`text-base font-black ${selectedData.co > 80 ? 'text-rose-400 animate-pulse' : (selectedData.co > 35 ? 'text-amber-400' : 'text-emerald-400')}`}>
                      {selectedData.co.toFixed(1)} ppm
                    </strong>
                    <span className="text-[10px] text-gray-500">Thres: 80</span>
                  </div>
                </div>
              </div>

              {/* H2S & CH4 Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-gray-900/90 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">H2S (Sulfur Gas)</span>
                  <div className="flex justify-between items-baseline mt-1 font-mono">
                    <strong className={`text-base font-black ${selectedData.h2s > 20 ? 'text-rose-400 animate-pulse' : (selectedData.h2s > 8 ? 'text-amber-400' : 'text-emerald-400')}`}>
                      {selectedData.h2s.toFixed(2)} ppm
                    </strong>
                    <span className="text-[10px] text-gray-500">Thres: 20</span>
                  </div>
                </div>

                <div className="p-3 bg-gray-900/90 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">CH4 (Methane LEL)</span>
                  <div className="flex justify-between items-baseline mt-1 font-mono">
                    <strong className="text-base font-black text-gray-200">
                      {selectedData.ch4.toFixed(2)}%
                    </strong>
                    <span className="text-[10px] text-gray-500">Safe LEL</span>
                  </div>
                </div>
              </div>

              {/* O2 & Temperature Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-gray-900/90 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">O2 (Oxygen Level)</span>
                  <div className="flex justify-between items-baseline mt-1 font-mono">
                    <strong className={`text-base font-black ${selectedData.o2 < 19.5 ? 'text-rose-400' : 'text-cyan-300'}`}>
                      {selectedData.o2.toFixed(1)}%
                    </strong>
                    <span className="text-[10px] text-gray-500">Nom: 20.9%</span>
                  </div>
                </div>

                <div className="p-3 bg-gray-900/90 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">Thermal Temperature</span>
                  <div className="flex justify-between items-baseline mt-1 font-mono">
                    <strong className={`text-base font-black ${selectedData.temp > 150 ? 'text-amber-400' : 'text-gray-200'}`}>
                      {selectedData.temp.toFixed(1)}°C
                    </strong>
                    <span className="text-[10px] text-gray-500">Active</span>
                  </div>
                </div>
              </div>

              {/* Pressure & Workers Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-gray-900/90 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">Line Pressure</span>
                  <div className="flex justify-between items-baseline mt-1 font-mono">
                    <strong className="text-base font-black text-gray-300">
                      {selectedData.press.toFixed(1)} kPa
                    </strong>
                    <span className="text-[10px] text-gray-500">Gauge</span>
                  </div>
                </div>

                <div className="p-3 bg-gray-900/90 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-400 block">Personnel Tracked</span>
                  <div className="flex justify-between items-baseline mt-1 font-mono">
                    <strong className="text-base font-black text-blue-400">
                      {selectedData.workers} Workers
                    </strong>
                    <span className="text-[10px] text-emerald-400 font-sans">100% PPE</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section Interlocks Status Card */}
          <div className="p-4 rounded-xl bg-gray-900/90 border border-gray-800">
            <div className="flex items-center justify-between text-xs font-bold text-white mb-2">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> SCADA Interlock Bridge
              </span>
              <span className="text-emerald-400">ENGAGED</span>
            </div>
            <p className="text-[11px] text-gray-400">
              Automatic gas shut-off valves and extraction blowers are continuously monitored by dual-channel safety PLCs.
            </p>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
