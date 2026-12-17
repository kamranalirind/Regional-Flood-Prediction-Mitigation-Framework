import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { Loading, ErrorBox } from '../components/State';
import { api } from '../api';
import { cn } from '../lib/utils';

export default function Settings({ user }) {
  const [s, setS] = useState(null);
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [training, setTraining] = useState(false);
  const [trainResult, setTrainResult] = useState(null);
  const [regions, setRegions] = useState([]);

  const loadHealth = () => api.health().then(setHealth).catch(() => setHealth(null));

  useEffect(() => {
    api.settings().then((d) => setS(d.settings)).catch((e) => setError(e.message));
    api.regions().then((d) => setRegions(d.regions)).catch(() => {});
    loadHealth();
  }, []);

  if (!s) return error ? <ErrorBox message={error} /> : <Loading text="Loading settings..." />;

  const set = (patch) => setS({ ...s, ...patch });

  const save = async () => {
    setError('');
    setMsg('');
    try {
      const d = await api.saveSettings({
        highThreshold: Number(s.highThreshold),
        moderateThreshold: Number(s.moderateThreshold),
        alertsEnabled: s.alertsEnabled,
        bufferHours: s.bufferHours,
      });
      setS(d.settings);
      setMsg('Settings saved.');
    } catch (e) {
      setError(e.message);
    }
  };

  const reset = () => set({ highThreshold: 75, moderateThreshold: 45, alertsEnabled: true, bufferHours: 48 });

  const train = async () => {
    setTraining(true);
    setError('');
    setTrainResult(null);
    try {
      const r = await api.train();
      setTrainResult(r);
      loadHealth();
    } catch (e) {
      setError(e.message);
    } finally {
      setTraining(false);
    }
  };

  const numCls = 'w-24 bg-white border border-slate-200 rounded-xl py-2 px-3 text-sm font-bold text-center outline-none focus:border-blue-500';

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in duration-500">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings & Configuration</h2>
        <p className="text-sm text-slate-500">Manage risk thresholds and model training</p>
      </div>

      <ErrorBox message={error} />
      {msg && <div className="p-4 bg-green-50 border border-green-100 rounded-2xl text-sm text-green-700 font-medium">{msg}</div>}

      <div className="space-y-6">
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold mb-2 text-slate-800">Regional Coverage</h3>
          <p className="text-xs text-slate-400 mb-6">Pakistan: {regions.length} districts / cities with satellite data</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(
              regions.reduce((acc, r) => ((acc[r.province] = (acc[r.province] || 0) + 1), acc), {})
            ).map(([prov, count]) => (
              <div key={prov} className="py-5 px-4 rounded-2xl border text-center bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-100">
                <MapPin size={22} className="mx-auto mb-2 text-blue-200" />
                <span className="font-black text-[11px] uppercase tracking-widest block">{prov}</span>
                <span className="text-[10px] font-bold opacity-80">{count} districts</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold mb-6 text-slate-800">Alert Configuration</h3>
          <div className="space-y-4">
            <Row title="Alerts enabled" sub="When off, no alerts are created from predictions or scans">
              <button onClick={() => set({ alertsEnabled: !s.alertsEnabled })} className={cn('w-12 h-6 rounded-full relative transition-colors', s.alertsEnabled ? 'bg-blue-600' : 'bg-slate-300')}>
                <span className={cn('absolute top-1 w-4 h-4 bg-white rounded-full transition-all', s.alertsEnabled ? 'right-1' : 'left-1')} />
              </button>
            </Row>
            <Row title="Moderate risk threshold" sub="Risk index at or above this value is Moderate">
              <input type="number" min={0} max={100} value={s.moderateThreshold} onChange={(e) => set({ moderateThreshold: e.target.value })} className={numCls} />
            </Row>
            <Row title="High risk threshold" sub="Risk index at or above this value is High">
              <input type="number" min={0} max={100} value={s.highThreshold} onChange={(e) => set({ highThreshold: e.target.value })} className={numCls} />
            </Row>
            <Row title="Pre-flood buffer period (hours)" sub="Saved preference (used for future real-time forecasting)">
              <div className="flex items-center gap-2">
                <button onClick={() => set({ bufferHours: Math.max(1, s.bufferHours - 6) })} className="w-8 h-8 bg-white border border-slate-200 text-xs font-bold rounded-lg hover:border-blue-500">−</button>
                <span className="w-10 text-center text-sm font-bold">{s.bufferHours}</span>
                <button onClick={() => set({ bufferHours: Math.min(168, s.bufferHours + 6) })} className="w-8 h-8 bg-white border border-slate-200 text-xs font-bold rounded-lg hover:border-blue-500">+</button>
              </div>
            </Row>
          </div>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold mb-6 text-slate-800">System Status</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Status label="Backend API" ok={!!health} okText="ONLINE" badText="OFFLINE" />
            <Status label="Database" ok={health?.db === 'connected'} okText="CONNECTED" badText="DOWN" />
            <Status label="ML model" ok={!!health?.modelReady} okText="TRAINED" badText="NOT TRAINED" />
          </div>

          {user?.role === 'admin' && (
            <div className="mt-6 pt-6 border-t border-slate-100">
              <p className="text-sm text-slate-500 mb-4">
                Train the four models (Linear Regression, Decision Tree, SVR, Random Forest) on the database records and pick the best by R².
              </p>
              <button onClick={train} disabled={training} className="px-6 py-3 bg-slate-900 text-white font-bold rounded-2xl text-sm hover:bg-slate-800 disabled:opacity-60">
                {training ? 'Training... (can take up to a minute)' : 'Retrain models'}
              </button>
              {trainResult && (
                <div className="mt-4 text-sm text-slate-600 space-y-1">
                  <p>
                    Best model: <b>{trainResult.best}</b> · train rows {trainResult.trainSize} · test rows {trainResult.testSize} (from {trainResult.splitDate})
                  </p>
                  {trainResult.usedSynthetic && <p className="text-red-600 font-bold">Warning: trained on synthetic data. Do not report these results.</p>}
                  <ul className="text-xs text-slate-500">
                    {trainResult.models.map((m) => (
                      <li key={m.id}>
                        {m.modelName}: MAE {m.metrics.mae} · RMSE {m.metrics.rmse} · R² {m.metrics.r2}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2 pb-12">
        <button onClick={reset} className="px-8 py-3.5 bg-slate-100 text-slate-600 font-bold rounded-2xl text-sm hover:bg-slate-200">Reset defaults</button>
        <button onClick={save} className="px-8 py-3.5 bg-blue-600 text-white font-bold rounded-2xl text-sm shadow-xl shadow-blue-100 hover:bg-blue-700 active:scale-[0.98]">Save Configuration</button>
      </div>
    </div>
  );
}

function Row({ title, sub, children }) {
  return (
    <div className="flex items-center justify-between gap-4 p-5 bg-slate-50/50 rounded-2xl border border-slate-100">
      <div>
        <h4 className="text-sm font-bold text-slate-900">{title}</h4>
        <p className="text-xs text-slate-500 mt-1">{sub}</p>
      </div>
      {children}
    </div>
  );
}

function Status({ label, ok, okText, badText }) {
  return (
    <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
      <span className="text-xs font-bold text-slate-600">{label}</span>
      <span className={cn('text-[10px] font-black px-2.5 py-1 rounded-full border', ok ? 'text-green-600 bg-green-50 border-green-100' : 'text-red-600 bg-red-50 border-red-100')}>
        {ok ? okText : badText}
      </span>
    </div>
  );
}
