#!/usr/bin/env node
import { createServer } from "node:http";
import { createApp } from "./app.mjs";
import { WsHub } from "./ws/wsHub.mjs";
import { runManager } from "./runner/RunManager.mjs";
import { ensureSeeded } from "./stores/deviceStore.mjs";

ensureSeeded();

const PORT = process.env.PORT || 8787;

const app = createApp();
const httpServer = createServer(app);
const wsHub = new WsHub(httpServer, "/ws");

runManager.on("run:started", (payload) => {
  wsHub.reset();
  wsHub.broadcast("run:started", payload);
});
runManager.on("run:paused", (payload) => wsHub.broadcast("run:paused", payload));
runManager.on("run:resumed", (payload) => wsHub.broadcast("run:resumed", payload));
runManager.on("run:stopped", (payload) => wsHub.broadcast("run:stopped", payload));
runManager.on("run:completed", (payload) => wsHub.broadcast("run:completed", payload));
runManager.on("metrics:aggregate", (payload) => wsHub.broadcast("metrics:aggregate", payload));
runManager.on("metrics:devices", (payload) => wsHub.broadcast("metrics:devices", payload));

httpServer.listen(PORT, () => {
  console.log(`🚀 HTTP/MQTT Load Tester — server jalan di http://localhost:${PORT}`);
  console.log(`   WebSocket: ws://localhost:${PORT}/ws`);
});
