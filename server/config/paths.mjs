import { fileURLToPath } from "node:url";
import { dirname, resolve, isAbsolute } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..", "..");

/**
 * Where mutable state (devices.json, reports/) lives. Defaults to the project
 * root so local development is unchanged; container deployments point this at a
 * mounted volume via LT_DATA_DIR so data survives `docker rm` and image
 * rebuilds. Relative values resolve against the project root.
 */
const dataDirRaw = process.env.LT_DATA_DIR || rootDir;
const dataDir = isAbsolute(dataDirRaw) ? dataDirRaw : resolve(rootDir, dataDirRaw);

export const ROOT_DIR = rootDir;
export const DATA_DIR = dataDir;
export const DEVICES_FILE = resolve(dataDir, "devices.json");
// The seed template ships with the code, so it always comes from the project.
export const DEVICES_EXAMPLE_FILE = resolve(rootDir, "devices.example.json");
export const REPORTS_DIR = resolve(dataDir, "reports");
export const WEB_DIST_DIR = resolve(rootDir, "web", "dist");
