import { Router } from "express";
import { runManager } from "../runner/RunManager.mjs";
import { runConfigSchema } from "../lib/schema.mjs";

export const runsRouter = Router();

runsRouter.get("/status", (req, res) => {
  res.json(runManager.status());
});

runsRouter.get("/config/last", (req, res) => {
  res.json({ config: runManager.lastConfig() });
});

runsRouter.post("/", (req, res) => {
  const parsed = runConfigSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_input", details: parsed.error.issues });
  try {
    const result = runManager.start(parsed.data);
    res.status(201).json(result);
  } catch (e) {
    if (e.code === "RUN_ACTIVE") return res.status(409).json({ error: "run_active", message: e.message });
    if (e.code === "DEVICE_NOT_FOUND") return res.status(400).json({ error: "device_not_found", message: e.message });
    res.status(500).json({ error: "start_failed", message: e.message });
  }
});

runsRouter.post("/pause", (req, res) => {
  runManager.pause();
  res.json(runManager.status());
});

runsRouter.post("/resume", (req, res) => {
  runManager.resume();
  res.json(runManager.status());
});

runsRouter.post("/stop", (req, res) => {
  runManager.stop("user");
  res.json(runManager.status());
});
