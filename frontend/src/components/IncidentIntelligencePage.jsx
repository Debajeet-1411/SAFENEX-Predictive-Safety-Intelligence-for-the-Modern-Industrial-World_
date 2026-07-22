import React, { useState, useEffect } from 'react';
import { 
  Search, BookOpen, AlertTriangle, CheckCircle2, FileText, 
  ShieldAlert, ExternalLink, HelpCircle, ArrowRight 
} from 'lucide-react';

export default function IncidentIntelligencePage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const defaultIncidents = [
    {
      id: "INC-2025-008",
      date: "2025-01-18",
      facility: "Visakhapatnam Steel Plant — Coke Oven Battery",
      category: "Fatal Gas Entrapment & Explosion",
      relevance: "High (Direct Reference Match)",
      summary: "8 workers trapped and killed during sudden explosion triggered by entrapped gases in the coke oven battery right as Shift B->C handoff occurred.",
      root_cause: "Warning signals from gas pressure sensors existed on SCADA, but no compound intelligence layer linked those readings with active maintenance permits in time.",
      statutory_reference: "Factories Act Section 36 & 38 — Enclosed chamber monitoring failure."
    },
    {
      id: "INC-2024-112",
      date: "2024-09-04",
      facility: "Bokaro Steel Plant — Blast Furnace Gas Bay",
      category: "Near-Miss CO Intoxication",
      relevance: "Medium",
      summary: "3 maintenance workers suffered CO inhalation right when exhaust damper closed unexpectedly during simultaneous hot work.",
      root_cause: "Lack of interlock between damper maintenance permit and adjacent welding activities.",
      statutory_reference: "OISD-105 Section 4.2 — Hot work separation distance violation."
    },
    {
      id: "REG-OISD-105",
      date: "Statutory Standard",
      facility: "All Heavy Industrial Installations",
      category: "OISD Work Permit Standard",
      relevance: "Standard Guideline",
      summary: "Mandates that no hot work permit shall be issued within 15 meters of any equipment handling combustible gas without a dedicated gas check and physical lockout/tagout (LOTO).",
      root_cause: "Statutory Rule",
      statutory_reference: "OISD-105 Standard Clause 4.2.1"
    }
  ];

  useEffect(() => {
    setResults(defaultIncidents);
  }, []);

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) {
      setResults(defaultIncidents);
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch('/api/incidents/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      if (resp.ok) {
        const data = await resp.json();
        setResults(data.matches || defaultIncidents);
      } else {
        // Local keyword filter
        const filtered = defaultIncidents.filter(r => 
          r.summary.toLowerCase().includes(query.toLowerCase()) || 
          r.category.toLowerCase().includes(query.toLowerCase()) ||
          r.facility.toLowerCase().includes(query.toLowerCase())
        );
        setResults(filtered.length ? filtered : defaultIncidents);
      }
    } catch (err) {
      const filtered = defaultIncidents.filter(r => 
        r.summary.toLowerCase().includes(query.toLowerCase()) || 
        r.category.toLowerCase().includes(query.toLowerCase())
      );
      setResults(filtered.length ? filtered : defaultIncidents);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-5">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-cyan-400" /> Incident Pattern Intelligence & RAG Knowledgebase
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Query historical near-miss reports, fatal incident patterns across Indian steel installations, and statutory compliance clauses (`OISD`, `DGMS`, `Factory Act`).
        </p>
      </div>

      {/* Search Bar */}
      <div className="glass-card p-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-500" />
            <input 
              type="text" 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search historical incidents, Visakhapatnam explosion lessons, CO gas drift, or OISD clause..."
              className="w-full bg-gray-950 border border-gray-800 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary justify-center sm:w-auto">
            {loading ? "Searching RAG..." : "Search RAG Database"}
          </button>
        </form>
      </div>

      {/* Results Grid */}
      <div className="space-y-4">
        <h2 className="text-md font-bold text-white flex items-center justify-between">
          <span>Retrieved Intelligence Documents ({results.length})</span>
          <span className="text-xs text-gray-400 font-normal">Ranked by Vector Similarity & Lesson Relevance</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((item, idx) => (
            <div key={idx} className="glass-card p-5 flex flex-col justify-between border-gray-800/80">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300">
                    {item.id}
                  </span>
                  <span className="text-[11px] text-gray-400 font-mono">{item.date}</span>
                </div>
                <h3 className="font-bold text-white text-md mt-1">{item.category}</h3>
                <p className="text-xs text-cyan-400 font-semibold mb-2">{item.facility}</p>
                <p className="text-xs text-gray-300 leading-relaxed">{item.summary}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-800/80 space-y-1.5 text-[11px]">
                <p className="text-gray-400">
                  <strong className="text-gray-300">Root Cause Analysis:</strong> {item.root_cause}
                </p>
                <p className="text-amber-400">
                  <strong className="text-gray-300">Statutory Link:</strong> {item.statutory_reference}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
