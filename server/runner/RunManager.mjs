import { EventEmitter } from "node:events";
import { DeviceWorker } from "./DeviceWorker.mjs";
import { MetricsAggregator } from "./metricsAggregator.mjs";
import { buildReport } from "./reportBuilder.mjs";
import { saveReport } from "../stores/reportStore.mjs";
import { getDevice } from "../stores/deviceStore.mjs";
import { disconnectAll } from "./mqttPool.mjs";

/** How long to keep waiting for in-flight sends to land after stop. */
const DRAIN_MAX_MS = 5000;
const DRAIN_POLL_MS = 100;

export class RunManager extends EventEmitter {
  constructor() {
    super();
    this.state = "idle"; // idle | running | paused | stopping
    this.runId = null;
    this.config = null;
    this.workers = [];
    this.aggregator = null;
    this.startedAt = null;
    this._autoStopTimer = null;
    this._lastReportSummary = null;
    this._lastConfig = null;
  }

  status() {
    return {
      state: this.state,
      runId: this.runId,
      config: this.config,
      startedAt: this.startedAt,
      elapsedMs: this.startedAt ? Date.now() - this.startedAt : 0,
      totals: this.aggregator?.totals ?? null,
    };
  }

  lastConfig() {
    return this._lastConfig;
  }

  start(runConfig) {
    if (this.state === "running" || this.state === "paused") {
      const err = new Error("a run is already active");
      err.code = "RUN_ACTIVE";
      throw err;
    }

    const resolvedDevices = runConfig.devices.map((dc) => {
      const device = getDevice(dc.deviceId);
      if (!device) {
        const err = new Error(`device not found: ${dc.deviceId}`);
        err.code = "DEVICE_NOT_FOUND";
        throw err;
      }
      return { device, runDeviceConfig: dc };
    });

    this.runId = `run-${Date.now().toString(36)}`;
    this.config = runConfig;
    this._lastConfig = runConfig;
    this.startedAt = Date.now();
    this.state = "running";

    const maxInFlight = runConfig.global.maxInFlightPerDevice ?? 20;
    this.workers = resolvedDevices.map(
      ({ device, runDeviceConfig }) => new DeviceWorker(device, runDeviceConfig, { maxInFlight }),
    );

    this.aggregator = new MetricsAggregator(this.workers);
    this.aggregator.on("tick", (tick) => this._onTick(tick, runConfig));
    this.aggregator.start();

    // Spread starts across the ramp window. Divide by (total - 1) so the last
    // worker starts exactly at the end of the window rather than short of it.
    const rampUpMs = (runConfig.global.rampUpSeconds ?? 0) * 1000;
    const total = this.workers.length;
    this.workers.forEach((worker, i) => {
      const offset = total > 1 ? (i / (total - 1)) * rampUpMs : 0;
      worker.start(offset);
    });

    if (runConfig.global.durationSeconds) {
      this._autoStopTimer = setTimeout(() => this.stop("duration"), runConfig.global.durationSeconds * 1000);
    }

    this.emit("run:started", { runId: this.runId, config: runConfig, startedAt: this.startedAt });
    return { runId: this.runId };
  }

  _onTick(tick, runConfig) {
    this.emit("metrics:aggregate", {
      runId: this.runId,
      elapsedMs: tick.elapsedMs,
      totals: tick.totals,
      msgPerSec: tick.msgPerSec,
      latency: tick.latency,
      timelinePoint: tick.timelinePoint,
    });
    this.emit("metrics:devices", { runId: this.runId, devices: tick.devices });

    if (runConfig.global.totalMessages && tick.totals.sent >= runConfig.global.totalMessages) {
      this.stop("totalMessages");
    }
  }

  pause() {
    if (this.state !== "running") return;
    this.state = "paused";
    for (const w of this.workers) w.pause();
    this.emit("run:paused", { runId: this.runId });
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "running";
    for (const w of this.workers) w.resume();
    this.emit("run:resumed", { runId: this.runId });
  }

  stop(reason = "user") {
    if (this.state === "idle" || this.state === "stopping") return;
    this.state = "stopping";
    if (this._autoStopTimer) clearTimeout(this._autoStopTimer);

    for (const w of this.workers) w.stop();
    this.aggregator.stop();

    this.emit("run:stopped", { runId: this.runId, reason });

    // Sends are dispatched without being awaited, so at this point requests may
    // still be in flight. Poll until they land (bounded) instead of assuming a
    // fixed delay is enough — otherwise their results are lost from the report
    // and the run looks like it sent fewer messages than it did.
    const drainDeadline = Date.now() + DRAIN_MAX_MS;
    const workersAtStop = this.workers;

    const finish = () => {
      const endedAt = Date.now();
      const report = buildReport({
        name: this.config.name,
        config: this.config,
        aggregator: this.aggregator,
        startedAt: this.startedAt,
        endedAt,
        reason,
      });
      saveReport(report);
      this._lastReportSummary = {
        runId: report.runId,
        name: report.name,
        totals: report.totals,
        durationMs: report.durationMs,
      };

      disconnectAll();

      this.state = "idle";
      this.emit("run:completed", { runId: this.runId, reportId: report.runId, summary: this._lastReportSummary });

      this.runId = null;
      this.workers = [];
      this.aggregator = null;
      this.startedAt = null;
    };

    const poll = () => {
      const pending = workersAtStop.reduce((sum, w) => sum + w.inFlight, 0);
      if (pending === 0 || Date.now() >= drainDeadline) finish();
      else setTimeout(poll, DRAIN_POLL_MS);
    };

    setTimeout(poll, DRAIN_POLL_MS);
  }
}

export const runManager = new RunManager();
