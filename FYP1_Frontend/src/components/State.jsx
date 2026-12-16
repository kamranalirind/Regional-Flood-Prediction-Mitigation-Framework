import React from 'react';
import { AlertCircle } from 'lucide-react';

export function Loading({ text = 'Loading...' }) {
  return (
    <div className="h-[40vh] flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-slate-100 border-t-blue-600 rounded-full animate-spin" />
      <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">{text}</p>
    </div>
  );
}

export function ErrorBox({ message }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-700">
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

export function Empty({ title, text }) {
  return (
    <div className="p-10 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 text-center">
      <p className="font-bold text-slate-600">{title}</p>
      {text && <p className="text-sm text-slate-400 mt-2 max-w-md mx-auto">{text}</p>}
    </div>
  );
}
