import { useState } from "react";
import { num, ms } from "../lib/format.js";

const PAGE_SIZE = 25;

const statusTone = {
  active: "ok",
  connecting: "warn",
  error: "error",
  stopped: "idle",
  pending: "idle",
};

export function PerDeviceTable({ devices }) {
  const [page, setPage] = useState(0);
  if (!devices.length) return <p className="muted" style={{ padding: 18 }}>Belum ada data device untuk run ini.</p>;

  const pageCount = Math.ceil(devices.length / PAGE_SIZE);
  const safePage = Math.min(page, pageCount - 1);
  const pageDevices = devices.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  return (
    <div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Device</th>
              <th>Protokol</th>
              <th>Status</th>
              <th className="numeric">Sent</th>
              <th className="numeric">OK</th>
              <th className="numeric">Failed</th>
              <th className="numeric">Skipped</th>
              <th className="numeric">In-flight</th>
              <th className="numeric">p50 (ms)</th>
              <th>Error terakhir</th>
            </tr>
          </thead>
          <tbody>
            {pageDevices.map((d) => (
              <tr key={d.deviceId}>
                <td className="cell-strong">{d.label}</td>
                <td>
                  <span className={`badge proto ${d.protocol === "mqtt" ? "info" : "ok"}`}>
                    {d.protocol.toUpperCase()}
                  </span>
                </td>
                <td>
                  <span className={`badge ${statusTone[d.status] || "idle"}`}>{d.status}</span>
                </td>
                <td className="numeric">{num(d.sent)}</td>
                <td className="numeric" style={{ color: "var(--status-good)" }}>{num(d.ok)}</td>
                <td className="numeric" style={{ color: d.failed > 0 ? "var(--status-critical)" : undefined }}>
                  {num(d.failed)}
                </td>
                <td className="numeric">{num(d.skipped)}</td>
                <td className="numeric muted">{d.inFlight != null ? num(d.inFlight) : "-"}</td>
                <td className="numeric">{d.latency?.p50 != null ? ms(d.latency.p50, 1) : "-"}</td>
                <td className="muted">
                  <span className="truncate" title={d.lastError || ""}>
                    {d.lastError || "-"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="table-footer">
          <span>
            Menampilkan {safePage * PAGE_SIZE + 1}–
            {Math.min((safePage + 1) * PAGE_SIZE, devices.length)} dari {num(devices.length)} device
          </span>
          <div className="row" style={{ gap: 6 }}>
            <button className="sm" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
              Prev
            </button>
            <span className="muted">
              {safePage + 1} / {pageCount}
            </span>
            <button
              className="sm"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage(safePage + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
