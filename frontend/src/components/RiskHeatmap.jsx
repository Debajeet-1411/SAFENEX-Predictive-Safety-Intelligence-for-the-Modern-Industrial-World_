import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';

const ZONES_REF = {
  "Z1": "Blast Furnace",
  "Z2": "Coke Oven",
  "Z3": "Casting",
  "Z4": "Rolling Mill",
  "Z5": "Logistics"
};

export default function RiskHeatmap({ zones }) {
  const data = Object.keys(ZONES_REF).map(id => {
    const risk = zones[id]?.risk_score || 0;
    return {
      name: ZONES_REF[id],
      risk: risk
    };
  });

  const getColor = (risk) => {
    if (risk >= 80) return '#ef4444'; // Red-500
    if (risk >= 60) return '#f97316'; // Orange-500
    if (risk >= 30) return '#eab308'; // Yellow-500
    return '#10b981'; // Emerald-500
  };

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
        <XAxis type="number" domain={[0, 100]} stroke="#9ca3af" />
        <YAxis dataKey="name" type="category" stroke="#9ca3af" width={100} tick={{fontSize: 12}} />
        <RechartsTooltip 
          contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '0.5rem', color: '#f3f4f6' }}
          itemStyle={{ color: '#f3f4f6' }}
        />
        <Bar dataKey="risk" radius={[0, 4, 4, 0]}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={getColor(entry.risk)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
