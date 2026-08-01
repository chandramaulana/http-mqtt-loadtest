import mqtt from "mqtt";

const clients = new Map();

const CONNECT_TIMEOUT_MS = 8000;
const CONNECT_WAIT_MS = 10_000;

export function connectDevice(device, { onError, onReconnect } = {}) {
  const existing = clients.get(device.id);
  if (existing) return existing.client;

  const client = mqtt.connect(device.mqtt.brokerUrl, {
    username: device.mqtt.username,
    password: device.mqtt.password,
    clientId: `loadtest_${device.id}_${Math.random().toString(36).slice(2, 8)}`,
    reconnectPeriod: 2000,
    connectTimeout: CONNECT_TIMEOUT_MS,
    // The default (1000) silently drops publishes once exceeded at high rates.
    // The worker's own maxInFlight is the real limiter, so keep this generous.
    queueQoSZero: false,
  });

  const entry = { client, connected: false, waiters: [] };

  const settle = (value) => {
    for (const resolve of entry.waiters) resolve(value);
    entry.waiters = [];
  };

  client.on("connect", () => {
    entry.connected = true;
    settle(true);
    onReconnect?.();
  });

  client.on("close", () => {
    entry.connected = false;
  });

  client.on("error", (e) => {
    onError?.(e.message || "mqtt error");
  });

  clients.set(device.id, entry);
  return client;
}

/**
 * Resolves once the broker has acknowledged the connection (CONNACK), or false
 * on timeout. Without this the first publishes race the handshake and fail as
 * "not connected", which shows up as a burst of spurious errors at run start
 * rather than a real result from the target.
 */
export function waitConnected(deviceId, timeoutMs = CONNECT_WAIT_MS) {
  const entry = clients.get(deviceId);
  if (!entry) return Promise.resolve(false);
  if (entry.connected) return Promise.resolve(true);

  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      resolve(v);
    };
    entry.waiters.push(finish);
    setTimeout(() => finish(entry.connected), timeoutMs);
  });
}

export function publish(device, payload, qos) {
  const entry = clients.get(device.id);
  const start = process.hrtime.bigint();

  return new Promise((resolvePromise) => {
    if (!entry || !entry.client.connected) {
      resolvePromise({ ok: false, latencyMs: 0, error: "not connected", qosMeasured: qos });
      return;
    }
    entry.client.publish(device.mqtt.topic, JSON.stringify(payload), { qos }, (err) => {
      const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
      if (err) {
        resolvePromise({ ok: false, latencyMs, error: err.message || "publish error", qosMeasured: qos });
      } else {
        resolvePromise({ ok: true, latencyMs, qosMeasured: qos });
      }
    });
  });
}

export function disconnectDevice(deviceId) {
  const entry = clients.get(deviceId);
  if (!entry) return;
  for (const resolve of entry.waiters) resolve(false);
  entry.waiters = [];
  entry.client.end(true);
  clients.delete(deviceId);
}

export function disconnectAll() {
  for (const id of Array.from(clients.keys())) disconnectDevice(id);
}
