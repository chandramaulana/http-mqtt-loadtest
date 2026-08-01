/** Shared number/date formatting so tiles, tables and charts agree. */

const nf = new Intl.NumberFormat("id-ID");

/** 12345 → "12.345". Non-numbers pass through as "-". */
export function num(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return nf.format(Math.round(Number(value)));
}

/** Compact form for tiles that can hit six figures: 12345 → "12,3rb". */
export function compact(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "-";
  if (Math.abs(n) < 1000) return nf.format(Math.round(n));
  if (Math.abs(n) < 1_000_000) return `${nf.format(Number((n / 1000).toFixed(1)))}rb`;
  return `${nf.format(Number((n / 1_000_000).toFixed(2)))}jt`;
}

export function pct(value, digits = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "-";
  return `${n.toFixed(digits)}%`;
}

export function ms(value, digits = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "-";
  return `${n.toFixed(digits)}`;
}

/** Seconds → "1m 30s" / "45s" — used for run durations. */
export function duration(seconds) {
  const s = Math.round(Number(seconds));
  if (!Number.isFinite(s) || s < 0) return "-";
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return rem ? `${m}m ${rem}s` : `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}j ${m % 60}m`;
}

export function dateTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
