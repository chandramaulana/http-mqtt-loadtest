import { Agent, request } from "undici";

const agents = new Map();

/**
 * Per-origin connection pool sizing. A load test concentrates every device on
 * a handful of origins, so the pool — not the network — is the usual bottleneck:
 * once all connections are busy, undici queues requests internally and the
 * measured latency starts reporting our own queueing delay rather than the
 * target's response time.
 */
const CONNECTIONS_PER_ORIGIN = Number(process.env.LT_HTTP_CONNECTIONS ?? 512);

/**
 * Requests allowed outstanding per connection. Keeping this >1 lets a single
 * socket carry concurrent requests instead of strict request/response
 * lockstep. Set LT_HTTP_PIPELINING=1 if the target mishandles pipelining.
 */
const PIPELINING = Number(process.env.LT_HTTP_PIPELINING ?? 4);

function getAgent(origin) {
  let agent = agents.get(origin);
  if (!agent) {
    agent = new Agent({
      connections: CONNECTIONS_PER_ORIGIN,
      pipelining: PIPELINING,
      keepAliveTimeout: 30_000,
      keepAliveMaxTimeout: 120_000,
      // Long connection reuse: reconnecting mid-run adds TCP/TLS handshake time
      // to latency samples and misattributes it to the target.
      connect: { timeout: 10_000 },
    });
    agents.set(origin, agent);
  }
  return agent;
}

export async function sendHttp(device, payload) {
  const url = new URL(device.http.ingestUrl);
  const agent = getAgent(url.origin);
  const body = JSON.stringify(payload);
  const start = process.hrtime.bigint();

  try {
    const res = await request(device.http.ingestUrl, {
      method: "POST",
      dispatcher: agent,
      headers: { "content-type": "application/json", "x-access-key": device.http.accessKey },
      body,
    });

    // The body must be consumed or the connection can't be returned to the
    // pool. dump() discards it without building a string — we only need the
    // status code, and at high rates that allocation is pure waste.
    await res.body.dump();

    const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
    return {
      ok: res.statusCode >= 200 && res.statusCode < 300,
      statusCode: res.statusCode,
      latencyMs,
    };
  } catch (e) {
    const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
    return { ok: false, statusCode: null, latencyMs, error: e.message || "network error" };
  }
}

export function closeAllAgents() {
  for (const agent of agents.values()) agent.close().catch(() => {});
  agents.clear();
}
