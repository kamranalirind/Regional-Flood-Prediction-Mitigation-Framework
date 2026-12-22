import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Auth from './components/Auth';
import Dashboard from './pages/Dashboard';
import PredictionHub from './pages/PredictionHub';
import Analysis from './pages/Analysis';
import MapView from './pages/MapView';
import Alerts from './pages/Alerts';
import Settings from './pages/Settings';
import { api, getToken, getStoredUser, saveSession, clearSession } from './api';

export default function App() {
  const [user, setUser] = useState(getStoredUser());
  const [authed, setAuthed] = useState(!!getToken());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [alertCount, setAlertCount] = useState(0);

  // The badge on the bell counts alerts that are open and newer than the last time THIS user opened the Alert Center.
  const seenKey = () => `floodguard_alerts_seen_${getStoredUser()?.id || 'user'}`;

  const refreshAlerts = useCallback((markSeen = false) => {
    if (!getToken()) return;
    api
      .alerts()
      .then((d) => {
        const open = d.alerts.filter((a) => a.status !== 'resolved');
        if (markSeen) {
          const newest = Math.max(Date.now(), ...d.alerts.map((a) => new Date(a.createdAt).getTime()));
          localStorage.setItem(seenKey(), String(newest));
          setAlertCount(0);
          return;
        }
        const lastSeen = Number(localStorage.getItem(seenKey()) || 0);
        setAlertCount(open.filter((a) => new Date(a.createdAt).getTime() > lastSeen).length);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const expired = () => {
      setAuthed(false);
      setUser(null);
    };
    window.addEventListener('auth:expired', expired);
    return () => window.removeEventListener('auth:expired', expired);
  }, []);

  useEffect(() => {
    if (authed) refreshAlerts(activeTab === 'alerts');
  }, [authed, activeTab, refreshAlerts]);

  const handleLogin = (token, u) => {
    saveSession(token, u);
    setUser(u);
    setAuthed(true);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    clearSession();
    setAuthed(false);
    setUser(null);
  };

  if (!authed) return <Auth onLogin={handleLogin} />;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      <main className="lg:pl-64 min-h-screen transition-all duration-300">
        <Header user={user} alertCount={alertCount} onLogout={handleLogout} onMenuToggle={() => setIsSidebarOpen(true)} onBell={() => setActiveTab('alerts')} />
        <div className="p-4 sm:p-8 max-w-400 mx-auto">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'prediction' && <PredictionHub user={user} onAlertChange={() => refreshAlerts(false)} />}
          {activeTab === 'analysis' && <Analysis />}
          {activeTab === 'map' && <MapView />}
          {activeTab === 'alerts' && <Alerts user={user} onChange={() => refreshAlerts(true)} />}
          {activeTab === 'settings' && <Settings user={user} />}
        </div>
      </main>
    </div>
  );
}
