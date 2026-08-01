import express from "express";
import { existsSync } from "node:fs";
import { devicesRouter } from "./routes/devices.routes.mjs";
import { runsRouter } from "./routes/runs.routes.mjs";
import { reportsRouter } from "./routes/reports.routes.mjs";
import { WEB_DIST_DIR } from "./config/paths.mjs";

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (req, res) => res.json({ ok: true }));
  app.use("/api/devices", devicesRouter);
  app.use("/api/runs", runsRouter);
  app.use("/api/reports", reportsRouter);

  if (existsSync(WEB_DIST_DIR)) {
    app.use(express.static(WEB_DIST_DIR));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      res.sendFile("index.html", { root: WEB_DIST_DIR });
    });
  }

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "internal_error", message: err.message });
  });

  return app;
}
