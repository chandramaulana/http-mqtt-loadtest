function round(n, d) {
  const p = Math.pow(10, d ?? 0);
  return Math.round(n * p) / p;
}

export function buildPayload(deviceConfig, seqCounter) {
  const base = { ...(deviceConfig.payload || {}) };
  for (const [key, r] of Object.entries(deviceConfig.randomize || {})) {
    const val = r.min + Math.random() * (r.max - r.min);
    base[key] = round(val, r.decimals);
  }
  if (deviceConfig.seqField) {
    base[deviceConfig.seqField] = seqCounter;
  }
  return base;
}
