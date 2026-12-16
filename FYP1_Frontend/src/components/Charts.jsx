import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
const data = [
    { name: 'Mon', precipitation: 45, risk: 20 },
    { name: 'Tue', precipitation: 52, risk: 25 },
    { name: 'Wed', precipitation: 88, risk: 65 },
    { name: 'Thu', precipitation: 65, risk: 45 },
    { name: 'Fri', precipitation: 120, risk: 85 },
    { name: 'Sat', precipitation: 90, risk: 60 },
    { name: 'Sun', precipitation: 70, risk: 40 },
];
const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (_jsxs("div", { className: "bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-md", children: [_jsx("p", { className: "text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2", children: label }), payload.map((p, i) => (_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "w-2 h-2 rounded-full", style: { backgroundColor: p.color || p.fill } }), _jsxs("span", { className: "text-sm font-bold", children: [p.name || 'Value', ":"] }), _jsxs("span", { className: "text-sm font-black font-mono ml-auto", children: [p.value, "%"] })] }, i)))] }));
    }
    return null;
};
export function TrendChart() {
    return (_jsx("div", { className: "h-[300px] w-full", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(AreaChart, { data: data, children: [_jsx("defs", { children: _jsxs("linearGradient", { id: "colorRisk", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "5%", stopColor: "#3b82f6", stopOpacity: 0.1 }), _jsx("stop", { offset: "95%", stopColor: "#3b82f6", stopOpacity: 0 })] }) }), _jsx(CartesianGrid, { strokeDasharray: "3 3", vertical: false, stroke: "#f1f5f9" }), _jsx(XAxis, { dataKey: "name", axisLine: false, tickLine: false, tick: { fontSize: 10, fill: '#94a3b8', fontWeight: 700 }, dy: 10 }), _jsx(YAxis, { axisLine: false, tickLine: false, tick: { fontSize: 10, fill: '#94a3b8', fontWeight: 700 } }), _jsx(Tooltip, { content: _jsx(CustomTooltip, {}) }), _jsx(Area, { type: "monotone", dataKey: "risk", stroke: "#3b82f6", strokeWidth: 4, fillOpacity: 1, fill: "url(#colorRisk)", animationDuration: 1500 })] }) }) }));
}
export function ModelComparisonChart() {
    const models = [
        { name: 'Linear Reg', accuracy: 82, color: '#94a3b8' },
        { name: 'SVM', accuracy: 88, color: '#60a5fa' },
        { name: 'Random Forest', accuracy: 94, color: '#3b82f6' },
        { name: 'Decision Tree', accuracy: 85, color: '#2563eb' },
    ];
    return (_jsx("div", { className: "h-[300px] w-full", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(BarChart, { data: models, layout: "vertical", margin: { left: -20 }, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3", horizontal: false, stroke: "#f8fafc" }), _jsx(XAxis, { type: "number", hide: true }), _jsx(YAxis, { dataKey: "name", type: "category", axisLine: false, tickLine: false, tick: { fontSize: 11, fill: '#64748b', fontWeight: 800 }, width: 120 }), _jsx(Tooltip, { cursor: { fill: 'rgba(241, 245, 249, 0.5)' }, content: _jsx(CustomTooltip, {}) }), _jsx(Bar, { dataKey: "accuracy", radius: [0, 12, 12, 0], barSize: 32, children: models.map((entry, index) => (_jsx(Cell, { fill: entry.color }, `cell-${index}`))) })] }) }) }));
}
