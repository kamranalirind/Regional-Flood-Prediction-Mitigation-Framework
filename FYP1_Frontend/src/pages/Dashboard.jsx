import React, { useEffect, useState } from 'react';
import { Waves, CloudRain, RefreshCw, Database, ArrowRight } from 'lucide-react';
import StatsCard from '../components/StatsCard';
import { TrendChart, ModelComparisonChart } from '../components/Charts';
import { Loading, ErrorBox, Empty } from '../components/State';
import { api, downloadCsv } from '../api';
import { cn } from '../lib/utils';

export default function Dashboard({ onAlertChange }) {
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [models, setModels] = useState([]);
  const [trained, setTrained] = useState(false);
  const [metric, setMetric] = useState('risk');
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.summary(), api.trends(36), api.models()])
      .then(([s, t, m]) => {
        setSummary(s.summary);
        setTrend(t.trend);
        setModels(m.models);
        setTrained(m.trained);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Loading dashboard..." />;
  if (error) return <ErrorBox message={error} />;
  if (!summary || summary.totalRecords === 0) {
    return <Empty title="No data is currently available in the database" text="Import a CSV into the backend first (npm run import:csv)." />;
  }

  const best = models.find((m) => m.isBest);
  const sorted = [...models].sort((a, b) => b.metrics.r2 - a.metrics.r2);

  const refreshOpenAlerts = async () => {
    setActionError('');
    try {
      const result = await api.alerts();
      const openAlerts = (result.alerts || []).filter((alert) =>
        ['active', 'investigating'].includes(alert.status)
      ).length;
      setSummary((current) => ({ ...current, activeAlerts: openAlerts }));
    } catch (e) {
      setActionError(e.message);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500">
      {actionError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {actionError}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatsCard
          title="Flood Risk Index"
          value={summary.avgRisk ?? '—'}
          subValue={`${summary.asOfLabel || ''} · ${summary.riskSource === 'model' ? 'model' : 'observed'}`}
          icon={Waves}
        />
        <StatsCard title="Avg Precipitation" value={summary.avgPrecipitation ?? '—'} subValue="mm/month" icon={CloudRain} />
        <StatsCard
          title="Open Alerts"
          value={String(summary.activeAlerts).padStart(2, '0')}
          change={summary.activeAlerts > 0 ? 'Review' : undefined}
          trend="up"
          icon={RefreshCw}
          onIconClick={refreshOpenAlerts}
          iconActionTitle="Refresh open alerts"
        />
        <StatsCard
          title="Dataset Records"
          value={summary.totalRecords.toLocaleString()}
          subValue={summary.sources.join(', ')}
          icon={Database}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Risk Trends</h2>
              <p className="text-sm text-slate-500">Monthly average across {summary.regionsCount} districts of Pakistan (observed data)</p>
            </div>
            <div className="flex gap-2">
              {[
                ['precipitation', 'Precipitation'],
                ['risk', 'Risk Index'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setMetric(key)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors',
                    metric === key ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <TrendChart data={trend} dataKey={metric} />
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Model Comparison</h2>
          <p className="text-sm text-slate-500 mb-6">R² score on held-out (later) dates</p>
          {trained ? (
            <>
              <ModelComparisonChart models={models} />
              <div className="mt-4 space-y-3">
                {sorted.slice(0, 2).map((m, i) => (
                  <div
                    key={m.id}
                    className={cn(
                      'flex justify-between items-center p-3.5 rounded-2xl border',
                      i === 0 ? 'bg-slate-50 border-slate-100' : 'border-dotted border-slate-200'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <div className={cn('w-2 h-2 rounded-full', i === 0 ? 'bg-blue-500' : 'bg-slate-300')} />
                      <span className="text-sm font-semibold text-slate-700">
                        {m.modelName}
                        {m.isBest && <span className="ml-2 text-[9px] font-black text-blue-600 uppercase">best</span>}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-slate-600">R² {m.metrics.r2}</span>
                  </div>
                ))}
              </div>
              {best && (
                <p className="text-[11px] text-slate-400 mt-4">
                  Best model: {best.modelName} · MAE {best.metrics.mae} · RMSE {best.metrics.rmse}
                </p>
              )}
            </>
          ) : (
            <Empty title="Models have not been trained yet" text="Run 'npm run train' from the Settings page (admin) or terminal." />
          )}
        </div>
      </div>

      <div className="bg-blue-600 rounded-4xl p-6 sm:p-10 text-white overflow-hidden relative">
        <div className="relative z-10 max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 leading-tight">Satellite-driven flood risk estimation</h2>
          <p className="text-blue-100 mb-8 leading-relaxed text-sm sm:text-base">
            The framework combines four satellite-derived indicators (precipitation, temperature, NDVI and NDSI) from Google Earth
            Engine with machine learning to estimate a regional flood risk index. It is a research and decision-support
            prototype, not an official warning service.
          </p>
          <button
            onClick={() => downloadCsv('/predictions/export', 'predictions.csv').catch((e) => alert(e.message))}
            className="bg-white text-blue-600 px-6 py-3.5 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-50 transition-colors shadow-xl w-full sm:w-auto justify-center"
          >
            Export my predictions (CSV) <ArrowRight size={18} />
          </button>
        </div>
        <div className="absolute right-[-10%] bottom-[-20%] w-75 sm:w-125 h-75 sm:h-125 bg-blue-500 rounded-full blur-[100px] opacity-20" />
      </div>
    </div>
  );
}
