import { Router } from "express";
import {
  listDevices,
  getDevice,
  createDevice,
  createDevices,
  updateDevice,
  deleteDevice,
} from "../stores/deviceStore.mjs";
import { deviceInputSchema, generateRequestSchema } from "../lib/schema.mjs";
import { generateDevices } from "../generator/generateDevices.mjs";

export const devicesRouter = Router();

devicesRouter.get("/", (req, res) => {
  res.json({ devices: listDevices({ tag: req.query.tag }) });
});

devicesRouter.get("/:id", (req, res) => {
  const device = getDevice(req.params.id);
  if (!device) return res.status(404).json({ error: "not_found" });
  res.json({ device });
});

devicesRouter.post("/", (req, res) => {
  const parsed = deviceInputSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_input", details: parsed.error.issues });
  res.status(201).json({ device: createDevice(parsed.data) });
});

devicesRouter.put("/:id", (req, res) => {
  const parsed = deviceInputSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_input", details: parsed.error.issues });
  const updated = updateDevice(req.params.id, parsed.data);
  if (!updated) return res.status(404).json({ error: "not_found" });
  res.json({ device: updated });
});

devicesRouter.delete("/:id", (req, res) => {
  const ok = deleteDevice(req.params.id);
  if (!ok) return res.status(404).json({ error: "not_found" });
  res.status(204).end();
});

devicesRouter.post("/import", (req, res) => {
  const parsed = deviceInputSchema.array().safeParse(req.body.devices ?? req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_input", details: parsed.error.issues });
  res.status(201).json({ devices: createDevices(parsed.data) });
});

devicesRouter.post("/generate", (req, res) => {
  const parsed = generateRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_input", details: parsed.error.issues });
  let inputs;
  try {
    inputs = generateDevices(parsed.data);
  } catch (e) {
    return res.status(400).json({ error: "generate_failed", message: e.message });
  }
  res.status(201).json({ devices: createDevices(inputs) });
});
