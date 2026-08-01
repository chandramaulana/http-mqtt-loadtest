import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync } from "node:fs";
import { DEVICES_FILE, DEVICES_EXAMPLE_FILE, DATA_DIR } from "../config/paths.mjs";
import { shortId } from "../lib/idgen.mjs";

function load() {
  const file = existsSync(DEVICES_FILE) ? DEVICES_FILE : null;
  if (!file) return { version: 1, devices: [] };
  const raw = readFileSync(file, "utf8");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed.devices)) return { version: 1, devices: [] };
  return parsed;
}

function save(data) {
  // On a fresh container the data volume is an empty mount, so ensure the
  // directory exists before the write-then-rename.
  mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DEVICES_FILE}.tmp`;
  writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf8");
  renameSync(tmpFile, DEVICES_FILE);
}

export function listDevices({ tag } = {}) {
  const data = load();
  if (!tag) return data.devices;
  return data.devices.filter((d) => (d.tags || []).includes(tag));
}

export function getDevice(id) {
  const data = load();
  return data.devices.find((d) => d.id === id) || null;
}

export function createDevice(input) {
  const data = load();
  const now = new Date().toISOString();
  const device = {
    id: shortId("dev"),
    label: input.label,
    protocol: input.protocol,
    tags: input.tags || [],
    mqtt: input.protocol === "mqtt" ? input.mqtt : null,
    http: input.protocol === "http" ? input.http : null,
    createdAt: now,
    updatedAt: now,
  };
  data.devices.push(device);
  save(data);
  return device;
}

export function createDevices(inputs) {
  const data = load();
  const now = new Date().toISOString();
  const created = inputs.map((input) => ({
    id: shortId("dev"),
    label: input.label,
    protocol: input.protocol,
    tags: input.tags || [],
    mqtt: input.protocol === "mqtt" ? input.mqtt : null,
    http: input.protocol === "http" ? input.http : null,
    createdAt: now,
    updatedAt: now,
  }));
  data.devices.push(...created);
  save(data);
  return created;
}

export function updateDevice(id, input) {
  const data = load();
  const idx = data.devices.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  const existing = data.devices[idx];
  const updated = {
    ...existing,
    label: input.label ?? existing.label,
    protocol: input.protocol ?? existing.protocol,
    tags: input.tags ?? existing.tags,
    mqtt: (input.protocol ?? existing.protocol) === "mqtt" ? (input.mqtt ?? existing.mqtt) : null,
    http: (input.protocol ?? existing.protocol) === "http" ? (input.http ?? existing.http) : null,
    updatedAt: new Date().toISOString(),
  };
  data.devices[idx] = updated;
  save(data);
  return updated;
}

export function deleteDevice(id) {
  const data = load();
  const idx = data.devices.findIndex((d) => d.id === id);
  if (idx === -1) return false;
  data.devices.splice(idx, 1);
  save(data);
  return true;
}

export function ensureSeeded() {
  if (existsSync(DEVICES_FILE)) return;
  if (!existsSync(DEVICES_EXAMPLE_FILE)) {
    save({ version: 1, devices: [] });
    return;
  }
  const example = JSON.parse(readFileSync(DEVICES_EXAMPLE_FILE, "utf8"));
  save(example);
}
