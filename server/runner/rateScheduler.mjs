export function computeDelayMs(rateCfg) {
  const base = rateCfg.messagesPerSecond
    ? 1000 / rateCfg.messagesPerSecond
    : rateCfg.intervalSeconds * 1000;
  const jitterPct = rateCfg.jitterPct ?? 0;
  if (!jitterPct) return base;
  const jitter = base * (jitterPct / 100);
  const delay = base + (Math.random() * 2 - 1) * jitter;
  return Math.max(1, delay);
}
