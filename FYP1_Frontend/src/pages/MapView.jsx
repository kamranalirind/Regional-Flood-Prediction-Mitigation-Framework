import React, { useEffect, useState } from 'react';
import { MapPin, Clock } from 'lucide-react';
import { Loading, ErrorBox, Empty } from '../components/State';
import { api } from '../api';
import { cn } from '../lib/utils';
import { LEVEL_STYLE } from '../lib/risk';

// Sindh ka approximate box (schematic map, GIS nahi)
const BOX = { lonMin: 66.3, lonMax: 71.2, latMin: 23.6, latMax: 28.4 };
const pos = (lat, lon) => ({
  left: `${((lon - BOX.lonMin) / (BOX.lonMax - BOX.lonMin)) * 100}%`,
  top: `${((BOX.latMax - lat) / (BOX.latMax - BOX.latMin)) * 100}%`,
});

export default function MapView() {
  const [month, setMonth] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .regionRisks(month)
      .then((d) => {
        setData(d);
        setError('');
        if (!month && d.range?.max) setMonth(d.range.max);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Geospatial Risk Mapping</h2>
          <p className="text-sm text-slate-500">District-level flood risk index for the selected month</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <MapPin size={16} className="text-blue-500" />
            <span className="text-xs font-black text-slate-700 uppercase tracking-tighter">Sindh</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <Clock size={16} className="text-slate-400" />
            <input
              type="month"
              value={month}
              min={data?.range?.min || undefined}
              max={data?.range?.max || undefined}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              className="text-xs font-black text-slate-700 outline-none bg-transparent"
            />
          </div>
        </div>
      </div>

      <ErrorBox message={error} />
      {loading && !data && <Loading text="Loading map..." />}
      {data && data.regions.length === 0 && <Empty title="Is mahine ka data nahi" text="Koi aur mahina chunein." />}

      {data && data.regions.length > 0 && (
        <>
          <div className="bg-slate-200 rounded-[2.5rem] min-h-[420px] sm:min-h-[560px] overflow-hidden relative border-4 sm:border-8 border-white shadow-2xl">
            <div className="absolute inset-0 bg-blue-50/60" style={{ backgroundImage: 'radial-gradient(#94a3b8 0.5px, transparent 0.5px)', backgroundSize: '32px 32px', opacity: 0.4 }} />

            {data.regions.map((r) => {
              const st = LEVEL_STYLE[r.riskLevel] || LEVEL_STYLE.Low;
              return (
                <div key={r.regionId} className="absolute group -translate-x-1/2 -translate-y-1/2" style={pos(r.latitude, r.longitude)}>
                  {r.riskLevel === 'High' && <div className="w-12 h-12 -left-1 -top-1 bg-red-500/30 rounded-full animate-ping absolute" />}
                  <div className={cn('w-10 h-10 rounded-full flex items-center justify-center relative shadow-xl text-white text-[11px] font-black cursor-pointer transition-all group-hover:scale-125 border-4 border-white', st.bg)}>
                    {r.riskIndex !== null ? Math.round(r.riskIndex) : '–'}
                  </div>
                  <div className="absolute top-12 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-900 text-white px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all pointer-events-none shadow-2xl z-10">
                    {r.name} · {r.riskLevel}
                  </div>
                </div>
              );
            })}

            <div className="absolute top-4 sm:top-8 right-4 sm:right-8 p-3 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl flex items-center gap-4 border border-white">
              {['High', 'Moderate', 'Low'].map((l) => (
                <div key={l} className="flex items-center gap-2">
                  <div className={cn('w-2.5 h-2.5 rounded-full', LEVEL_STYLE[l].bg)} />
                  <span className="text-[9px] font-black text-slate-800 uppercase tracking-tighter">{l}</span>
                </div>
              ))}
            </div>

            <p className="absolute bottom-4 left-5 text-[10px] font-bold text-slate-500 bg-white/80 px-3 py-1.5 rounded-lg">
              Schematic map: marker positions are approximate district centres. Risk source: {data.regions[0].source}.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[...data.regions]
              .sort((a, b) => (b.riskIndex ?? -1) - (a.riskIndex ?? -1))
              .map((r) => (
                <div key={r.regionId} className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-xs font-bold text-slate-700">{r.name}</p>
                  <p className="text-2xl font-black text-slate-900 font-mono">{r.riskIndex ?? '—'}</p>
                  <span className={cn('text-[9px] font-black uppercase px-2 py-0.5 rounded-lg border', (LEVEL_STYLE[r.riskLevel] || LEVEL_STYLE.Low).badge)}>{r.riskLevel}</span>
                </div>
              ))}
          </div>
        </>
      )}
    </div>
  );
}
