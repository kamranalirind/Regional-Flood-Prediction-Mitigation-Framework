import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Auth from './components/Auth';
import Dashboard from './pages/Dashboard';
import Prediction from './pages/Prediction';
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

  const refreshAlerts = useCallback(() => {
    if (!getToken()) return;
    api
      .alerts()
      .then((d) => setAlertCount(d.alerts.filter((a) => a.status !== 'resolved').length))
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
    if (authed) refreshAlerts();
  }, [authed, refreshAlerts]);

  const handleLogin = (token, u) => {
    saveSession(token, u);
    setUser(u);
    setAuthed(true);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    clearSession();
    setAlertCount(0);
    setAuthed(false);
    setUser(null);
  };

  const handleBell = () => {
    setAlertCount(0);
    setActiveTab('alerts');
  };

  if (!authed) return <Auth onLogin={handleLogin} />;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      <main className="lg:pl-64 min-h-screen transition-all duration-300">
        <Header user={user} alertCount={alertCount} onLogout={handleLogout} onMenuToggle={() => setIsSidebarOpen(true)} onBell={handleBell} />
        <div className="p-4 sm:p-8 max-w-400 mx-auto">
          {activeTab === 'dashboard' && <Dashboard onAlertChange={refreshAlerts} />}
          {activeTab === 'prediction' && <Prediction user={user} onAlertChange={refreshAlerts} />}
          {activeTab === 'analysis' && <Analysis />}
          {activeTab === 'map' && <MapView />}
          {activeTab === 'alerts' && <Alerts user={user} onChange={refreshAlerts} />}
          {activeTab === 'settings' && <Settings user={user} />}
        </div>
      </main>
    </div>
  );
}
