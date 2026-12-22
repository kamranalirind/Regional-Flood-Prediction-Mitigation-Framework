import React, { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { Loading, ErrorBox, Empty } from '../components/State';
import { api, downloadCsv } from '../api';
import { cn } from '../lib/utils';
import { LEVEL_STYLE, timeAgo } from '../lib/risk';

export default function Alerts({ user, onChange }) {
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [month, setMonth] = useState('');
  const [busy, setBusy] = useState(false);
  const canEdit = user?.role !== 'viewer';

  const load = useCallback(() => {
    api
      .alerts()
      .then((d) => setAlerts(d.alerts))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const scan = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const r = await api.scanAlerts(month || undefined);
      setInfo(`${r.scanned} districts scanned, ${r.created} new alert(s) created (source: ${r.source}).`);
      load();
      onChange?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const clear = async (scope) => {
    const text = scope === 'all' ? 'Delete ALL alerts (also the open ones)?' : 'Delete all resolved alerts?';
    if (!window.confirm(text)) return;
    setError('');
    setInfo('');
    try {
      const r = await api.clearAlerts(scope);
      setInfo(`${r.deleted} alert(s) deleted.`);
      load();
      onChange?.();
    } catch (e) {
      setError(e.message);
    }
  };

  const setStatus = async (id, status) => {
    try {
      await api.updateAlert(id, status);
      load();
      onChange?.();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Alert Center</h2>
          <p className="text-sm text-slate-500">Alerts are raised when a district's risk index crosses your Moderate/High threshold</p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              title="Leave empty to scan the latest data"
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-medium bg-white"
            />
            <button
              onClick={scan}
              disabled={busy}
              className="bg-red-600 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-xl shadow-red-100 flex items-center gap-2 hover:bg-red-700 transition active:scale-[0.98] disabled:opacity-60"
            >
              <AlertTriangle size={18} /> {busy ? 'Scanning...' : 'Scan Regions'}
            </button>
            <button onClick={() => clear('resolved')} className="px-4 py-3 border border-slate-200 bg-white text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-50">
              Clear resolved
            </button>
            <button onClick={() => clear('all')} className="px-4 py-3 border border-red-200 bg-white text-red-600 rounded-2xl font-bold text-sm hover:bg-red-50">
              Clear all
            </button>
          </div>
        )}
      </div>

      <ErrorBox message={error} />
      {info && <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl text-sm text-blue-700 font-medium">{info}</div>}

      {!alerts && !error && <Loading text="Loading alerts..." />}
      {alerts && alerts.length === 0 && (
        <Empty title="No alerts" text="Click 'Scan Regions' (you can also pick a month, e.g. 2010-08) or run a prediction with a region selected on the Prediction page." />
      )}

      <div className="space-y-4">
        {(alerts || []).map((a) => {
          const st = LEVEL_STYLE[a.level] || LEVEL_STYLE.Low;
          return (
            <div key={a._id} className={cn('bg-white p-5 sm:p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 transition-all', a.status === 'resolved' ? 'border-slate-100 opacity-60' : 'border-slate-200')}>
              <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm text-white', st.bg)}>
                <AlertTriangle size={24} />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 mb-1.5">
                  <h4 className="font-bold text-slate-900">{a.region?.name || 'Unknown region'}</h4>
                  <span className="text-[9px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg font-black uppercase tracking-wider">{timeAgo(a.createdAt)}</span>
                  <span className={cn('text-[9px] px-2 py-0.5 rounded-lg font-black uppercase border', st.badge)}>{a.level}</span>
                  <span className="text-[9px] text-slate-400 font-black uppercase">{a.status}</span>
                </div>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">{a.message}</p>
              </div>
              {canEdit && a.status !== 'resolved' && (
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {a.status === 'active' && (
                    <button onClick={() => setStatus(a._id, 'investigating')} className="px-4 py-2 text-xs font-black text-blue-600 hover:bg-blue-50 rounded-xl uppercase tracking-tighter">
                      Investigate
                    </button>
                  )}
                  <button onClick={() => setStatus(a._id, 'resolved')} className="px-4 py-2 text-xs font-black text-green-600 hover:bg-green-50 rounded-xl uppercase tracking-tighter">
                    Resolve
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-white p-10 rounded-[2.5rem] border border-dashed border-slate-200 text-center shadow-sm">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-6">
          <Clock size={32} />
        </div>
        <h3 className="text-xl font-bold text-slate-900">Alert History</h3>
        <p className="text-sm text-slate-500 mt-2 max-w-xs mx-auto">Download all past alerts for research and reporting.</p>
        <button
          onClick={() => downloadCsv('/alerts/export', 'alert_history.csv').catch((e) => setError(e.message))}
          className="mt-6 px-6 py-2.5 border border-slate-200 text-sm font-bold text-slate-600 rounded-xl hover:bg-slate-50 transition-colors"
        >
          Download History (CSV)
        </button>
      </div>
    </div>
  );
}
