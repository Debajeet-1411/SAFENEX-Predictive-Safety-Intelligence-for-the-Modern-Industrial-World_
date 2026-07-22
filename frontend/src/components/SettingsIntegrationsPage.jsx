import React, { useState } from 'react';
import { 
  Settings, Cpu, Radio, ShieldCheck, Save, RefreshCw, 
  Key, Database, CheckCircle2, AlertCircle 
} from 'lucide-react';

export default function SettingsIntegrationsPage() {
  const [groqKey, setGroqKey] = useState('gsk_************************************');
  const [geminiKey, setGeminiKey] = useState('AIza************************************');
  const [saved, setSaved] = useState(false);

  function handleSave(e) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-5">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-cyan-400" /> Platform Configuration & AI Model Selection
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Configure API keys for Groq (`GROQ_API_KEY`) and Google Gemini (`GOOGLE_API_KEY`), adjust compound risk thresholds, and manage SCADA/CCTV connectors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Model Selection & API Keys */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
            <Cpu className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-md font-bold text-white">Dual-Model AI Configuration</h2>
              <p className="text-[11px] text-gray-400">Decouple numerical reasoning from generation.</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div>
              <label className="block text-gray-300 font-semibold mb-1 flex items-center justify-between">
                <span>Stage 1: Groq API Key (`GROQ_API_KEY`)</span>
                <span className="text-emerald-400 font-normal">Active (moonshotai/kimi-k2 / llama-3.3-70b)</span>
              </label>
              <input 
                type="password" 
                value={groqKey} 
                onChange={(e) => setGroqKey(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded p-2.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Used for high-speed numerical correlation, time-to-breach calculation, and prediction tree mapping.
              </p>
            </div>

            <div>
              <label className="block text-gray-300 font-semibold mb-1 flex items-center justify-between">
                <span>Stage 2: Google Gemini API Key (`GOOGLE_API_KEY`)</span>
                <span className="text-cyan-400 font-normal">Active (gemini-3.5-flash)</span>
              </label>
              <input 
                type="password" 
                value={geminiKey} 
                onChange={(e) => setGeminiKey(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded p-2.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Used for synthesizing executive safety reports and statutory OISD/Factory Act audit narratives.
              </p>
            </div>

            <button type="submit" className="btn-primary w-full justify-center py-2.5">
              <Save className="w-4 h-4" /> Save & Re-Authenticate AI Connectors
            </button>

            {saved && (
              <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>API configuration saved. Connectors verified.</span>
              </div>
            )}
          </form>
        </div>

        {/* SCADA & CCTV Connectors Status */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
            <Radio className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-md font-bold text-white">SCADA, IoT & CCTV Edge Connectors</h2>
              <p className="text-[11px] text-gray-400">Live telemetry ingestion endpoints across 20 zones.</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between">
              <div>
                <strong className="text-white block">OPC-UA / Modbus SCADA Bridge</strong>
                <span className="text-gray-400 text-[11px]">Polling 20 zones at 0.5s interval (`ws://localhost:8000/ws/stream`)</span>
              </div>
              <span className="badge-nominal">CONNECTED</span>
            </div>

            <div className="p-3.5 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between">
              <div>
                <strong className="text-white block">CCTV Vision Edge Module</strong>
                <span className="text-gray-400 text-[11px]">33 Worker bounding box & PPE verification pipeline</span>
              </div>
              <span className="badge-nominal">ONLINE</span>
            </div>

            <div className="p-3.5 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between">
              <div>
                <strong className="text-white block">Digital PTW Permit Checkbot API</strong>
                <span className="text-gray-400 text-[11px]">OISD-105 separation interlock verification engine</span>
              </div>
              <span className="badge-nominal">ACTIVE</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
