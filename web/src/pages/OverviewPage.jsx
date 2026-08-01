import { useEffect, useState } from "react";
import { api } from "../api/http.js";
import { useRun } from "../context/RunContext.jsx";
import { StatTile } from "../components/StatTile.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import { ThroughputChart } from "../components/ThroughputChart.jsx";
import {
  IconCpu,
  IconFileText,
  IconActivity,
  IconZap,
  IconPlay,
  IconPlus,
  IconChart,
  IconServer,
  IconCheck,
  IconAlert,
} from "../components/Icons.jsx";
import { num, pct, duration, dateTime } from "../lib/format.js";

/** Aggregate device list into a protocol tally for the composition card. */
function protocolSplit(devices) {
  const mqtt = devices.filter((d) => d.protocol === "mqtt").length;
  return { mqtt, http: devices.length - mqtt };
}

export function OverviewPage({ onNavigate }) {
  const { state } = useRun();
  const [devices, setDevices] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.listDevices().then((d) => d.devices).catch(() => []),
      api.listReports().then((d) => d.reports).catch(() => []),
    ]).then(([devs, reps]) => {
      if (cancelled) return;
      setDevices(devs);
      setReports(reps);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [state.runState]); // refresh when a run finishes — a new report will exist

  const split = protocolSplit(devices);
  const runActive = state.runState === "running" || state.runState === "paused";
  const recent = reports.slice(0, 5);

  // Aggregate across all stored runs — the headline "what has this tool done".
  const lifetime = reports.reduce(
    (acc, r) => ({
      sent: acc.sent + (r.totals?.sent ?? 0),
      failed: acc.failed + (r.totals?.failed ?? 0),
      seconds: acc.seconds + (r.durationMs ?? 0) / 1000,
    }),
    { sent: 0, failed: 0, seconds: 0 },
  );
  const lifetimeErrorRate = lifetime.sent > 0 ? (lifetime.failed / lifetime.sent) * 100 : 0;

  const lastReport = reports[0] || null;

  return (
    <div>
      <div className="stat-tiles" style={{ marginBottom: 16 }}>
        <StatTile
          label="Total device"
          value={num(devices.length)}
          icon={IconCpu}
          tone="var(--series-1)"
          hint={`${split.mqtt} MQTT · ${split.http} HTTP`}
        />
        <StatTile
          label="Status run"
          value={runActive ? (state.runState === "paused" ? "Dijeda" : "Berjalan") : "Idle"}
          icon={IconActivity}
          tone={runActive ? "var(--status-good)" : undefined}
          hint={runActive ? state.config?.name || "run tanpa nama" : "tidak ada run aktif"}
        />
        <StatTile
          label="Throughput"
          value={runActive ? num(state.msgPerSec) : "—"}
          unit={runActive ? "msg/s" : undefined}
          icon={IconZap}
          tone={runActive ? "var(--series-3)" : undefined}
          hint={runActive ? `${num(state.totals?.sent ?? 0)} pesan terkirim` : "mulai run untuk melihat"}
        />
        <StatTile
          label="Total run"
          value={num(reports.length)}
          icon={IconFileText}
          hint={`${duration(lifetime.seconds)} total pengujian`}
        />
        <StatTile
          label="Pesan terkirim"
          value={num(lifetime.sent)}
          icon={IconChart}
          hint="akumulasi seluruh run"
        />
        <StatTile
          label="Error rate"
          value={pct(lifetimeErrorRate)}
          icon={lifetimeErrorRate > 5 ? IconAlert : IconCheck}
          tone={
            lifetimeErrorRate > 5
              ? "var(--status-critical)"
              : lifetimeErrorRate > 1
                ? "var(--status-warning)"
                : "var(--status-good)"
          }
          hint={`${num(lifetime.failed)} gagal dari ${num(lifetime.sent)}`}
        />
      </div>

      {runActive ? (
        <div className="card">
          <div className="card-head">
            <h2>
              Run berjalan
              <span className="count-pill">{state.config?.name || "tanpa nama"}</span>
            </h2>
            <button className="primary" onClick={() => onNavigate("live")}>
              <IconActivity /> Buka Live Monitor
            </button>
          </div>
          <div className="card-body">
            <ThroughputChart data={state.timeline} />
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-head">
            <h2>Mulai cepat</h2>
          </div>
          <div className="card-body">
            <div className="grid-2">
              <QuickAction
                icon={IconPlus}
                title="1 — Tambah device"
                desc="Daftarkan kredensial device MQTT/HTTP milik Anda, atau generate banyak sekaligus dari satu template."
                cta="Buka Devices"
                onClick={() => onNavigate("devices")}
                done={devices.length > 0}
                doneLabel={`${devices.length} device siap`}
              />
              <QuickAction
                icon={IconPlay}
                title="2 — Susun & jalankan run"
                desc="Pilih device, atur rate dan payload, tentukan durasi serta ramp-up, lalu jalankan load test."
                cta="Buka Configure Run"
                onClick={() => onNavigate("configure")}
                disabled={devices.length === 0}
                disabledHint="Tambahkan minimal satu device dulu."
              />
            </div>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h2>
              Run terakhir
              <span className="count-pill">{recent.length}</span>
            </h2>
            {reports.length > 0 && (
              <button className="ghost sm" onClick={() => onNavigate("reports")}>
                Lihat semua
              </button>
            )}
          </div>
          <div className="card-body flush">
            {loading ? (
              <div className="card-body">
                <div className="skeleton" style={{ marginBottom: 8 }} />
                <div className="skeleton" style={{ width: "70%" }} />
              </div>
            ) : recent.length === 0 ? (
              <EmptyState title="Belum ada hasil run">
                Jalankan load test pertama Anda dari <strong>Configure Run</strong>.
              </EmptyState>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>Mulai</th>
                      <th className="numeric">Durasi</th>
                      <th className="numeric">Terkirim</th>
                      <th className="numeric">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((r) => {
                      const rate = (r.errorRate || 0) * 100;
                      return (
                        <tr key={r.runId}>
                          <td className="cell-strong">
                            <span className="truncate">{r.name}</span>
                          </td>
                          <td className="muted">{dateTime(r.startedAt)}</td>
                          <td className="numeric">{duration((r.durationMs || 0) / 1000)}</td>
                          <td className="numeric">{num(r.totals?.sent ?? 0)}</td>
                          <td className="numeric">
                            <span
                              className={`badge ${rate > 5 ? "error" : rate > 1 ? "warn" : "ok"}`}
                            >
                              {pct(rate)}
                            </span>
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

        <div className="card">
          <div className="card-head">
            <h2>Ringkasan run terakhir</h2>
          </div>
          <div className="card-body">
            {!lastReport ? (
              <EmptyState icon={IconChart} title="Belum ada data">
                Ringkasan latensi dan throughput muncul di sini setelah run pertama selesai.
              </EmptyState>
            ) : (
              <>
                <div className="row between" style={{ marginBottom: 14 }}>
                  <div>
                    <div className="cell-strong">{lastReport.name}</div>
                    <div className="muted">{dateTime(lastReport.startedAt)}</div>
                  </div>
                  <span className="badge info">{lastReport.deviceCount} device</span>
                </div>
                <div className="stat-tiles">
                  <StatTile label="Terkirim" value={num(lastReport.totals?.sent ?? 0)} />
                  <StatTile
                    label="Sukses"
                    value={num(lastReport.totals?.ok ?? 0)}
                    tone="var(--status-good)"
                  />
                  <StatTile
                    label="Gagal"
                    value={num(lastReport.totals?.failed ?? 0)}
                    tone="var(--status-critical)"
                  />
                  <StatTile
                    label="Durasi"
                    value={duration((lastReport.durationMs || 0) / 1000)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Komposisi device</h2>
        </div>
        <div className="card-body">
          {devices.length === 0 ? (
            <EmptyState icon={IconServer} title="Belum ada device terdaftar">
              Tambahkan device di halaman <strong>Devices</strong> untuk mulai menguji.
            </EmptyState>
          ) : (
            <div className="grid" style={{ gap: 14 }}>
              <ProtocolBar label="MQTT" count={split.mqtt} total={devices.length} color="var(--series-1)" />
              <ProtocolBar label="HTTP" count={split.http} total={devices.length} color="var(--series-3)" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProtocolBar({ label, count, total, color }) {
  const share = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="row between" style={{ marginBottom: 6 }}>
        <span className="badge proto">{label}</span>
        <span className="muted">
          {num(count)} device · {pct(share, 0)}
        </span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${share}%`, background: color }} />
      </div>
    </div>
  );
}

function QuickAction({ icon: Icon, title, desc, cta, onClick, done, doneLabel, disabled, disabledHint }) {
  return (
    <div className="subcard" style={{ marginBottom: 0 }}>
      <div className="row" style={{ gap: 10, alignItems: "flex-start", flexWrap: "nowrap" }}>
        <span
          style={{
            display: "grid",
            placeItems: "center",
            width: 34,
            height: 34,
            borderRadius: 8,
            background: "var(--brand-soft)",
            border: "1px solid var(--brand-border)",
            color: "var(--brand)",
            flexShrink: 0,
          }}
        >
          <Icon style={{ width: 17, height: 17 }} />
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="row between" style={{ marginBottom: 4 }}>
            <strong style={{ fontSize: "0.88rem" }}>{title}</strong>
            {done && <span className="badge ok">{doneLabel}</span>}
          </div>
          <p className="muted" style={{ margin: "0 0 10px" }}>
            {disabled ? disabledHint : desc}
          </p>
          <button onClick={onClick} disabled={disabled}>
            {cta}
          </button>
        </div>
      </div>
    </div>
  );
}
