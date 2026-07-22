import React, { useState, useEffect, useCallback } from 'react';
import useWebSocket, { ReadyState } from 'react-use-websocket';
import { 
  ShieldAlert, Activity, Eye, FileText, BookOpen, 
  CheckCircle2, BarChart3, Settings, Zap, Clock, 
  Menu, X, Radio, AlertTriangle, Layers 
} from 'lucide-react';

// Import our new components
import CommandCenter from './components/CommandCenter';
import LivePlantMapPage from './components/LivePlantMapPage';
import AIRiskInvestigationPage from './components/AIRiskInvestigationPage';
import PermitIntelligencePage from './components/PermitIntelligencePage';
import IncidentIntelligencePage from './components/IncidentIntelligencePage';
import EmergencyResponsePage from './components/EmergencyResponsePage';
import ComplianceCenterPage from './components/ComplianceCenterPage';
import AnalyticsPage from './components/AnalyticsPage';
import SettingsIntegrationsPage from './components/SettingsIntegrationsPage';
import Heatmap3DPage from './components/Heatmap3DPage';

const WS_URL = 'ws://localhost:8000/ws/stream';
const API_URL = '/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('HOME');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Core state from REST + WebSocket
  const [appState, setAppState] = useState({
    workers: {},
    zones: {},
    sensors: {},
    incidents: {},
    permits: {},
  });

  const [timelineState, setTimelineState] = useState({
    minute: 0.0,
    shift_name: "Shift B (14:00 - 22:00)",
    shift_status: "Nominal Operations",
    active_permits: [],
    zone_telemetry: {
      Z1: { CO: 12.0, CH4: 0.1, H2S: 0.5 },
      Z3: { CO: 5.0, CH4: 0.05, H2S: 1.5 }
    },
    milestone_events: []
  });

  const [predictionTree, setPredictionTree] = useState({
    minute: 0.0,
    active_branch_id: "branch_a",
    lead_time_to_critical_incident: null,
    branches: [
      {
        branch_id: "branch_a",
        name: "Nominal Shift Progression",
        status: "NOMINAL",
        probability: 98.0,
        description: "Standard operations continue under safe gas and thermal limits."
      }
    ]
  });

  const [aiAnalysis, setAiAnalysis] = useState({
    minute: 0.0,
    groq_analysis: {
      confidence_score: 0.94,
      compound_correlations: ["All zones operating normally."]
    },
    gemini_report: {
      executive_summary: "Continuous Groq + Gemini monitoring active. All sectors within statutory threshold."
    }
  });

  // Fetch initial REST state on load
  const fetchAllState = useCallback(() => {
    fetch(`${API_URL}/state`)
      .then(res => res.json())
      .then(data => {
        setAppState({
          workers: data.workers || {},
          zones: data.zones || {},
          sensors: data.sensors || {},
          incidents: data.active_incidents || {},
          permits: data.permits || {},
        });
      })
      .catch(() => {});

    fetch(`${API_URL}/timeline/current`)
      .then(res => res.json())
      .then(data => { if (data.minute !== undefined) setTimelineState(data); })
      .catch(() => {});

    fetch(`${API_URL}/prediction-tree/current`)
      .then(res => res.json())
      .then(data => { if (data.branches) setPredictionTree(data); })
      .catch(() => {});

    fetch(`${API_URL}/ai-analysis/current`)
      .then(res => res.json())
      .then(data => { if (data.gemini_report) setAiAnalysis(data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchAllState();
  }, [fetchAllState]);

  // WebSocket Connection
  const { lastJsonMessage, readyState } = useWebSocket(WS_URL, {
    shouldReconnect: () => true,
    reconnectAttempts: 20,
    reconnectInterval: 2000,
  });

  useEffect(() => {
    if (lastJsonMessage) {
      const { topic, data } = lastJsonMessage;
      if (topic === 'timeline_tick' && data) {
        setTimelineState(data);
      } else if (topic === 'prediction_tree_update' && data) {
        setPredictionTree(data);
      } else if (topic === 'ai_analysis_update' && data) {
        setAiAnalysis(data);
      } else if (topic === 'worker_movement' || topic === 'worker_fatigue') {
        setAppState(prev => ({
          ...prev,
          workers: { ...prev.workers, [data.worker_id]: { ...(prev.workers[data.worker_id] || {}), ...data } }
        }));
      }
    }
  }, [lastJsonMessage]);

  // Timeline scrubber control handlers
  async function handleTimelineControl(action, val) {
    try {
      if (action === 'jump') {
        const resp = await fetch(`${API_URL}/timeline/jump`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ minute: val })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.timeline) setTimelineState(data.timeline);
          if (data.prediction_tree) setPredictionTree(data.prediction_tree);
          if (data.ai_analysis) setAiAnalysis(data.ai_analysis);
        } else {
          // Local fallback visual update
          setTimelineState(prev => ({ ...prev, minute: val }));
        }
      } else if (action === 'step') {
        const resp = await fetch(`${API_URL}/timeline/step`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ step_minutes: val })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.timeline) setTimelineState(data.timeline);
          if (data.prediction_tree) setPredictionTree(data.prediction_tree);
          if (data.ai_analysis) setAiAnalysis(data.ai_analysis);
        } else {
          setTimelineState(prev => ({ ...prev, minute: Math.min(60, Math.max(0, prev.minute + val)) }));
        }
      }
    } catch (err) {
      if (action === 'jump') setTimelineState(prev => ({ ...prev, minute: val }));
      if (action === 'step') setTimelineState(prev => ({ ...prev, minute: Math.min(60, Math.max(0, prev.minute + val)) }));
    }
  }

  // Navigation Items
  const navItems = [
    { id: 'HOME', label: 'Command Center', icon: Activity },
    { id: 'LIVE PLANT MAP', label: 'Live Digital Twin Map', icon: Eye },
    { id: '3D FACTORY HEATMAP', label: '3D Factory Heatmap & Sensors', icon: Layers },
    { id: 'AI RISK INVESTIGATION', label: 'AI Risk Investigation', icon: ShieldAlert },
    { id: 'PERMIT INTELLIGENCE', label: 'Permit Intelligence', icon: FileText },
    { id: 'INCIDENT INTELLIGENCE', label: 'Incident Intelligence RAG', icon: BookOpen },
    { id: 'EMERGENCY RESPONSE', label: 'Emergency Response', icon: Zap },
    { id: 'COMPLIANCE CENTER', label: 'Compliance Audit', icon: CheckCircle2 },
    { id: 'ANALYTICS', label: 'Safety Analytics', icon: BarChart3 },
    { id: 'SETTINGS', label: 'Settings & Integrations', icon: Settings }
  ];

  const minute = timelineState?.minute || 0.0;
  const activeBranchId = predictionTree?.active_branch_id || "branch_a";

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex overflow-x-hidden">
      {/* Mobile Sidebar Toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg bg-gray-900 border border-gray-800 text-cyan-400 shadow-lg"
        >
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-gray-900/95 border-r border-gray-800/80 backdrop-blur-xl flex flex-col justify-between transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div>
          {/* Logo & Platform Branding */}
          <div className="p-6 border-b border-gray-800/80">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 text-gray-950 font-black shadow-[0_0_15px_rgba(6,182,212,0.5)]">
                SX
              </div>
              <div>
                <h1 className="font-extrabold text-md tracking-tight text-white flex items-center gap-1.5">
                  SAFENEX <span className="text-cyan-400 text-xs">AI</span>
                </h1>
                <p className="text-[10px] text-gray-400">The Next Generation of Industrial Safety.</p>
              </div>
            </div>

            {/* Live Status indicator */}
            <div className="mt-4 flex items-center justify-between bg-gray-950 p-2 rounded border border-gray-800 text-xs">
              <span className="flex items-center gap-1.5">
                <Radio className={`w-3.5 h-3.5 ${readyState === ReadyState.OPEN ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
                <span>{readyState === ReadyState.OPEN ? 'WS Live Stream' : 'Connecting...'}</span>
              </span>
              <span className="font-mono text-cyan-400 font-bold">{minute.toFixed(1)}m</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-210px)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left ${isActive ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/10 text-cyan-400 border border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'text-gray-400 hover:text-white hover:bg-gray-800/60'}`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-gray-500'}`} />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'EMERGENCY RESPONSE' && activeBranchId === 'branch_c' && (
                    <span className="ml-auto w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Facility & Shift Card */}
        <div className="p-4 border-t border-gray-800/80 bg-gray-950/60">
          <div className="text-[11px] space-y-1">
            <div className="flex justify-between text-gray-400">
              <span>Facility:</span>
              <strong className="text-gray-200">Visakhapatnam Steel</strong>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Current Branch:</span>
              <strong className={activeBranchId === 'branch_c' ? 'text-rose-400' : (activeBranchId === 'branch_b' ? 'text-amber-400' : 'text-emerald-400')}>
                {activeBranchId.toUpperCase()}
              </strong>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-screen overflow-y-auto overflow-x-hidden">
        {/* Top Sticky Bar */}
        <header className="sticky top-0 z-30 bg-gray-950/80 backdrop-blur-md border-b border-gray-800 px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3 pl-10 lg:pl-0">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Active Module:</span>
            <span className="px-2.5 py-1 rounded-md bg-gray-900 border border-gray-800 text-sm font-extrabold text-white">
              {navItems.find(n => n.id === activeTab)?.label || 'Command Center'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick Timeline Status Badge */}
            <div className="hidden sm:flex items-center gap-2 bg-gray-900/80 px-3 py-1.5 rounded-lg border border-gray-800 text-xs">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span>Time: <strong className="text-white">{minute.toFixed(1)} / 60.0</strong></span>
              <span className="mx-1 text-gray-700">|</span>
              <span className={activeBranchId === 'branch_c' ? 'text-rose-400 font-bold' : (activeBranchId === 'branch_b' ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold')}>
                {activeBranchId === 'branch_c' ? 'CRITICAL COMPOUND DRIFT' : (activeBranchId === 'branch_b' ? 'GAS WARNING DRIFT' : 'NOMINAL SAFE STATE')}
              </span>
            </div>

            {/* Emergency Quick Trigger */}
            <button 
              onClick={() => setActiveTab('EMERGENCY RESPONSE')}
              className="btn-danger py-1.5 px-3 text-xs"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Emergency Console
            </button>
          </div>
        </header>

        {/* Dynamic Page Rendering */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'HOME' && (
            <CommandCenter 
              state={appState} 
              onNavigate={setActiveTab} 
              timelineState={timelineState} 
              predictionTree={predictionTree} 
              aiAnalysis={aiAnalysis}
            />
          )}
          {activeTab === 'LIVE PLANT MAP' && (
            <LivePlantMapPage 
              state={appState} 
              timelineState={timelineState} 
              onSelectZone={(zid) => {}}
            />
          )}
          {activeTab === '3D FACTORY HEATMAP' && (
            <Heatmap3DPage 
              state={appState} 
              timelineState={timelineState} 
              onSelectZone={(zid) => {}}
            />
          )}
          {activeTab === 'AI RISK INVESTIGATION' && (
            <AIRiskInvestigationPage 
              timelineState={timelineState} 
              predictionTree={predictionTree} 
              aiAnalysis={aiAnalysis}
              onTimelineControl={handleTimelineControl}
            />
          )}
          {activeTab === 'PERMIT INTELLIGENCE' && (
            <PermitIntelligencePage 
              timelineState={timelineState}
            />
          )}
          {activeTab === 'INCIDENT INTELLIGENCE' && (
            <IncidentIntelligencePage />
          )}
          {activeTab === 'EMERGENCY RESPONSE' && (
            <EmergencyResponsePage 
              timelineState={timelineState}
              onTriggerEmergency={() => fetchAllState()}
            />
          )}
          {activeTab === 'COMPLIANCE CENTER' && (
            <ComplianceCenterPage 
              timelineState={timelineState}
            />
          )}
          {activeTab === 'ANALYTICS' && (
            <AnalyticsPage 
              timelineState={timelineState}
            />
          )}
          {activeTab === 'SETTINGS' && (
            <SettingsIntegrationsPage />
          )}
        </div>
      </main>
    </div>
  );
}
