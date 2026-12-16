import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React from 'react';
import { LayoutDashboard, Activity, Map as MapIcon, BarChart3, Settings, AlertTriangle, ChevronRight, CloudRain, X } from 'lucide-react';
import { cn } from '../lib/utils';
const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'prediction', label: 'Flood Prediction', icon: Activity },
    { id: 'analysis', label: 'Impact Analysis', icon: BarChart3 },
    { id: 'map', label: 'Regional Map', icon: MapIcon },
    { id: 'alerts', label: 'Alert Center', icon: AlertTriangle },
    { id: 'settings', label: 'Settings', icon: Settings },
];
export default function Sidebar({ activeTab, setActiveTab, isOpen, setIsOpen }) {
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: cn("fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300", isOpen ? "opacity-100" : "opacity-0 pointer-events-none"), onClick: () => setIsOpen(false) }), _jsxs("div", { className: cn("fixed left-0 top-0 h-screen bg-white border-r border-slate-200 flex flex-col z-50 transition-transform duration-300 w-64 lg:translate-x-0", isOpen ? "translate-x-0" : "-translate-x-full"), children: [_jsxs("div", { className: "p-6 flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200", children: _jsx(CloudRain, { size: 24 }) }), _jsxs("div", { children: [_jsx("h1", { className: "font-bold text-slate-900 leading-tight", children: "FloodGuard" }), _jsx("p", { className: "text-[10px] text-slate-500 font-bold tracking-wider uppercase", children: "AI Prediction" })] })] }), _jsx("button", { onClick: () => setIsOpen(false), className: "lg:hidden p-2 text-slate-400 hover:text-slate-600", children: _jsx(X, { size: 20 }) })] }), _jsx("nav", { className: "flex-1 px-4 py-4 space-y-1 overflow-y-auto", children: navItems.map((item) => (_jsxs("button", { onClick: () => {
                                setActiveTab(item.id);
                                setIsOpen(false);
                            }, className: cn("w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-200", activeTab === item.id
                                ? "bg-blue-600 text-white shadow-lg shadow-blue-100"
                                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"), children: [_jsx(item.icon, { size: 20, className: activeTab === item.id ? "text-white" : "text-slate-400 group-hover:text-slate-600" }), _jsx("span", { className: "flex-1 text-left", children: item.label }), activeTab === item.id && _jsx(ChevronRight, { size: 14, className: "text-white/70" })] }, item.id))) }), _jsx("div", { className: "p-4 mt-auto", children: _jsxs("div", { className: "bg-slate-50 rounded-2xl p-4 border border-slate-100", children: [_jsxs("div", { className: "flex items-center gap-2 mb-2", children: [_jsx("div", { className: "w-2 h-2 rounded-full bg-green-500 animate-pulse" }), _jsx("span", { className: "text-xs font-bold text-slate-700 uppercase tracking-tighter", children: "Engine Status: Online" })] }), _jsx("p", { className: "text-[10px] text-slate-500 leading-relaxed font-medium", children: "Geospatial analysis active for Sindh Delta basin sectors." })] }) })] })] }));
}
