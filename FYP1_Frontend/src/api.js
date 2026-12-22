// Backend se baat karne ka ek hi jagah
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const TOKEN_KEY = 'floodguard_token';
const USER_KEY = 'floodguard_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
};
export const saveSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};
export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot connect to the backend. Is the server (npm run dev) running?');
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    clearSession();
    window.dispatchEvent(new Event('auth:expired'));
  }
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export async function downloadCsv(path, filename) {
  const token = getToken();
  const res = await fetch(`${BASE}/api${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const api = {
  health: () => request('/health'),
  register: (b) => request('/auth/register', { method: 'POST', body: b }),
  login: (b) => request('/auth/login', { method: 'POST', body: b }),
  summary: () => request('/dashboard/summary'),
  trends: (months = 24) => request(`/dashboard/trends?months=${months}`),
  regions: () => request('/regions'),
  indicators: (id, month) => request(`/regions/${id}/indicators${month ? `?month=${month}` : ''}`),
  regionRisks: (month) => request(`/regions/risk${month ? `?month=${month}` : ''}`),
  models: () => request('/models'),
  train: () => request('/models/train', { method: 'POST' }),
  predict: (b) => request('/predictions', { method: 'POST', body: b }),
  alerts: () => request('/alerts'),
  clearAlerts: (scope = 'all') => request(`/alerts?status=${encodeURIComponent(scope)}`, { method: 'DELETE' }),
  outlook: (month) => request(`/outlook?month=${month}`),
  updateAlert: (id, status) => request(`/alerts/${id}`, { method: 'PATCH', body: { status } }),
  scanAlerts: (month) => request('/alerts/scan', { method: 'POST', body: month ? { month } : {} }),
  settings: () => request('/settings'),
  saveSettings: (b) => request('/settings', { method: 'PUT', body: b }),
  analysis: () => request('/analysis'),
};
