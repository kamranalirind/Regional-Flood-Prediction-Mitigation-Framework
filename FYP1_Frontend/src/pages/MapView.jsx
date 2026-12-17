import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Clock } from 'lucide-react';
import { Loading, ErrorBox, Empty } from '../components/State';
import { api } from '../api';
import { cn } from '../lib/utils';
import { LEVEL_STYLE } from '../lib/risk';

const COLORS = { High: '#dc2626', Moderate: '#f97316', Low: '#22c55e' };

// Markers ke hisaab se map ko zoom/fit karna
function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom: 8 });
    else if (points.length === 1) map.setView(points[0], 8);
  }, [points, map]);
  return null;
}

export default function MapView() {
  const [month, setMonth] = useState('');
  const [province, setProvince] = useState('All');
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

  const provinces = useMemo(() => (data ? ['All', ...new Set(data.regions.map((r) => r.province))] : ['All']), [data]);
  const shown = useMemo(() => (data ? data.regions.filter((r) => province === 'All' || r.province === province) : []), [data, province]);
  const points = useMemo(() => shown.map((r) => [r.latitude, r.longitude]), [shown]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Geospatial Risk Mapping</h2>
          <p className="text-sm text-slate-500">District-level flood risk index across Pakistan for the selected month</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <MapPin size={16} className="text-blue-500" />
            <select value={province} onChange={(e) => setProvince(e.target.value)} className="text-xs font-black text-slate-700 outline-none bg-transparent">
              {provinces.map((p) => (
                <option key={p} value={p}>
                  {p === 'All' ? 'All Pakistan' : p}
                </option>
              ))}
            </select>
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
      {data && data.regions.length === 0 && <Empty title="No data is available for this month" text="Choose another month." />}

      {data && data.regions.length > 0 && (
        <>
          {/* isolate: Leaflet ke andar ke z-index header ke upar na aayen */}
          <div className="isolate relative rounded-[2.5rem] overflow-hidden border-4 sm:border-8 border-white shadow-2xl h-[460px] sm:h-[620px]">
            <MapContainer center={[30.4, 69.3]} zoom={5} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <FitBounds points={points} />
              {shown.map((r) => (
                <CircleMarker
                  key={r.regionId}
                  center={[r.latitude, r.longitude]}
                  radius={9 + ((r.riskIndex || 0) / 100) * 14}
                  pathOptions={{ color: '#ffffff', weight: 2, fillColor: COLORS[r.riskLevel] || COLORS.Low, fillOpacity: 0.9 }}
                >
                  <Tooltip>
                    {r.name}: {r.riskIndex ?? '—'} ({r.riskLevel})
                  </Tooltip>
                  <Popup>
                    <div className="text-xs leading-relaxed">
                      <p className="font-bold text-sm">{r.name}</p>
                      <p className="text-slate-500">{r.province}</p>
                      <p>
                        Risk index: <b>{r.riskIndex ?? '—'}</b> ({r.riskLevel})
                      </p>
                      <p>Precipitation: {r.inputs.precipitation} mm</p>
                      <p>Temperature: {r.inputs.temperature} °C</p>
                      <p>NDVI: {r.inputs.ndvi} · NDSI: {r.inputs.ndsi}</p>
                      <p className="text-slate-400">Source: {r.source}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>

            <div className="absolute top-4 right-4 z-[1000] p-3 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl flex items-center gap-4 border border-white">
              {['High', 'Moderate', 'Low'].map((l) => (
                <div key={l} className="flex items-center gap-2">
                  <div className={cn('w-2.5 h-2.5 rounded-full', LEVEL_STYLE[l].bg)} />
                  <span className="text-[9px] font-black text-slate-800 uppercase tracking-tighter">{l}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-400">Marker size grows with risk index. Click a marker for details. Risk source: {data.regions[0].source}.</p>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[...shown]
              .sort((a, b) => (b.riskIndex ?? -1) - (a.riskIndex ?? -1))
              .map((r) => (
                <div key={r.regionId} className="bg-white p-4 rounded-2xl border border-slate-200">
                  <p className="text-xs font-bold text-slate-700">{r.name}</p>
                  <p className="text-[10px] text-slate-400">{r.province}</p>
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
