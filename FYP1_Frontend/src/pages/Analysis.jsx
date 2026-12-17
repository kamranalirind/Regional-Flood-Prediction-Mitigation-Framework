import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, AlertTriangle, Waves } from 'lucide-react';
import { Loading, ErrorBox, Empty } from '../components/State';
import { api } from '../api';
import { cn } from '../lib/utils';

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const WCOLORS = ['bg-blue-100 text-blue-600', 'bg-orange-100 text-orange-600', 'bg-green-100 text-green-600', 'bg-indigo-100 text-indigo-600'];

export default function Analysis() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.analysis().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading text="Analysing indicators..." />;
  if (data.sampleSize === 0) return <Empty title="No data available for analysis" text="Import data first." />;

  const maxMonth = Math.max(...data.monthly.map((m) => m.avgRisk || 0), 1);
  const topRegion = data.topRegions[0];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Environmental Impact Analysis</h2>
        <p className="text-sm text-slate-500">
          Relationship between satellite indicators and the flood risk target ({data.sampleSize.toLocaleString()} district-month records)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold mb-1 flex items-center gap-2 text-slate-800">
              <BarChart3 size={20} className="text-blue-600" /> Indicator Correlation
            </h3>
            <p className="text-xs text-slate-400 mb-6">Pearson correlation with the flood risk target (−1 to +1)</p>
            <div className="space-y-6">
              {data.correlations.map((c, i) => (
                <div key={c.key} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-700 text-sm">{c.label}</span>
                    <span className="text-xs font-black text-slate-900 font-mono">r = {c.value}</span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-50 rounded-full overflow-hidden border border-slate-100/50">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.abs(c.value) * 100)}%` }}
                      transition={{ duration: 1, delay: i * 0.1 }}
                      className={cn('h-full rounded-full', c.value >= 0 ? 'bg-blue-500' : 'bg-orange-500')}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">{c.value >= 0 ? 'Positive: higher value goes with higher flood risk' : 'Negative: higher value goes with lower flood risk'}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold mb-1 text-slate-800">Seasonality</h3>
            <p className="text-xs text-slate-400 mb-6">Average risk index by calendar month</p>
            <div className="flex items-end gap-2 h-40">
              {data.monthly.map((m, i) => (
                <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
                  <div className="w-full bg-blue-500 rounded-t-lg transition-all" style={{ height: `${((m.avgRisk || 0) / maxMonth) * 100}%`, minHeight: 2 }} title={`${m.avgRisk}`} />
                  <span className="text-[10px] font-bold text-slate-400">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold mb-1">Indicator Weights</h3>
            <p className="text-xs text-slate-500 mb-6">
              {data.bestModel ? `Permutation importance, ${data.bestModel}` : 'Train the models to see weights'}
            </p>
            <div className="space-y-4">
              {data.importance.map((w, i) => (
                <div key={w.key} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className={cn('w-14 h-12 rounded-xl flex items-center justify-center font-black text-sm', WCOLORS[i % 4])}>{w.weight}%</div>
                  <p className="text-sm font-bold text-slate-800">{w.label}</p>
                </div>
              ))}
              {!data.importance.length && <p className="text-xs text-slate-400">No trained model yet.</p>}
            </div>
          </div>

          <div className="bg-slate-900 p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h4 className="font-bold mb-3 flex items-center gap-2">
                <AlertTriangle size={18} className="text-orange-400" /> Regional Summary
              </h4>
              {topRegion && (
                <p className="text-xs text-slate-400 leading-relaxed font-medium">
                  Historically, <span className="text-white font-bold">{topRegion.name}</span>{topRegion.province ? ` (${topRegion.province})` : ''} has the highest average flood risk index ({topRegion.avgRisk}) in this dataset, with a peak of {topRegion.maxRisk}.
                  {data.topRegions[1] && ` Next: ${data.topRegions[1].name} (${data.topRegions[1].avgRisk}).`}
                </p>
              )}
            </div>
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Waves size={80} />
            </div>
          </div>
        </div>
      </div>
      {data.usedSynthetic && <ErrorBox message="This analysis is based on synthetic data. Import real data." />}
    </div>
  );
}
