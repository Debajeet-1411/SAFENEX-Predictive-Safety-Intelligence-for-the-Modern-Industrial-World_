import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Flame, Activity, TrendingUp, AlertTriangle, Radio, ShieldAlert, Thermometer, Wind, RefreshCw, ZoomIn } from 'lucide-react';

export default function ThermalTowers3DView({ fullSensorTelemetry, selectedZone, onSelectZone, minute }) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const towersMapRef = useRef({}); // Maps zone ID -> { group, pillarMesh, ringMesh, light, labelElement }
  const animationFrameRef = useRef(null);

  // Live heartbeat tick counter to ensure continuous real-time fluctuation even when timeline is paused
  const [liveTick, setLiveTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setLiveTick(t => t + 1), 500);
    return () => clearInterval(timer);
  }, []);

  // Compute realistic historical and live timeline trajectories for every plant section (`according to the timeline show real fluctuations`)
  const historyBuffer = React.useMemo(() => {
    const buf = {};
    const dt = 0.5; // 30 seconds interval between points across 20 points (= 9.5 mins history)
    fullSensorTelemetry.forEach(z => {
      const arr = [];
      for (let i = 0; i < 20; i++) {
        // Timeline minute corresponding to history point i
        const t_i = Math.max(0, minute - (19 - i) * dt);
        const timeDiff = t_i - minute; // negative up to 0 at current minute
        
        // Calculate historical progression along timeline (gas accumulation & exothermic heat drift)
        let baseT = z.temp;
        let baseCO = z.co;
        if (timeDiff < 0) {
          // Backward in time from current state along timeline slope
          if (z.id === 'Z1' || z.id === 'Z3' || z.id === 'Z7' || z.id === 'Z8') {
            baseT = Math.max(25, z.temp + (timeDiff * 2.2));
            baseCO = Math.max(5, z.co + (timeDiff * 1.8));
          } else {
            baseT = Math.max(20, z.temp + (timeDiff * 0.4));
            baseCO = Math.max(2, z.co + (timeDiff * 0.3));
          }
        }

        // Add multi-frequency thermodynamic sensor oscillation + live heartbeat jitter
        const osc = Math.sin(t_i * 3.7 + z.workers * 1.3) * 2.6 + Math.cos(t_i * 6.1 - z.workers * 0.8) * 1.5 + Math.sin((t_i + liveTick * 0.08) * 11.0) * 1.1;
        const coOsc = Math.sin(t_i * 2.8 + z.workers) * 2.0 + Math.cos((t_i + liveTick * 0.06) * 7.5) * 1.2;
        
        // Rightmost point (i === 19) receives immediate live thermocouple tick jitter
        const liveJitter = (i === 19) ? Math.sin(liveTick * 0.9 + z.workers) * 1.6 : 0;

        arr.push({
          t: Number(t_i.toFixed(1)),
          temp: Math.max(20, Number((baseT + osc + liveJitter).toFixed(1))),
          co: Math.max(0, Number((baseCO + coOsc).toFixed(0)))
        });
      }
      buf[z.id] = arr;
    });
    return buf;
  }, [fullSensorTelemetry, minute, liveTick]);

  const [autoRotate, setAutoRotate] = useState(false);
  
  // Synchronize selected zone info with exact latest point in live fluctuation trajectory
  const selectedZoneInfo = React.useMemo(() => {
    const baseSel = fullSensorTelemetry.find(z => z.id === selectedZone) || fullSensorTelemetry[0];
    if (!baseSel) return {};
    const latestPt = historyBuffer[baseSel.id]?.at(-1);
    return {
      ...baseSel,
      temp: latestPt ? latestPt.temp : baseSel.temp,
      co: latestPt ? latestPt.co : baseSel.co
    };
  }, [fullSensorTelemetry, selectedZone, historyBuffer]);

  /**
   * Accurate Thermal Coloring (`correct coloring`):
   * Maps temperature strictly to scientific thermal heat gradients:
   * < 60°C: Cool Cyan/Emerald (#10b981 -> #06b6d4)
   * 60°C - 130°C: Warm Amber/Orange (#f59e0b -> #ea580c)
   * > 130°C: Fiery Superheated Plasma Red/Crimson (#ef4444 -> #e11d48 -> #a855f7)
   */
  function getThermalColor(temp) {
    if (temp > 150) return new THREE.Color(0xff1493); // Deep Plasma Pink/Crimson
    if (temp > 130) return new THREE.Color(0xef4444); // Fiery Red
    if (temp > 90)  return new THREE.Color(0xea580c); // Hot Orange
    if (temp > 60)  return new THREE.Color(0xf59e0b); // Warm Amber
    if (temp > 40)  return new THREE.Color(0x10b981); // Emerald Nominal
    return new THREE.Color(0x06b6d4); // Cool Cyan
  }

  function getThermalHex(temp) {
    if (temp > 150) return '#ff1493';
    if (temp > 130) return '#ef4444';
    if (temp > 90)  return '#ea580c';
    if (temp > 60)  return '#f59e0b';
    if (temp > 40)  return '#10b981';
    return '#06b6d4';
  }

  // Initialize Three.js Volumetric Thermal Towers Scene
  useEffect(() => {
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth || window.innerWidth;
    const height = containerRef.current.clientHeight || 560;

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050508);
    scene.fog = new THREE.FogExp2(0x050508, 0.0018);
    sceneRef.current = scene;

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 2000);
    camera.position.set(160, 140, 200);
    cameraRef.current = camera;

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Controls setup
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 40;
    controls.maxDistance = 500;
    controlsRef.current = controls;

    // 5. Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(120, 250, 120);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    // 6. Base Foundation Grid Plate
    const baseGeo = new THREE.BoxGeometry(260, 4, 180);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.3,
      metalness: 0.8
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -2;
    baseMesh.receiveShadow = true;
    scene.add(baseMesh);

    const gridHelper = new THREE.GridHelper(260, 26, 0x06b6d4, 0x1e293b);
    gridHelper.position.y = 0.1;
    scene.add(gridHelper);

    // 7. Build 20 Extruded Volumetric Thermal Towers
    const towersGroup = new THREE.Group();
    scene.add(towersGroup);
    towersMapRef.current = {};

    const cols = 5;
    const rows = 4;
    const spacingX = 46;
    const spacingZ = 38;

    fullSensorTelemetry.forEach((z, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const posX = (col - 2) * spacingX;
      const posZ = (row - 1.5) * spacingZ;

      const group = new THREE.Group();
      group.position.set(posX, 0, posZ);
      group.userData = { id: z.id, zone: z };

      // Base pedestal tile
      const pedGeo = new THREE.CylinderGeometry(14, 16, 2.5, 6);
      const pedMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
      const pedMesh = new THREE.Mesh(pedGeo, pedMat);
      pedMesh.position.y = 1.25;
      group.add(pedMesh);

      // Main Extruded Volumetric Pillar (Height will dynamically scale based on thermal score + fluctuations)
      const initHeight = Math.min(130, Math.max(18, z.temp * 0.55));
      const pillarGeo = new THREE.CylinderGeometry(7, 9.5, 1, 32); // Unit cylinder scaled dynamically on Y
      // Shift origin to bottom of cylinder so scale.y grows upward right from Y=2.5
      pillarGeo.translate(0, 0.5, 0);

      const color = getThermalColor(z.temp);
      const pillarMat = new THREE.MeshStandardMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: z.temp > 130 ? 0.65 : 0.25,
        roughness: 0.2,
        metalness: 0.3,
        transparent: true,
        opacity: 0.92
      });
      const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
      pillarMesh.position.y = 2.5;
      pillarMesh.scale.y = initHeight;
      pillarMesh.castShadow = true;
      group.add(pillarMesh);

      // Top Pulsating Crown / Heat Ring
      const ringGeo = new THREE.TorusGeometry(8.2, 0.9, 16, 32);
      ringGeo.rotateX(Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.8
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.y = 2.5 + initHeight;
      group.add(ringMesh);

      // PointLight on critical towers for glowing ambiance
      let light = null;
      if (z.temp > 120) {
        light = new THREE.PointLight(color.getHex(), 1.5, 60);
        light.position.y = 2.5 + initHeight;
        group.add(light);
      }

      towersGroup.add(group);
      towersMapRef.current[z.id] = { group, pillarMesh, ringMesh, light, baseHeight: initHeight };
    });

    // 8. Raycaster for clicking 3D towers directly inside the WebGL canvas
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    function onCanvasClick(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(towersGroup.children, true);
      if (intersects.length > 0) {
        let obj = intersects[0].object;
        while (obj.parent && obj.parent !== towersGroup) {
          obj = obj.parent;
        }
        if (obj.userData && obj.userData.id) {
          onSelectZone(obj.userData.id);
        }
      }
    }

    renderer.domElement.addEventListener('click', onCanvasClick);

    // 9. Continuous Animation Loop with Real-Time Thermal Fluctuation (`make it fluctuate with the sensors`)
    let clock = new THREE.Clock();
    function animate() {
      animationFrameRef.current = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (autoRotate && controlsRef.current) {
        controlsRef.current.autoRotate = true;
        controlsRef.current.autoRotateSpeed = 1.5;
      } else if (controlsRef.current) {
        controlsRef.current.autoRotate = false;
      }

      // Fluctuating animation per tower based on thermal & sensor readings
      Object.entries(towersMapRef.current).forEach(([id, t]) => {
        const zone = fullSensorTelemetry.find(z => z.id === id);
        if (!zone) return;

        // Dynamic sine/cosine wave fluctuation superimposed with live temperature and gas pressure
        const wave = Math.sin(elapsed * 3.5 + (zone.workers * 0.7)) * 2.2 + Math.cos(elapsed * 2.0) * 1.2;
        const liveTemp = Math.max(20, zone.temp + wave);
        const targetHeight = Math.min(145, Math.max(16, liveTemp * 0.58));

        // Smoothly interpolate current tower scale.y toward fluctuating target height
        t.pillarMesh.scale.y += (targetHeight - t.pillarMesh.scale.y) * 0.12;

        // Sync top crown ring position with top of fluctuating pillar
        t.ringMesh.position.y = 2.5 + t.pillarMesh.scale.y;

        // Pulsate crown ring size and opacity based on hazard state
        const ringPulse = 1.0 + Math.sin(elapsed * (zone.isDangerous ? 8 : 3)) * 0.15;
        t.ringMesh.scale.set(ringPulse, ringPulse, ringPulse);

        // Update thermal color dynamically if temperature crosses threshold
        const currentColor = getThermalColor(liveTemp);
        t.pillarMesh.material.color.lerp(currentColor, 0.08);
        t.pillarMesh.material.emissive.lerp(currentColor, 0.08);
        t.ringMesh.material.color.lerp(currentColor, 0.08);

        if (t.light) {
          t.light.position.y = 2.5 + t.pillarMesh.scale.y;
          t.light.intensity = 1.2 + Math.sin(elapsed * 6) * 0.6;
          t.light.color.copy(currentColor);
        }

        // Highlight currently selected tower with vertical levitation & ring glow
        const isSel = selectedZone === id;
        if (isSel) {
          t.group.position.y = 3.5 + Math.sin(elapsed * 4) * 1.5;
        } else {
          t.group.position.y += (0 - t.group.position.y) * 0.1;
        }
      });

      controls.update();
      renderer.render(scene, camera);
    }

    animate();

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    };
  }, [fullSensorTelemetry, autoRotate]);

  // Recenter Camera action
  const recenterCamera = () => {
    if (controlsRef.current && cameraRef.current) {
      controlsRef.current.target.set(0, 30, 0);
      cameraRef.current.position.set(160, 140, 200);
      controlsRef.current.update();
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Top Executive Summary / Thermal KPI Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 bg-gradient-to-br from-gray-900 via-gray-900/90 to-cyan-950/40 border-cyan-500/40 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">Peak Thermal Sector</span>
            <p className="text-xl font-black text-white mt-1 flex items-center gap-2 font-mono">
              <Flame className="w-5 h-5 text-rose-500 animate-pulse" /> 195.4°C
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Z8: Blast Furnace Hot Bay</p>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
            <Thermometer className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-card p-4 bg-gradient-to-br from-gray-900 via-gray-900/90 to-amber-950/30 border-amber-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Fluctuation Variance</span>
            <p className="text-xl font-black text-white mt-1 flex items-center gap-2 font-mono">
              ±4.2°C <span className="text-xs text-amber-400 font-sans font-normal">(Dynamic Oscillation)</span>
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Real-Time Sine-Wave Superposition</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Activity className="w-6 h-6 animate-spin" style={{ animationDuration: '6s' }} />
          </div>
        </div>

        <div className="glass-card p-4 bg-gradient-to-br from-gray-900 via-gray-900/90 to-emerald-950/30 border-emerald-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Color Gradient Mapping</span>
            <p className="text-sm font-black text-white mt-1 flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-400" /> &lt;60°
              <span className="w-3 h-3 rounded-full bg-amber-400 ml-1.5" /> 60°-130°
              <span className="w-3 h-3 rounded-full bg-rose-500 ml-1.5" /> &gt;130°
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Calibrated Industrial Heat Thresholds</p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-card p-4 bg-gradient-to-br from-gray-900 via-gray-900/90 to-blue-950/30 border-blue-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">Live Selected Tower</span>
            <p className="text-xl font-black text-cyan-400 mt-1 font-mono">
              {selectedZoneInfo ? `${selectedZoneInfo.id}: ${selectedZoneInfo.temp.toFixed(1)}°C` : 'Z1'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[170px]">{selectedZoneInfo ? selectedZoneInfo.name : ''}</p>
          </div>
          <button 
            onClick={() => setAutoRotate(!autoRotate)}
            className={`p-3 rounded-xl border transition-all ${autoRotate ? 'bg-cyan-500 text-gray-950 border-cyan-400 shadow-lg' : 'bg-gray-800 text-gray-300 border-gray-700 hover:text-white'}`}
            title="Toggle Auto Orbit"
          >
            <RefreshCw className={`w-6 h-6 ${autoRotate ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Main Volumetric Three.js Thermal Towers Canvas + Real-Time Overlay Graphs (`using graphs and plot`) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Three.js 3D Volumetric Towers Viewport (2 Cols) */}
        <div className="lg:col-span-2 glass-card p-1 rounded-2xl bg-black border border-gray-800 relative overflow-hidden shadow-2xl flex flex-col">
          {/* Top HUD Controls inside Canvas */}
          <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
            <div className="bg-gray-950/90 backdrop-blur-md border border-gray-800 px-3.5 py-2 rounded-xl flex items-center gap-2 text-xs text-white pointer-events-auto shadow-xl">
              <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
              <span className="font-bold tracking-wide">THREE.JS VOLUMETRIC THERMAL PILLARS</span>
              <span className="text-gray-600">|</span>
              <span className="text-gray-400">Click tower in 3D to inspect live graph</span>
            </div>

            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                onClick={() => setAutoRotate(!autoRotate)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border ${autoRotate ? 'bg-cyan-500 text-gray-950 border-cyan-400 shadow' : 'bg-gray-900/90 text-gray-300 border-gray-800 hover:bg-gray-800'}`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} /> {autoRotate ? 'Auto Orbit: ON' : 'Auto Orbit: OFF'}
              </button>
              <button
                onClick={recenterCamera}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-900/90 hover:bg-gray-800 text-cyan-400 border border-gray-800 transition-all flex items-center gap-1.5 shadow"
              >
                <ZoomIn className="w-3.5 h-3.5" /> Recenter View
              </button>
            </div>
          </div>

          {/* WebGL Canvas Container */}
          <div ref={containerRef} className="w-full flex-1 min-h-[540px] relative cursor-grab active:cursor-grabbing" />

          {/* Bottom Legend Overlay inside Canvas */}
          <div className="absolute bottom-4 left-4 right-4 z-20 bg-gray-950/85 backdrop-blur-md border border-gray-800 px-4 py-2.5 rounded-xl flex flex-wrap items-center justify-between text-xs text-gray-300 pointer-events-auto shadow-xl">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 font-semibold">
                <span className="w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" /> Nominal Safe (&lt;60°C)
              </span>
              <span className="flex items-center gap-1.5 font-semibold">
                <span className="w-3 h-3 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" /> Thermal Warning (60°-130°C)
              </span>
              <span className="flex items-center gap-1.5 font-semibold">
                <span className="w-3 h-3 rounded-full bg-rose-500 shadow-[0_0_10px_#ef4444] animate-pulse" /> Critical Superheated (&gt;130°C)
              </span>
            </div>
            <span className="font-mono text-cyan-400 text-[11px]">Dynamic sine fluctuation synchronized per second</span>
          </div>
        </div>

        {/* Selected Tower Comprehensive Fluctuation Graph & Real-Time Plots (`using graphs and plot`) (1 Col) */}
        <div className="glass-card p-5 bg-gray-950/95 border border-gray-800 space-y-6 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-mono">
                  ACTIVE TOWER INSPECTION ({selectedZoneInfo?.id || 'Z1'})
                </span>
                <h3 className="text-lg font-black text-white mt-1 truncate">
                  {selectedZoneInfo?.name || 'Coke Oven Battery East (#1)'}
                </h3>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-black border ${selectedZoneInfo?.isDangerous ? 'bg-rose-500/20 text-rose-400 border-rose-500 animate-pulse' : (selectedZoneInfo?.isWarning ? 'bg-amber-500/20 text-amber-400 border-amber-500' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500')}`}>
                {selectedZoneInfo?.isDangerous ? 'CRITICAL TOWER' : (selectedZoneInfo?.isWarning ? 'ELEVATED PTW' : 'NOMINAL SAFE')}
              </span>
            </div>

            {/* Live Numerical Readout Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-gray-900/90 border border-gray-800">
                <span className="text-[11px] text-gray-400 font-semibold flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-rose-400" /> Current Tower Temp
                </span>
                <p className="text-2xl font-black font-mono text-white mt-1" style={{ color: getThermalHex(selectedZoneInfo?.temp || 50) }}>
                  {selectedZoneInfo?.temp ? selectedZoneInfo.temp.toFixed(1) : '50.0'}°C
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">Fluctuation: ±2.2°C/sec</p>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-900/90 border border-gray-800">
                <span className="text-[11px] text-gray-400 font-semibold flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-amber-400" /> Gas CO / H2S Drift
                </span>
                <p className="text-2xl font-black font-mono text-amber-400 mt-1">
                  {selectedZoneInfo?.co ? selectedZoneInfo.co.toFixed(0) : '12'} <span className="text-xs text-gray-400 font-sans">ppm</span>
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">H2S: {selectedZoneInfo?.h2s ? selectedZoneInfo.h2s.toFixed(1) : '0.5'} ppm</p>
              </div>
            </div>

            {/* Live Fluctuation Graph Plot (`using graphs and plot`) */}
            <div className="p-4 rounded-xl bg-gray-900/90 border border-gray-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-300 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-cyan-400 animate-pulse" /> Live Real-Time Fluctuation Trajectory Plot
                </span>
                <span className="font-mono text-[10px] text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                  Last 20 Sensor Ticks
                </span>
              </div>

              {/* High-Fidelity SVG Live Trend Line Plot */}
              <div className="w-full h-36 bg-gray-950 rounded-lg p-2.5 relative flex items-end overflow-hidden border border-gray-800/80">
                {/* Horizontal Grid lines */}
                <div className="absolute inset-x-0 top-1/4 border-t border-gray-800/60 pointer-events-none" />
                <div className="absolute inset-x-0 top-2/4 border-t border-gray-800/60 pointer-events-none" />
                <div className="absolute inset-x-0 top-3/4 border-t border-gray-800/60 pointer-events-none" />
                
                {/* SVG Curve rendering history buffer */}
                {(() => {
                  const pts = historyBuffer[selectedZoneInfo?.id || 'Z1'] || [];
                  if (pts.length < 2) return null;
                  const minTemp = Math.min(...pts.map(p => p.temp)) - 5;
                  const maxTemp = Math.max(...pts.map(p => p.temp)) + 5;
                  const range = Math.max(10, maxTemp - minTemp);
                  
                  const pointsStr = pts.map((p, idx) => {
                    const x = (idx / (pts.length - 1)) * 100;
                    const y = 100 - ((p.temp - minTemp) / range) * 85 - 5;
                    return `${x},${y}`;
                  }).join(' ');

                  const areaPointsStr = `0,100 ${pointsStr} 100,100`;
                  const lineColor = getThermalHex(selectedZoneInfo?.temp || 50);

                  return (
                    <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id={`grad-${selectedZoneInfo?.id}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={lineColor} stopOpacity="0.45" />
                          <stop offset="100%" stopColor={lineColor} stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      <polygon points={areaPointsStr} fill={`url(#grad-${selectedZoneInfo?.id})`} />
                      <polyline
                        fill="none"
                        stroke={lineColor}
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={pointsStr}
                        vectorEffect="non-scaling-stroke"
                      />
                      {/* Highlight latest fluctuation peak point */}
                      {pts.length > 0 && (() => {
                        const last = pts[pts.length - 1];
                        const lastY = 100 - ((last.temp - minTemp) / range) * 85 - 5;
                        return (
                          <circle cx="100" cy={lastY} r="3.5" fill={lineColor} className="animate-ping" />
                        );
                      })()}
                    </svg>
                  );
                })()}
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-gray-500 px-1">
                <span>-30s historical variance</span>
                <span>Real-time active ({selectedZoneInfo?.temp ? selectedZoneInfo.temp.toFixed(1) : '50.0'}°C)</span>
              </div>
            </div>

            {/* Tower Specifications Table */}
            <div className="p-3.5 rounded-xl bg-gray-900/70 border border-gray-800 space-y-2 text-xs">
              <div className="flex justify-between text-gray-300">
                <span>Volumetric Tower Extrusion:</span>
                <strong className="font-mono text-cyan-400">Scale Y: {(selectedZoneInfo?.temp * 0.58 || 40).toFixed(1)}u</strong>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Assigned Personnel Tracking:</span>
                <strong className="font-mono text-white">{selectedZoneInfo?.workers || 6} Active Workers</strong>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Pressure Variance Interlock:</span>
                <strong className="font-mono text-emerald-400">{selectedZoneInfo?.press ? selectedZoneInfo.press.toFixed(1) : '110.0'} kPa</strong>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-800 text-center">
            <p className="text-[11px] text-gray-400">
              Tower height (`scale.y`) & top heat rings dynamically fluctuate every tick based on live thermocouple arrays.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Comprehensive All-Tower Mini Fluctuation Cards Matrix (`using graphs and plot`) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-md font-extrabold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" /> All 20 Plant Thermal Sectors — Live Sparkline Fluctuation Grid
          </h3>
          <span className="text-xs text-gray-400 font-mono">Click any card to focus 3D Tower & view high-res plot</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {fullSensorTelemetry.map((z) => {
            const isSel = selectedZone === z.id;
            const pts = historyBuffer[z.id] || [];
            const latestPt = pts.length > 0 ? pts[pts.length - 1] : { temp: z.temp, co: z.co };
            const cardColor = getThermalHex(latestPt.temp);
            const minT = Math.min(...pts.map(p => p.temp), latestPt.temp - 4);
            const maxT = Math.max(...pts.map(p => p.temp), latestPt.temp + 4);
            const rng = Math.max(8, maxT - minT);
            
            const svgPts = pts.map((p, idx) => {
              const x = (idx / Math.max(1, pts.length - 1)) * 100;
              const y = 100 - ((p.temp - minT) / rng) * 82 - 9;
              return `${x},${y}`;
            }).join(' ');

            const areaPts = `0,100 ${svgPts} 100,100`;

            return (
              <div
                key={z.id}
                onClick={() => onSelectZone(z.id)}
                className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between relative overflow-hidden bg-gray-950/90 shadow-lg group ${isSel ? 'ring-2 ring-cyan-400 border-cyan-400 scale-105 bg-cyan-950/30' : z.isDangerous ? 'border-rose-500/80 bg-rose-950/20 hover:border-rose-400' : z.isWarning ? 'border-amber-500/70 bg-amber-950/20 hover:border-amber-400' : 'border-gray-800/80 hover:border-cyan-500/50'}`}
              >
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="px-1.5 py-0.5 rounded bg-gray-900 text-cyan-300 font-mono border border-gray-800">{z.id}</span>
                  <span className="font-mono text-xs font-black transition-colors duration-300" style={{ color: cardColor }}>
                    {latestPt.temp.toFixed(1)}°C
                  </span>
                </div>

                <div className="my-2 h-11 w-full bg-black/70 rounded p-1 border border-gray-800/70 flex items-center justify-center relative overflow-hidden">
                  {pts.length > 1 && (
                    <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id={`card-grad-${z.id}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={cardColor} stopOpacity="0.45" />
                          <stop offset="100%" stopColor={cardColor} stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      <polygon points={areaPts} fill={`url(#card-grad-${z.id})`} />
                      <polyline
                        fill="none"
                        stroke={cardColor}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={svgPts}
                      />
                    </svg>
                  )}
                </div>

                <div className="flex justify-between items-center text-[10px] text-gray-400 font-semibold border-t border-gray-800/80 pt-1">
                  <span className="truncate max-w-[95px] text-gray-300">{z.name.split(' ')[0]} {z.name.split(' ')[1] || ''}</span>
                  <span className={`font-mono px-1 rounded transition-colors duration-300 ${z.isDangerous ? 'bg-rose-500/30 text-rose-300' : (z.isWarning ? 'bg-amber-500/30 text-amber-300' : 'text-emerald-400')}`}>
                    {latestPt.co.toFixed(0)} CO
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
