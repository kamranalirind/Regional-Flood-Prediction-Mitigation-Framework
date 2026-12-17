import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CloudRain, Thermometer, Leaf, RefreshCw, Cpu, Info, Activity } from 'lucide-react';
import { ErrorBox } from '../components/State';
import { api } from '../api';
import { cn } from '../lib/utils';
import { LEVEL_STYLE } from '../lib/risk';

const LABELS = { precipitation: 'Precipitation', temperature: 'Temperature', ndvi: 'NDVI (vegetation)', ndsi: 'NDSI (snow)' };

export default function Prediction({ user, onAlertChange }) {
  const [params, setParams] = useState({ precipitation: 85, temp: 32, ndvi: 0.45, ndsi: 0.12 });
  const [regions, setRegions] = useState([]);
  const [regionId, setRegionId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [month, setMonth] = useState('');
  const [loadingInd, setLoadingInd] = useState(false);
  const [note, setNote] = useState('');
  const canPredict = user?.role !== 'viewer';

  useEffect(() => {
    api.regions().then((r) => setRegions(r.regions)).catch(() => {});
  }, []);

  const run = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.predict({
        precipitation: params.precipitation,
        temperature: params.temp,
        ndvi: params.ndvi,
        ndsi: params.ndsi,
        regionId: regionId || undefined,
      });
      setResult(res);
      if (res.alertCreated) onAlertChange?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Database mein stored satellite (GEE) values se sliders bharna
  const loadIndicators = async () => {
    if (!regionId) {
      setError('Select a region first, then load satellite values.');
      return;
    }
    setError('');
    setNote('');
    setLoadingInd(true);
    try {
      const d = await api.indicators(regionId, month || undefined);
      const i = d.indicators;
      setParams({
        precipitation: clamp(Number(i.precipitation.toFixed(1)), 0, 600),
        temp: clamp(Number(i.temperature.toFixed(1)), -20, 50),
        ndvi: clamp(Number(i.ndvi.toFixed(3)), 0, 1),
        ndsi: clamp(Number(i.ndsi.toFixed(3)), 0, 1),
      });
      setNote(
        `Loaded ${d.region} (${d.province}) satellite values for ${new Date(d.date).toISOString().slice(0, 7)}.` +
          (d.observedRiskIndex != null ? ` Observed flood index that month: ${d.observedRiskIndex}.` : '')
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingInd(false);
    }
  };

  const byProvince = regions.reduce((acc, r) => {
    (acc[r.province] = acc[r.province] || []).push(r);
    return acc;
  }, {});

  const top = result
    ? Object.entries(result.model.featureImportance || {}).sort((a, b) => b[1] - a[1])[0]
    : null;
  const level = result ? LEVEL_STYLE[result.prediction.riskLevel] : null;
  const risk = result ? result.prediction.riskIndex : 0;
  const C = 2 * Math.PI * 90;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Cpu className="text-blue-600" size={24} /> Input Parameters
          </h2>

          <div className="space-y-6">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Region (optional, for alerts)</label>
              <select
                value={regionId}
                onChange={(e) => setRegionId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm font-medium outline-none focus:border-blue-500"
              >
                <option value="">No region</option>
                {Object.entries(byProvince).map(([prov, list]) => (
                  <optgroup key={prov} label={prov}>
                    {list.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>

              <div className="mt-3 flex items-center gap-2">
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  title="Leave empty to use the latest month"
                  className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-sm font-medium outline-none focus:border-blue-500"
                />
                <button
                  onClick={loadIndicators}
                  disabled={loadingInd}
                  className="px-4 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
                >
                  {loadingInd ? 'Loading...' : 'Load satellite values'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                {note || 'Set the sliders manually, or select a region and month to load stored satellite (GEE) values from the database.'}
              </p>
            </div>

            <Slider icon={CloudRain} iconCls="text-blue-400" valCls="text-blue-600" label="Precipitation (mm/month)" value={params.precipitation} min={0} max={600} step={0.1} fixed={1} onChange={(v) => setParams({ ...params, precipitation: v })} />
            <Slider icon={Thermometer} iconCls="text-orange-400" valCls="text-orange-600" label="Temperature (°C)" value={params.temp} min={-20} max={50} step={0.1} fixed={1} onChange={(v) => setParams({ ...params, temp: v })} />
            <Slider icon={Leaf} iconCls="text-green-400" valCls="text-green-600" label="Vegetation (NDVI)" value={params.ndvi} min={0} max={1} step={0.001} fixed={3} onChange={(v) => setParams({ ...params, ndvi: v })} />
            <Slider icon={RefreshCw} iconCls="text-indigo-400" valCls="text-indigo-600" label="Snow Index (NDSI)" value={params.ndsi} min={0} max={1} step={0.001} fixed={3} onChange={(v) => setParams({ ...params, ndsi: v })} />

            <button
              onClick={run}
              disabled={loading || !canPredict}
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 active:scale-[0.98] disabled:opacity-60"
            >
              {loading ? 'Running model...' : 'Run Prediction Model'}
            </button>
            {!canPredict && <p className="text-xs text-slate-400">Users with the viewer role cannot run predictions.</p>}
          </div>
        </div>

        <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-white/10 rounded-xl text-blue-400">
              <Info size={18} />
            </div>
            <h3 className="font-bold">ML Explanation</h3>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed italic opacity-80">
            {top
              ? `For the ${result.model.name} model, ${LABELS[top[0]]} contributes most to the estimate (${(top[1] * 100).toFixed(0)}% of permutation importance measured on held-out data).`
              : 'Run a prediction to see which indicator the best model relies on most.'}
          </p>
        </div>
      </div>

      <div className="lg:col-span-8 flex flex-col gap-6">
        <ErrorBox message={error} />
        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex-1 bg-white p-8 sm:p-12 rounded-[2.5rem] border border-slate-100 shadow-xl flex flex-col items-center justify-center text-center"
            >
              <div className={cn('px-6 py-2 rounded-full border text-[10px] font-black uppercase tracking-[0.2em] mb-8', level.badge)}>
                {result.prediction.riskLevel} risk
              </div>

              <div className="relative mb-8 w-56 h-56">
                <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="100" cy="100" r="90" fill="none" stroke="#f1f5f9" strokeWidth="12" />
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    strokeDashoffset={C - (C * risk) / 100}
                    className={cn('transition-all duration-1000', level.ring)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-6xl font-black text-slate-900 leading-none">{Math.round(risk)}</span>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Risk Index / 100</span>
                </div>
              </div>

              <h3 className="text-2xl font-black text-slate-900 mb-3">Estimated flood risk index</h3>
              <p className="text-slate-500 max-w-md mx-auto leading-relaxed text-sm">
                This is a model-estimated risk index (0 to 100), not a calibrated probability.
                {result.alertCreated && ' An alert was created for the selected region.'}
              </p>

              <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
                <Fact label="Model used" value={result.model.name} />
                <Fact label="Model R² (test)" value={result.model.metrics ? result.model.metrics.r2 : '—'} />
                <Fact label="Level thresholds" value={`Mod ≥ ${result.thresholds.moderate} · High ≥ ${result.thresholds.high}`} />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 min-h-[360px] bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-4 p-8"
            >
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg text-slate-300">
                <Activity size={32} strokeWidth={1.5} />
              </div>
              <p className="font-bold text-sm">Adjust parameters and run the model to see results</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Slider({ icon: Icon, iconCls, valCls, label, value, min, max, step, fixed = 0, onChange }) {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
          <Icon size={14} className={iconCls} /> {label}
        </label>
        <span className={cn('text-sm font-black', valCls)}>{Number(value).toFixed(fixed)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 bg-slate-100 rounded-full appearance-none cursor-pointer accent-blue-600"
      />
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div className="p-5 bg-slate-50 rounded-2xl text-left border border-slate-100">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="font-bold text-slate-900 text-sm">{value}</p>
    </div>
  );
}
