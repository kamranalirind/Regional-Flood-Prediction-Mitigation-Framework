import React from 'react';
import { Bell, User, LogOut, Menu } from 'lucide-react';

export default function Header({ user, alertCount, onLogout, onMenuToggle, onBell }) {
  return (
    <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-4 flex-1">
        <button onClick={onMenuToggle} className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
          <Menu size={20} />
        </button>
        <p className="hidden sm:block text-xs font-black uppercase tracking-widest text-slate-400">
          Regional Flood Prediction Framework
        </p>
      </div>

      <div className="flex items-center gap-2 sm:gap-6">
        <button onClick={onBell} className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors" title="Alert Center">
          <Bell size={20} />
          {alertCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-black rounded-full border-2 border-white flex items-center justify-center">
              {alertCount > 9 ? '9+' : alertCount}
            </span>
          )}
        </button>
        <div className="h-8 w-px bg-slate-200 hidden sm:block" />
        <div className="flex items-center gap-2 sm:gap-3 pl-2">
          <div className="text-right hidden md:block">
            <p className="text-sm font-semibold text-slate-900 leading-none">{user?.name}</p>
            <p className="text-[10px] text-slate-500 font-medium uppercase mt-1">{user?.role}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700 shadow-sm">
            <User size={22} />
          </div>
          <button onClick={onLogout} className="p-2 text-slate-400 hover:text-red-500 transition-colors" title="Logout">
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
