import { EventEmitter } from "node:events";
import { computeDelayMs } from "./rateScheduler.mjs";
import { buildPayload } from "./payloadBuilder.mjs";
import { sendHttp } from "./httpClient.mjs";
import { connectDevice, publish, disconnectDevice, waitConnected } from "./mqttPool.mjs";
import { LatencyRing } from "./latencyRing.mjs";

const LATENCY_RING_SIZE = 500;

/**
 * Largest batch a single timer wake-up may dispatch. Bounds the damage when the
 * event loop stalls: without it, a 2s hiccup at a high rate would try to emit
 * every missed message at once and stampede the target.
 */
const MAX_CATCHUP_BURST = 50;

/**
 * Drives one device at its configured rate.
 *
 * Pacing is deliberately decoupled from send completion: the scheduler advances
 * on an absolute timeline and dispatches without awaiting the in-flight request.
 * Awaiting instead (the obvious implementation) makes the true period
 * `interval + round-trip latency`, which caps throughput far below the
 * configured rate — the slower the target, the less load it receives, which is
 * backwards for a load tester. `maxInFlight` is what bounds concurrency here.
 */
export class DeviceWorker extends EventEmitter {
  constructor(device, runDeviceConfig, { maxInFlight = 20 } = {}) {
    super();
    this.device = device;
    this.config = runDeviceConfig;
    this.maxInFlight = maxInFlight;

    this.status = "pending"; // pending -> connecting -> active -> stopped | error
    this.paused = false;
    this.stopped = false;
    this.inFlight = 0;
    this.seqCounter = 0;

    this.sent = 0;
    this.ok = 0;
    this.failed = 0;
    this.skipped = 0;
    this.lastError = null;
    this.latencies = new LatencyRing(LATENCY_RING_SIZE);

    this._timeout = null;
    this._startTimeout = null;
    this._nextAt = 0; // absolute ms timestamp of the next scheduled send
  }

  start(delayMs = 0) {
    this._startTimeout = setTimeout(async () => {
      if (this.stopped) return;

      if (this.device.protocol === "mqtt") {
        this.status = "connecting";
        connectDevice(this.device, {
          onError: (msg) => {
            this.lastError = msg;
            // A reconnecting client is not fatal; only report error state while
            // it is actually down, so a blip doesn't stick for the whole run.
            if (this.status !== "stopped") this.status = "error";
          },
          onReconnect: () => {
            if (this.status === "error" && !this.stopped) this.status = "active";
          },
        });
        // Wait for CONNACK before pacing starts, otherwise the first messages
        // fail with "not connected" purely because the handshake hadn't landed.
        const connected = await waitConnected(this.device.id);
        if (this.stopped) return;
        this.status = connected ? "active" : "error";
        if (!connected) this.lastError = this.lastError || "connect timeout";
      } else {
        this.status = "active";
      }

      this._nextAt = Date.now();
      this._scheduleNext();
    }, delayMs);
  }

  pause() {
    this.paused = true;
    if (this._timeout) {
      clearTimeout(this._timeout);
      this._timeout = null;
    }
  }

  resume() {
    if (!this.paused || this.stopped) return;
    this.paused = false;
    // Restart the timeline from now; the pause gap is not owed as catch-up.
    this._nextAt = Date.now();
    this._scheduleNext();
  }

  stop() {
    this.stopped = true;
    if (this._timeout) clearTimeout(this._timeout);
    if (this._startTimeout) clearTimeout(this._startTimeout);
    this._timeout = null;
    this._startTimeout = null;
    if (this.device.protocol === "mqtt") disconnectDevice(this.device.id);
    this.status = "stopped";
  }

  _scheduleNext() {
    if (this.stopped || this.paused) return;
    const delay = Math.max(0, this._nextAt - Date.now());
    this._timeout = setTimeout(() => this._tick(), delay);
  }

  /**
   * Fires every message whose scheduled time has arrived. Catching up in a loop
   * (rather than one-per-wake) keeps the run on its absolute timeline even when
   * timers fire late — Node clamps and coalesces timers under load, so
   * single-shot scheduling accumulates drift that silently lowers the rate.
   */
  _tick() {
    if (this.stopped || this.paused) return;

    const now = Date.now();
    let dispatched = 0;

    while (this._nextAt <= now && dispatched < MAX_CATCHUP_BURST) {
      if (this.inFlight >= this.maxInFlight) {
        // Target can't keep up: drop this slot rather than queueing without
        // bound, and account for it so the report shows the shortfall.
        this.skipped++;
        this.emit("sample", { deviceId: this.device.id, skipped: true, ts: now });
      } else {
        this._dispatch();
      }
      this._nextAt += computeDelayMs(this.config.rate);
      dispatched++;
    }

    // If the loop hit its burst cap we are still behind; resync to now so the
    // backlog doesn't compound into a permanent burst every tick.
    if (this._nextAt <= now) this._nextAt = now + computeDelayMs(this.config.rate);

    this._scheduleNext();
  }

  /** Fire one message. Intentionally not awaited by the scheduler. */
  _dispatch() {
    this.inFlight++;
    this.sent++;
    this.seqCounter++;
    const payload = buildPayload(this.config, this.seqCounter);

    const send =
      this.device.protocol === "mqtt"
        ? publish(this.device, payload, this.device.mqtt.qos ?? 1)
        : sendHttp(this.device, payload);

    send
      .then((result) => this._onResult(result))
      .catch((e) => this._onResult({ ok: false, latencyMs: 0, error: e?.message || "send error" }));
  }

  _onResult(result) {
    this.inFlight--;

    if (result.ok) {
      this.ok++;
    } else {
      this.failed++;
      this.lastError =
        result.error || (result.statusCode ? `HTTP ${result.statusCode}` : "unknown error");
    }
    this.latencies.push(result.latencyMs);

    this.emit("sample", {
      deviceId: this.device.id,
      ok: result.ok,
      statusCode: result.statusCode,
      error: result.ok ? null : this.lastError,
      latencyMs: result.latencyMs,
      ts: Date.now(),
    });
  }

  percentiles() {
    return this.latencies.percentiles();
  }

  snapshot() {
    return {
      deviceId: this.device.id,
      label: this.device.label,
      protocol: this.device.protocol,
      status: this.status,
      sent: this.sent,
      ok: this.ok,
      failed: this.failed,
      skipped: this.skipped,
      inFlight: this.inFlight,
      lastError: this.lastError,
      latency: this.percentiles(),
    };
  }
}
