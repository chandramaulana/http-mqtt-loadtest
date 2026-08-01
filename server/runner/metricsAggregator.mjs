import { EventEmitter } from "node:events";
import { LatencyRing } from "./latencyRing.mjs";

const GLOBAL_LATENCY_RING_SIZE = 5000;
const TICK_MS = 1000;

export class MetricsAggregator extends EventEmitter {
  constructor(workers) {
    super();
    this.workers = workers;
    this.startedAt = Date.now();
    this.totals = { sent: 0, ok: 0, failed: 0, skipped: 0 };
    this.errorBreakdown = new Map();
    this.timeline = [];
    this.globalLatencies = new LatencyRing(GLOBAL_LATENCY_RING_SIZE);
    this._lastTotals = { sent: 0, ok: 0, failed: 0 };
    this._lastTickAt = this.startedAt;
    this._timer = null;

    for (const w of workers) {
      w.on("sample", (sample) => this._onSample(sample));
    }
  }

  _onSample(sample) {
    if (sample.skipped) {
      this.totals.skipped++;
      return;
    }
    this.totals.sent++;
    if (sample.ok) {
      this.totals.ok++;
    } else {
      this.totals.failed++;
      const reason = sample.error || "unknown error";
      this.errorBreakdown.set(reason, (this.errorBreakdown.get(reason) || 0) + 1);
    }
    this.globalLatencies.push(sample.latencyMs);
  }

  _percentiles() {
    return this.globalLatencies.percentiles();
  }

  start() {
    this._lastTickAt = Date.now();
    this._timer = setInterval(() => this._tick(), TICK_MS);
  }

  stop() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  }

  _tick() {
    const now = Date.now();
    const elapsedMs = now - this.startedAt;

    // Divide by the interval actually observed rather than the nominal TICK_MS:
    // under load Node fires interval timers late, and assuming exactly 1000ms
    // would understate msg/s by however much the tick slipped.
    const windowMs = Math.max(1, now - this._lastTickAt);
    this._lastTickAt = now;

    const sentDelta = this.totals.sent - this._lastTotals.sent;
    const okDelta = this.totals.ok - this._lastTotals.ok;
    const failedDelta = this.totals.failed - this._lastTotals.failed;
    this._lastTotals = { ...this.totals };

    const latency = this._percentiles();

    const timelinePoint = {
      t: elapsedMs,
      sent: sentDelta,
      ok: okDelta,
      failed: failedDelta,
      msgPerSec: Math.round((sentDelta * 1000) / windowMs),
      p50: latency.p50,
      p95: latency.p95,
      p99: latency.p99,
    };
    this.timeline.push(timelinePoint);

    this.emit("tick", {
      elapsedMs,
      totals: { ...this.totals },
      msgPerSec: timelinePoint.msgPerSec,
      latency,
      timelinePoint,
      devices: this.workers.map((w) => w.snapshot()),
    });
  }

  errorBreakdownArray() {
    return Array.from(this.errorBreakdown.entries()).map(([reason, count]) => ({ reason, count }));
  }
}
