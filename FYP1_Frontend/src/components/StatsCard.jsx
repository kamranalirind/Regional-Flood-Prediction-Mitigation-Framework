import React from 'react';
import { cn } from '../lib/utils';

export default function StatsCard({ title, value, change, trend, icon: Icon, subValue, onIconClick, iconActionTitle }) {
  const icon = (
    <div className="p-3.5 bg-slate-50 group-hover:bg-blue-50 rounded-2xl text-slate-400 group-hover:text-blue-600 transition-colors">
      <Icon size={24} />
    </div>
  );

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-blue-200 transition-all duration-300 group">
      <div className="flex items-start justify-between mb-5">
        {onIconClick ? (
          <button type="button" onClick={onIconClick} title={iconActionTitle} className="rounded-2xl">
            {icon}
          </button>
        ) : icon}
        {change && (
          <div className="flex flex-col items-end">
            <span className={cn(
              'text-[10px] font-black px-2 py-0.5 rounded-lg border uppercase tracking-wider',
              trend === 'up' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-green-50 text-green-600 border-green-100'
            )}>
              {change}
            </span>
          </div>
        )}
      </div>
      <div>
        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.1em] mb-1.5">{title}</h3>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-900 font-mono tracking-tighter">{value}</span>
          {subValue && (
            <span className="text-[10px] text-slate-500 font-bold bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">{subValue}</span>
          )}
        </div>
      </div>
    </div>
  );
}
