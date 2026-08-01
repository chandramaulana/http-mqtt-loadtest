import { useEffect, useState } from "react";
import { api } from "../api/http.js";
import { ThroughputChart } from "../components/ThroughputChart.jsx";
import { LatencyChart } from "../components/LatencyChart.jsx";
import { ErrorBreakdown } from "../components/ErrorBreakdown.jsx";
import { PerDeviceTable } from "../components/PerDeviceTable.jsx";
import { StatTile } from "../components/StatTile.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import {
  IconArrowLeft,
  IconDownload,
  IconTrash,
  IconFileText,
  IconChart,
  IconRefresh,
} from "../components/Icons.jsx";
import {
  axisTick,
  axisLine,
  gridProps,
  tooltipProps,
  legendProps,
  ChartEmpty,
} from "../components/chartTheme.jsx";
import { num, pct, ms, duration, dateTime } from "../lib/format.js";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const compareColors = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
  "var(--series-7)",
];

function CompareChart({ reports }) {
  const maxLen = Math.max(...reports.map((r) => r.timeline.length));
  if (!Number.isFinite(maxLen) || maxLen === 0) return <ChartEmpty message="Tidak ada data timeline." />;

  const merged = [];
  for (let i = 0; i < maxLen; i++) {
    const point = { t: i };
    reports.forEach((r, idx) => {
      point[`run${idx}`] = r.timeline[i]?.msgPerSec ?? null;
    });
    merged.push(point);
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={merged} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis
          dataKey="t"
          tickFormatter={(t) => `${t}s`}
          tick={axisTick}
          axisLine={axisLine}
          tickLine={false}
        />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
        <Tooltip {...tooltipProps} labelFormatter={(t) => `t = ${t}s`} />
        <Legend {...legendProps} />
        {reports.map((r, idx) => (
          <Line
            key={r.runId}
            type="monotone"
            dataKey={`run${idx}`}
            name={r.name}
            stroke={compareColors[idx % compareColors.length]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 3 }}
            connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [compareReports, setCompareReports] = useState(null);

  function refresh() {
    setLoading(true);
    api
      .listReports()
      .then((d) => setReports(d.reports))
      .finally(() => setLoading(false));
  }

  useEffect(refresh, []);

  async function openDetail(runId) {
    const d = await api.getReport(runId);
    setDetail(d.report);
  }

  async function handleDelete(runId) {
    if (!window.confirm("Hapus report ini?")) return;
    await api.deleteReport(runId);
    if (detail?.runId === runId) setDetail(null);
    setCompareIds((ids) => ids.filter((id) => id !== runId));
    setCompareReports(null);
    refresh();
  }

  function toggleCompare(runId) {
    setCompareIds((ids) => (ids.includes(runId) ? ids.filter((id) => id !== runId) : [...ids, runId]));
  }

  async function runCompare() {
    const results = await Promise.all(
      compareIds.map((id) => api.getReport(id).then((d) => d.report)),
    );
    setCompareReports(results);
  }

  if (detail) {
    const errorRate = (detail.totals?.errorRate ?? 0) * 100;
    return (
      <div>
        <div className="row" style={{ marginBottom: 14 }}>
          <button onClick={() => setDetail(null)}>
            <IconArrowLeft /> Kembali ke daftar
          </button>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>
              {detail.name}
              <span className="count-pill">{detail.devices?.length ?? 0} device</span>
            </h2>
            <div className="row">
              <a href={api.exportUrl(detail.runId, "json")}>
                <button className="sm">
                  <IconDownload /> JSON
                </button>
              </a>
              <a href={api.exportUrl(detail.runId, "csv", "devices")}>
                <button className="sm">
                  <IconDownload /> CSV device
                </button>
              </a>
              <a href={api.exportUrl(detail.runId, "csv", "timeline")}>
                <button className="sm">
                  <IconDownload /> CSV timeline
                </button>
              </a>
            </div>
          </div>
          <div className="card-body">
            <div className="row" style={{ gap: 8, marginBottom: 14 }}>
              <span className="badge no-dot">Mulai {dateTime(detail.startedAt)}</span>
              <span className="badge no-dot">Selesai {dateTime(detail.endedAt)}</span>
              <span className="badge no-dot">Durasi {duration(detail.durationMs / 1000)}</span>
              <span className="badge info">Berhenti: {detail.stopReason}</span>
            </div>
            <div className="stat-tiles">
              <StatTile label="Terkirim" value={num(detail.totals.sent)} />
              <StatTile label="Sukses" value={num(detail.totals.ok)} tone="var(--status-good)" />
              <StatTile label="Gagal" value={num(detail.totals.failed)} tone="var(--status-critical)" />
              <StatTile
                label="Error rate"
                value={pct(errorRate, 2)}
                tone={
                  errorRate > 5
                    ? "var(--status-critical)"
                    : errorRate > 1
                      ? "var(--status-warning)"
                      : "var(--status-good)"
                }
              />
              <StatTile label="p50" value={ms(detail.latency.p50)} unit="ms" />
              <StatTile label="p95" value={ms(detail.latency.p95)} unit="ms" />
              <StatTile label="p99" value={ms(detail.latency.p99)} unit="ms" />
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <div className="card-head">
              <h2>Throughput</h2>
            </div>
            <div className="card-body">
              <ThroughputChart data={detail.timeline} />
            </div>
          </div>
          <div className="card">
            <div className="card-head">
              <h2>Latensi</h2>
            </div>
            <div className="card-body">
              <LatencyChart data={detail.timeline} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Error breakdown</h2>
          </div>
          <div className="card-body flush">
            <ErrorBreakdown errors={detail.errorBreakdown} />
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>
              Per-device
              <span className="count-pill">{detail.devices?.length ?? 0}</span>
            </h2>
          </div>
          <div className="card-body flush">
            <PerDeviceTable devices={detail.devices} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-head">
          <h2>
            Riwayat run
            <span className="count-pill">{reports.length}</span>
          </h2>
          <div className="row">
            <button className="ghost sm" onClick={refresh}>
              <IconRefresh /> Refresh
            </button>
            <button className="primary" disabled={compareIds.length < 2} onClick={runCompare}>
              <IconChart /> Bandingkan ({compareIds.length})
            </button>
          </div>
        </div>
        <div className="card-body flush">
          {loading ? (
            <div className="card-body">
              <div className="skeleton" style={{ marginBottom: 10 }} />
              <div className="skeleton" style={{ marginBottom: 10, width: "85%" }} />
              <div className="skeleton" style={{ width: "60%" }} />
            </div>
          ) : reports.length === 0 ? (
            <EmptyState icon={IconFileText} title="Belum ada hasil run">
              Jalankan load test dari <strong>Configure Run</strong> — laporannya tersimpan otomatis
              di sini.
            </EmptyState>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 1 }} />
                    <th>Nama</th>
                    <th>Mulai</th>
                    <th className="numeric">Durasi</th>
                    <th className="numeric">Device</th>
                    <th className="numeric">Terkirim</th>
                    <th className="numeric">Error rate</th>
                    <th style={{ width: 1 }} />
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r) => {
                    const rate = (r.errorRate || 0) * 100;
                    return (
                      <tr key={r.runId}>
                        <td>
                          <input
                            type="checkbox"
                            checked={compareIds.includes(r.runId)}
                            onChange={() => toggleCompare(r.runId)}
                            aria-label={`Pilih ${r.name} untuk dibandingkan`}
                          />
                        </td>
                        <td>
                          <a
                            href="#"
                            className="cell-strong"
                            onClick={(e) => {
                              e.preventDefault();
                              openDetail(r.runId);
                            }}
                          >
                            {r.name}
                          </a>
                        </td>
                        <td className="muted">{dateTime(r.startedAt)}</td>
                        <td className="numeric">{duration((r.durationMs || 0) / 1000)}</td>
                        <td className="numeric">{num(r.deviceCount)}</td>
                        <td className="numeric">{num(r.totals?.sent ?? 0)}</td>
                        <td className="numeric">
                          <span className={`badge ${rate > 5 ? "error" : rate > 1 ? "warn" : "ok"}`}>
                            {pct(rate)}
                          </span>
                        </td>
                        <td>
                          <button className="danger sm" onClick={() => handleDelete(r.runId)}>
                            <IconTrash /> Hapus
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {compareReports && (
        <div className="card">
          <div className="card-head">
            <h2>
              Perbandingan tren msg/s
              <span className="count-pill">{compareReports.length} run</span>
            </h2>
            <button className="ghost sm" onClick={() => setCompareReports(null)}>
              Tutup
            </button>
          </div>
          <div className="card-body">
            <CompareChart reports={compareReports} />
          </div>
        </div>
      )}
    </div>
  );
}
