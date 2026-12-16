import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

const Tip = ({ active, payload, label, unit }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-white/10">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-sm font-black font-mono ml-auto">
            {p.value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
};

// data: [{ name, precipitation, risk }]   dataKey: 'precipitation' | 'risk'
export function TrendChart({ data, dataKey = 'risk' }) {
  const color = dataKey === 'risk' ? '#3b82f6' : '#06b6d4';
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.15} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis dataKey="name" axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={30} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }} dy={10} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }} />
          <Tooltip content={<Tip unit={dataKey === 'risk' ? '' : ' mm'} />} />
          <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={3} fillOpacity={1} fill="url(#trendFill)" animationDuration={1000} connectNulls />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const COLORS = { 'Linear Regression': '#94a3b8', SVR: '#60a5fa', 'Random Forest': '#3b82f6', 'Decision Tree': '#2563eb' };

// models: [{ modelName, r2Percent, isBest }]
export function ModelComparisonChart({ models }) {
  const data = models.map((m) => ({ name: m.modelName, r2: m.r2Percent, color: COLORS[m.modelName] || '#3b82f6' }));
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: -10 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f8fafc" />
          <XAxis type="number" hide domain={[0, 100]} />
          <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b', fontWeight: 800 }} width={120} />
          <Tooltip cursor={{ fill: 'rgba(241,245,249,0.5)' }} content={<Tip unit="%" />} />
          <Bar dataKey="r2" radius={[0, 12, 12, 0]} barSize={28}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
