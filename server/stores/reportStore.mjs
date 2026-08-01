import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { REPORTS_DIR } from "../config/paths.mjs";

export function saveReport(report) {
  // The directory is gitignored and absent in a fresh checkout or container
  // image, so create it on demand rather than losing the finished run.
  mkdirSync(REPORTS_DIR, { recursive: true });
  const file = resolve(REPORTS_DIR, `${report.runId}.json`);
  writeFileSync(file, JSON.stringify(report, null, 2), "utf8");
  return file;
}

export function listReports() {
  if (!existsSync(REPORTS_DIR)) return [];
  const files = readdirSync(REPORTS_DIR).filter((f) => f.endsWith(".json"));
  const summaries = files.map((f) => {
    const full = JSON.parse(readFileSync(resolve(REPORTS_DIR, f), "utf8"));
    return {
      runId: full.runId,
      name: full.name,
      startedAt: full.startedAt,
      endedAt: full.endedAt,
      durationMs: full.durationMs,
      totals: full.totals,
      errorRate: full.totals?.errorRate ?? 0,
      deviceCount: full.devices?.length ?? 0,
    };
  });
  summaries.sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
  return summaries;
}

export function getReport(runId) {
  const file = resolve(REPORTS_DIR, `${runId}.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf8"));
}

export function deleteReport(runId) {
  const file = resolve(REPORTS_DIR, `${runId}.json`);
  if (!existsSync(file)) return false;
  unlinkSync(file);
  return true;
}
