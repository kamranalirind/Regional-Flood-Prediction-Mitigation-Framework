import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Info } from 'lucide-react';
import { Loading, ErrorBox, Empty } from '../components/State';
import { api } from '../api';
import { cn } from '../lib/utils';
import { LEVEL_STYLE } from '../lib/risk';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function Cell({ s }) {
  const st = LEVEL_STYLE[s.riskLevel] || LEVEL_STYLE.Low;
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono font-black text-slate-900 w-12">{s.riskIndex}</span>
      <span className={cn('text-[9px] font-black uppercase px-2 py-0.5 rounded-lg border', st.badge)}>{s.riskLevel}</span>
    </div>
  );
}

export default function Outlook() {
  const [month, setMonth] = useState((new Date().getMonth() + 1) % 12 + 1); // next calendar month
  const [province, setProvince] = useState('All');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .outlook(month)
      .then(setData)
      .catch((e) => {
        setData(null);
        setError(e.message);
      })
      .finally(() => setLoading(false));
  }, [month]);

  const provinces = useMemo(() => (data ? ['All', ...new Set(data.regions.map((r) => r.province))] : ['All']), [data]);
  const rows = useMemo(
    () => (data ? data.regions.filter((r) => province === 'All' || r.province === province).sort((a, b) => b.wet.riskIndex - a.wet.riskIndex) : []),
    [data, province]
  );
  const count = (sc) => rows.filter((r) => r[sc].riskLevel !== 'Low').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Seasonal Risk Outlook</h2>
          <p className="text-sm text-slate-500">Expected flood risk for a coming calendar month, based on typical conditions of that month</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <CalendarClock size={16} className="text-blue-500" />
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="text-xs font-black text-slate-700 outline-none bg-transparent">
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <select value={province} onChange={(e) => setProvince(e.target.value)} className="text-xs font-black text-slate-700 outline-none bg-transparent">
              {provinces.map((p) => (
                <option key={p} value={p}>
                  {p === 'All' ? 'All Pakistan' : p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-2xl text-blue-800">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p className="text-xs leading-relaxed">
          <b>How it is calculated:</b> the trained model is applied to the average precipitation, temperature, NDVI and NDSI of the chosen calendar month (all years in the data set) = <b>Normal</b>. <b>Wet</b> uses the 90th-percentile precipitation of that month and <b>Dry</b> the 10th percentile. This is a seasonal
          outlook, not a weather forecast.
        </p>
      </div>

      <ErrorBox message={error} />
      {loading && <Loading text="Calculating outlook..." />}
      {data && !loading && rows.length === 0 && <Empty title="No data for this month" text="Choose another month or province." />}

      {data && !loading && rows.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[
              ['normal', 'Normal conditions'],
              ['wet', 'Wet scenario'],
              ['dry', 'Dry scenario'],
            ].map(([k, label]) => (
              <div key={k} className="bg-white p-5 rounded-2xl border border-slate-200">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
                <p className="text-3xl font-black text-slate-900 mt-1">{count(k)}</p>
                <p className="text-xs text-slate-500">of {rows.length} districts at Moderate or High risk</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">
                  <th className="p-4">District</th>
                  <th className="p-4">Province</th>
                  <th className="p-4">Normal</th>
                  <th className="p-4">Wet</th>
                  <th className="p-4">Dry</th>
                  <th className="p-4 hidden md:table-cell">Rain (normal / wet)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.regionId} className="border-b border-slate-50 hover:bg-slate-50/60">
                    <td className="p-4 font-bold text-slate-800">{r.name}</td>
                    <td className="p-4 text-slate-500">{r.province}</td>
                    <td className="p-4"><Cell s={r.normal} /></td>
                    <td className="p-4"><Cell s={r.wet} /></td>
                    <td className="p-4"><Cell s={r.dry} /></td>
                    <td className="p-4 text-slate-500 text-xs hidden md:table-cell">
                      {r.normal.inputs.precipitation} / {r.wet.inputs.precipitation} mm
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-400">
            Sorted by the wet scenario. Risk levels use your thresholds from Settings (Moderate ≥ {data.thresholds.moderate}, High ≥ {data.thresholds.high}). Index 0 to 100, relative to the worst month in the data set.
          </p>
        </>
      )}
    </div>
  );
}
