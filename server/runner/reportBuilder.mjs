import { shortId } from "../lib/idgen.mjs";

export function buildReport({ name, config, aggregator, startedAt, endedAt, reason }) {
  const totals = { ...aggregator.totals };
  totals.errorRate = totals.sent > 0 ? totals.failed / totals.sent : 0;

  return {
    runId: shortId("run"),
    name: name || `run-${new Date(startedAt).toISOString()}`,
    startedAt: new Date(startedAt).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    durationMs: endedAt - startedAt,
    stopReason: reason,
    config,
    totals,
    latency: aggregator._percentiles(),
    timeline: aggregator.timeline,
    errorBreakdown: aggregator.errorBreakdownArray(),
    devices: aggregator.workers.map((w) => w.snapshot()),
  };
}
