import React, { useState } from 'react';
import Prediction from './Prediction';
import Outlook from './Outlook';
import { cn } from '../lib/utils';

// One page with two modes: "What-if prediction" (enter indicator values) and "Seasonal risk outlook" (future months).
export default function PredictionHub({ user, onAlertChange }) {
  const [mode, setMode] = useState('whatif');
  const tabs = [
    ['whatif', 'What-if prediction'],
    ['outlook', 'Seasonal risk outlook'],
  ];
  return (
    <div className="space-y-6">
      <div className="flex gap-1 p-1 bg-slate-100 rounded-2xl w-fit">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={cn('px-4 py-2 rounded-xl text-sm font-bold transition-colors', mode === key ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700')}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === 'whatif' ? <Prediction user={user} onAlertChange={onAlertChange} /> : <Outlook />}
    </div>
  );
}
