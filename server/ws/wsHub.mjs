import { WebSocketServer } from "ws";

export class WsHub {
  constructor(server, path = "/ws") {
    this.wss = new WebSocketServer({ server, path });
    this.lastState = null; // last run:started/completed/stopped context
    this.lastAggregate = null;
    this.lastDevices = null;

    this.wss.on("connection", (ws) => {
      if (this.lastState) this._sendTo(ws, this.lastState.type, this.lastState.payload);
      if (this.lastAggregate) this._sendTo(ws, "metrics:aggregate", this.lastAggregate);
      if (this.lastDevices) this._sendTo(ws, "metrics:devices", this.lastDevices);
    });
  }

  _sendTo(ws, type, payload) {
    if (ws.readyState !== ws.OPEN) return;
    ws.send(JSON.stringify({ type, payload, ts: Date.now() }));
  }

  broadcast(type, payload) {
    if (type === "run:started" || type === "run:paused" || type === "run:resumed" || type === "run:stopped" || type === "run:completed") {
      this.lastState = { type, payload };
    }
    if (type === "metrics:aggregate") this.lastAggregate = payload;
    if (type === "metrics:devices") this.lastDevices = payload;

    const msg = JSON.stringify({ type, payload, ts: Date.now() });
    for (const client of this.wss.clients) {
      if (client.readyState === client.OPEN) client.send(msg);
    }
  }

  reset() {
    this.lastState = null;
    this.lastAggregate = null;
    this.lastDevices = null;
  }
}
