const esc = (v) => {
  if (v === null || v === undefined) return '';
  const s = v instanceof Date ? v.toISOString() : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toCsv = (rows, columns) =>
  [columns.join(','), ...rows.map((r) => columns.map((c) => esc(r[c])).join(','))].join('\n');

module.exports = { toCsv };
