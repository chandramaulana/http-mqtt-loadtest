import { useEffect, useState } from "react";
import { useRun } from "../context/RunContext.jsx";
import {
  APP_VERSION,
  BUILD_TIME,
  BUILD_MODE,
  formatBuildTime,
  buildAge,
} from "../lib/buildInfo.js";
import { IconRefresh, IconGitCommit, IconServer, IconInfo } from "../components/Icons.jsx";
import { dateTime } from "../lib/format.js";

/** Ping /api/health so the page can report whether the backend is reachable. */
function useBackendHealth() {
  const [health, setHealth] = useState({ status: "checking", latencyMs: null, checkedAt: null });

  async function check() {
    setHealth((h) => ({ ...h, status: "checking" }));
    const started = performance.now();
    try {
      const res = await fetch("/api/health");
      const latencyMs = Math.round(performance.now() - started);
      setHealth({
        status: res.ok ? "online" : "error",
        latencyMs,
        checkedAt: new Date().toISOString(),
      });
    } catch {
      setHealth({ status: "offline", latencyMs: null, checkedAt: new Date().toISOString() });
    }
  }

  useEffect(() => {
    check();
  }, []);

  return [health, check];
}

export function SettingsPage() {
  const { state } = useRun();
  const [health, recheck] = useBackendHealth();

  const healthBadge = {
    checking: { cls: "idle", text: "Memeriksa…" },
    online: { cls: "ok", text: "Online" },
    error: { cls: "warn", text: "Merespons dengan error" },
    offline: { cls: "error", text: "Tidak terjangkau" },
  }[health.status];

  return (
    <div>
      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h2>
              <IconGitCommit style={{ width: 15, height: 15, color: "var(--text-muted)" }} />
              Informasi build
            </h2>
            <span className={`badge ${BUILD_MODE === "dev" ? "warn" : "info"}`}>{BUILD_MODE}</span>
          </div>
          <div className="card-body">
            <dl className="def-list">
              <dt>Versi aplikasi</dt>
              <dd className="mono">v{APP_VERSION}</dd>

              <dt>Waktu build</dt>
              <dd className="mono">{formatBuildTime()}</dd>

              <dt>Umur build</dt>
              <dd>{buildAge()}</dd>

              <dt>Build timestamp</dt>
              <dd className="mono muted">{BUILD_TIME}</dd>

              <dt>Mode</dt>
              <dd>
                {BUILD_MODE === "dev"
                  ? "Development (Vite dev server, hot reload aktif)"
                  : "Production (bundle hasil build)"}
              </dd>
            </dl>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>
              <IconServer style={{ width: 15, height: 15, color: "var(--text-muted)" }} />
              Koneksi
            </h2>
            <button className="ghost sm" onClick={recheck}>
              <IconRefresh /> Cek ulang
            </button>
          </div>
          <div className="card-body">
            <dl className="def-list">
              <dt>Backend API</dt>
              <dd>
                <span className={`badge ${healthBadge.cls}`}>{healthBadge.text}</span>
                {health.latencyMs !== null && (
                  <span className="muted" style={{ marginLeft: 8 }}>
                    {health.latencyMs} ms
                  </span>
                )}
              </dd>

              <dt>WebSocket</dt>
              <dd>
                <span className={`badge ${state.wsOnline ? "ok" : "error"}`}>
                  {state.wsOnline ? "Terhubung" : "Terputus"}
                </span>
              </dd>

              <dt>Origin</dt>
              <dd className="mono muted">{window.location.origin}</dd>

              <dt>Terakhir dicek</dt>
              <dd className="muted">{health.checkedAt ? dateTime(health.checkedAt) : "-"}</dd>

              <dt>Status run</dt>
              <dd>
                <span className={`badge ${state.runState === "idle" ? "idle" : "ok"}`}>
                  {state.runState}
                </span>
              </dd>
            </dl>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>
            <IconInfo style={{ width: 15, height: 15, color: "var(--text-muted)" }} />
            Tentang aplikasi
          </h2>
        </div>
        <div className="card-body">
          <p className="muted" style={{ marginTop: 0, maxWidth: "72ch" }}>
            Dashboard load test untuk platform IoT yang menerima data lewat <strong>HTTP</strong>{" "}
            dan/atau <strong>MQTT</strong>. Kelola banyak device, atur rate per-device, jalankan
            test, pantau hasilnya real-time, lalu simpan dan unduh laporannya.
          </p>
          <dl className="def-list" style={{ marginTop: 18 }}>
            <dt>Penyimpanan device</dt>
            <dd>
              <code>devices.json</code> di root project — file lokal, tidak dikirim ke mana pun
              selain platform target saat test berjalan.
            </dd>

            <dt>Penyimpanan laporan</dt>
            <dd>
              Folder <code>reports/</code> sebagai file JSON — tanpa database.
            </dd>

            <dt>Batas run</dt>
            <dd>Satu run aktif dalam satu waktu; memulai run baru saat masih berjalan akan ditolak.</dd>

            <dt>Ruang lingkup</dt>
            <dd>
              Hanya untuk device/tenant milik sendiri di lingkungan uji — bukan alat serangan atau
              DoS.
            </dd>
          </dl>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Tips pengujian</h2>
        </div>
        <div className="card-body">
          <div className="grid" style={{ gap: 12 }}>
            <Tip title="Endpoint HTTP selalu timeout?">
              Banyak platform mengekspos API lewat reverse proxy (mis. path <code>/api/...</code> di
              port 443) dan menutup akses langsung ke port aplikasi asli. Cek jalur itu sebelum
              menyimpulkan kredensial salah.
            </Tip>
            <Tip title="Muncul HTTP 429 di tengah run">
              Sebagian platform IoT membatasi kuota API harian per tenant. Naikkan kuota di sisi
              platform bila uji beban besar terhenti karenanya.
            </Tip>
            <Tip title="Gunakan ramp-up">
              Menyalakan ratusan device serentak menciptakan lonjakan yang tidak realistis. Ramp-up
              menyebar waktu start sehingga beban naik bertahap.
            </Tip>
            <Tip title="Batasi max in-flight">
              Nilai ini membatasi pesan yang boleh menggantung bersamaan per device — mencegah
              memori menumpuk saat target lambat merespons.
            </Tip>
          </div>
        </div>
      </div>
    </div>
  );
}

function Tip({ title, children }) {
  return (
    <div className="subcard" style={{ marginBottom: 0 }}>
      <strong style={{ fontSize: "0.85rem", display: "block", marginBottom: 4 }}>{title}</strong>
      <span className="muted">{children}</span>
    </div>
  );
}
