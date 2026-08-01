import { useRun } from "../context/RunContext.jsx";
import { StatTile } from "../components/StatTile.jsx";
import { ThroughputChart } from "../components/ThroughputChart.jsx";
import { LatencyChart } from "../components/LatencyChart.jsx";
import { ErrorBreakdown } from "../components/ErrorBreakdown.jsx";
import { PerDeviceTable } from "../components/PerDeviceTable.jsx";
import { RunControls } from "../components/RunControls.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import { IconActivity, IconSliders, IconCheck, IconAlert, IconZap } from "../components/Icons.jsx";
import { num, pct, ms, duration } from "../lib/format.js";

export function LiveMonitorPage({ onNavigate }) {
  const { state } = useRun();

  if (state.runState === "idle" && !state.timeline.length) {
    return (
      <div className="card">
        <div className="card-body">
          <EmptyState
            icon={IconActivity}
            title="Belum ada run aktif"
            action={
              <button className="primary" onClick={() => onNavigate?.("configure")}>
                <IconSliders /> Buka Configure Run
              </button>
            }
          >
            Susun skenario di <strong>Configure Run</strong> untuk memulai load test. Metrik
            real-time akan muncul di sini.
          </EmptyState>
        </div>
      </div>
    );
  }

  const totals = state.totals || { sent: 0, ok: 0, failed: 0, skipped: 0 };
  const errorRate = totals.sent > 0 ? (totals.failed / totals.sent) * 100 : 0;
  const elapsed = state.startedAt ? (Date.now() - state.startedAt) / 1000 : null;

  // errorBreakdown isn't streamed live (only in the final report); derive a
  // simple view from each device's lastError instead.
  const liveErrors = Object.values(
    state.devices.reduce((acc, d) => {
      if (d.lastError && d.failed > 0) {
        acc[d.lastError] = acc[d.lastError] || { reason: d.lastError, count: 0 };
        acc[d.lastError].count += d.failed;
      }
      return acc;
    }, {}),
  );

  const activeDevices = state.devices.filter((d) => d.status === "active").length;

  return (
    <div>
      <div className="card">
        <div className="card-head">
          <h2>
            {state.config?.name || "Run aktif"}
            {elapsed !== null && <span className="count-pill">{duration(elapsed)}</span>}
          </h2>
          <RunControls runState={state.runState} />
        </div>
        <div className="card-body">
          <div className="stat-tiles">
            <StatTile
              label="Terkirim"
              value={num(totals.sent)}
              hint={`${num(activeDevices)} device aktif`}
            />
            <StatTile
              label="Sukses"
              value={num(totals.ok)}
              tone="var(--status-good)"
              icon={IconCheck}
            />
            <StatTile
              label="Gagal"
              value={num(totals.failed)}
              tone="var(--status-critical)"
              icon={IconAlert}
            />
            <StatTile label="Skipped" value={num(totals.skipped)} tone="var(--status-warning)" />
            <StatTile
              label="Throughput"
              value={num(state.msgPerSec)}
              unit="msg/s"
              tone="var(--series-3)"
              icon={IconZap}
            />
            <StatTile
              label="Error rate"
              value={pct(errorRate)}
              tone={
                errorRate > 5
                  ? "var(--status-critical)"
                  : errorRate > 1
                    ? "var(--status-warning)"
                    : "var(--status-good)"
              }
            />
            <StatTile label="p50" value={ms(state.latency?.p50)} unit="ms" />
            <StatTile label="p95" value={ms(state.latency?.p95)} unit="ms" />
            <StatTile label="p99" value={ms(state.latency?.p99)} unit="ms" />
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h2>Throughput</h2>
            <span className="muted">pesan per detik</span>
          </div>
          <div className="card-body">
            <ThroughputChart data={state.timeline} />
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Latensi</h2>
            <span className="muted">p50 / p95 / p99 (ms)</span>
          </div>
          <div className="card-body">
            <LatencyChart data={state.timeline} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>
            Error breakdown
            {liveErrors.length > 0 && <span className="count-pill">{liveErrors.length}</span>}
          </h2>
        </div>
        <div className="card-body flush">
          <ErrorBreakdown errors={liveErrors} />
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>
            Per-device
            <span className="count-pill">{state.devices.length}</span>
          </h2>
        </div>
        <div className="card-body flush">
          <PerDeviceTable devices={state.devices} />
        </div>
      </div>
    </div>
  );
}
