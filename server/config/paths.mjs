import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..", "..");

export const ROOT_DIR = rootDir;
export const DEVICES_FILE = resolve(rootDir, "devices.json");
export const DEVICES_EXAMPLE_FILE = resolve(rootDir, "devices.example.json");
export const REPORTS_DIR = resolve(rootDir, "reports");
export const WEB_DIST_DIR = resolve(rootDir, "web", "dist");
