export const LEVEL_STYLE = {
  High: { badge: 'bg-red-100 text-red-700 border-red-200', bg: 'bg-red-600', ring: 'text-red-500', label: 'High' },
  Moderate: { badge: 'bg-orange-100 text-orange-700 border-orange-200', bg: 'bg-orange-500', ring: 'text-orange-500', label: 'Moderate' },
  Low: { badge: 'bg-green-100 text-green-700 border-green-200', bg: 'bg-green-500', ring: 'text-blue-500', label: 'Low' },
};

export const timeAgo = (iso) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};
