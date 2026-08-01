#!/usr/bin/env node
// CLI: node scripts/generate-devices.mjs --template dev.json --count 500 [--append|--replace]
//      node scripts/generate-devices.mjs --credentials devices-export.json

import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { generateDevices } from "../server/generator/generateDevices.mjs";
import { DEVICES_FILE } from "../server/config/paths.mjs";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const outFile = args.out ? resolve(args.out) : DEVICES_FILE;
const mode = args.replace ? "replace" : "append";

let template;
let credentials;
if (args.template) {
  template = JSON.parse(readFileSync(resolve(args.template), "utf8"));
}
if (args.credentials) {
  credentials = JSON.parse(readFileSync(resolve(args.credentials), "utf8"));
}

const count = args.count ? Number(args.count) : undefined;
const labelPrefix = args.labelPrefix || "gen";

let generated;
try {
  generated = generateDevices({ template, credentials, count, labelPrefix });
} catch (e) {
  console.error(`❌ ${e.message}`);
  process.exit(1);
}

const now = new Date().toISOString();
const withMeta = generated.map((d, i) => ({
  id: `dev-gen-${Date.now().toString(36)}${i}`,
  label: d.label,
  protocol: d.protocol,
  tags: d.tags || ["generated"],
  mqtt: d.protocol === "mqtt" ? d.mqtt : null,
  http: d.protocol === "http" ? d.http : null,
  createdAt: now,
  updatedAt: now,
}));

let existing = { version: 1, devices: [] };
if (mode === "append" && existsSync(outFile)) {
  existing = JSON.parse(readFileSync(outFile, "utf8"));
}

const result = { version: 1, devices: [...(mode === "append" ? existing.devices : []), ...withMeta] };
writeFileSync(outFile, JSON.stringify(result, null, 2), "utf8");

console.log(`✅ ${withMeta.length} device dibuat, ditulis ke ${outFile} (mode: ${mode})`);
