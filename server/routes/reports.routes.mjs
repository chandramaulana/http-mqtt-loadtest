import { Router } from "express";
import { listReports, getReport, deleteReport } from "../stores/reportStore.mjs";
import { toCsv } from "../lib/csv.mjs";

export const reportsRouter = Router();

reportsRouter.get("/", (req, res) => {
  res.json({ reports: listReports() });
});

reportsRouter.get("/:id", (req, res) => {
  const report = getReport(req.params.id);
  if (!report) return res.status(404).json({ error: "not_found" });
  res.json({ report });
});

reportsRouter.get("/:id/export", (req, res) => {
  const report = getReport(req.params.id);
  if (!report) return res.status(404).json({ error: "not_found" });

  const format = req.query.format || "json";
  if (format === "json") {
    res.setHeader("Content-Disposition", `attachment; filename="${report.runId}.json"`);
    return res.json(report);
  }

  if (format === "csv") {
    const part = req.query.part || "devices";
    let csv;
    let filename;
    if (part === "timeline") {
      csv = toCsv(report.timeline, [
        { header: "t", value: "t" },
        { header: "sent", value: "sent" },
        { header: "ok", value: "ok" },
        { header: "failed", value: "failed" },
        { header: "msgPerSec", value: "msgPerSec" },
      ]);
      filename = `${report.runId}-timeline.csv`;
    } else {
      csv = toCsv(report.devices, [
        { header: "deviceId", value: "deviceId" },
        { header: "label", value: "label" },
        { header: "protocol", value: "protocol" },
        { header: "sent", value: "sent" },
        { header: "ok", value: "ok" },
        { header: "failed", value: "failed" },
        { header: "skipped", value: "skipped" },
        { header: "p50", value: (r) => r.latency?.p50 },
        { header: "p95", value: (r) => r.latency?.p95 },
        { header: "p99", value: (r) => r.latency?.p99 },
        { header: "lastError", value: "lastError" },
      ]);
      filename = `${report.runId}-devices.csv`;
    }
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(csv);
  }

  res.status(400).json({ error: "invalid_format" });
});

reportsRouter.delete("/:id", (req, res) => {
  const ok = deleteReport(req.params.id);
  if (!ok) return res.status(404).json({ error: "not_found" });
  res.status(204).end();
});
