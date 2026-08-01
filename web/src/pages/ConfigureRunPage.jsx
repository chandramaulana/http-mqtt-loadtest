import { useEffect, useState, useMemo } from "react";
import { api } from "../api/http.js";
import { RateEditor } from "../components/RateEditor.jsx";
import { PayloadEditor } from "../components/PayloadEditor.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import {
  IconPlay,
  IconUpload,
  IconDownload,
  IconAlert,
  IconCpu,
  IconCheck,
  IconX,
} from "../components/Icons.jsx";
import { num, duration } from "../lib/format.js";

const defaultRunDeviceConfig = () => ({
  rate: { messagesPerSecond: 1, jitterPct: 0 },
  payload: {},
  randomize: {},
});

/** Estimated total messages, so the operator sees the load before starting. */
function estimateMessages(selected, durationSeconds) {
  return Object.values(selected).reduce((sum, cfg) => {
    const rate = cfg.rate || {};
    const perSecond = rate.messagesPerSecond ?? (rate.intervalSeconds ? 1 / rate.intervalSeconds : 0);
    return sum + perSecond * durationSeconds;
  }, 0);
}

export function ConfigureRunPage({ onStarted, runState }) {
  const [devices, setDevices] = useState([]);
  const [selected, setSelected] = useState({}); // deviceId -> runDeviceConfig
  const [name, setName] = useState("");
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [rampUpSeconds, setRampUpSeconds] = useState(5);
  const [maxInFlight, setMaxInFlight] = useState(20);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    api.listDevices().then((d) => setDevices(d.devices)).catch((e) => setError(e.message));
  }, []);

  function toggleDevice(device) {
    setSelected((s) => {
      const copy = { ...s };
      if (copy[device.id]) delete copy[device.id];
      else copy[device.id] = defaultRunDeviceConfig();
      return copy;
    });
  }

  function selectAll() {
    setSelected(Object.fromEntries(devices.map((d) => [d.id, defaultRunDeviceConfig()])));
  }

  function clearAll() {
    setSelected({});
  }

  function updateDeviceConfig(deviceId, patch) {
    setSelected((s) => ({ ...s, [deviceId]: { ...s[deviceId], ...patch } }));
  }

  function buildRunConfig() {
    const deviceIds = Object.keys(selected);
    return {
      name: name || undefined,
      global: {
        durationSeconds: Number(durationSeconds),
        rampUpSeconds: Number(rampUpSeconds),
        maxInFlightPerDevice: Number(maxInFlight),
      },
      devices: deviceIds.map((id) => ({ deviceId: id, ...selected[id] })),
    };
  }

  async function handleStart() {
    setError(null);
    if (!Object.keys(selected).length) {
      setError("Pilih minimal satu device.");
      return;
    }
    setStarting(true);
    try {
      await api.startRun(buildRunConfig());
      onStarted();
    } catch (e) {
      setError(e.message);
    } finally {
      setStarting(false);
    }
  }

  function downloadConfig() {
    const blob = new Blob([JSON.stringify(buildRunConfig(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `run-config-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function loadConfigFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const cfg = JSON.parse(reader.result);
        setName(cfg.name || "");
        setDurationSeconds(cfg.global?.durationSeconds ?? 60);
        setRampUpSeconds(cfg.global?.rampUpSeconds ?? 5);
        setMaxInFlight(cfg.global?.maxInFlightPerDevice ?? 20);
        const next = {};
        for (const d of cfg.devices || []) {
          next[d.deviceId] = {
            rate: d.rate,
            payload: d.payload || {},
            randomize: d.randomize || {},
          };
        }
        setSelected(next);
        setError(null);
      } catch {
        setError("File config tidak valid");
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // allow re-loading the same file
  }

  const isBusy = runState === "running" || runState === "paused";
  const selectedCount = Object.keys(selected).length;
  const estimated = useMemo(
    () => estimateMessages(selected, Number(durationSeconds) || 0),
    [selected, durationSeconds],
  );

  return (
    <div>
      {isBusy && (
        <div className="alert warn">
          <IconAlert />
          <span>
            Sebuah run sedang berjalan. Hentikan run tersebut dari <strong>Live Monitor</strong>{" "}
            sebelum memulai run baru.
          </span>
        </div>
      )}

      {error && (
        <div className="alert error">
          <IconAlert />
          <span>{error}</span>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>Parameter run</h2>
          <div className="row">
            <label className="file-button">
              <IconUpload /> Load config
              <input type="file" accept=".json" onChange={loadConfigFile} style={{ display: "none" }} />
            </label>
            <button onClick={downloadConfig}>
              <IconDownload /> Save config
            </button>
          </div>
        </div>
        <div className="card-body">
          <div
            className="grid"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}
          >
            <div className="field">
              <label>Nama run</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="mis. run-100-device"
              />
              <span className="field-hint">Opsional — dipakai di daftar Reports.</span>
            </div>
            <div className="field">
              <label>Durasi (detik)</label>
              <input
                type="number"
                min={1}
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(e.target.value)}
              />
              <span className="field-hint">≈ {duration(Number(durationSeconds) || 0)}</span>
            </div>
            <div className="field">
              <label>Ramp-up (detik)</label>
              <input
                type="number"
                min={0}
                value={rampUpSeconds}
                onChange={(e) => setRampUpSeconds(e.target.value)}
              />
              <span className="field-hint">Device dinyalakan bertahap.</span>
            </div>
            <div className="field">
              <label>Max in-flight / device</label>
              <input
                type="number"
                min={1}
                value={maxInFlight}
                onChange={(e) => setMaxInFlight(e.target.value)}
              />
              <span className="field-hint">Batas pesan menggantung bersamaan.</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>
            Pilih device
            <span className="count-pill">
              {selectedCount} / {devices.length}
            </span>
          </h2>
          <div className="row">
            {selectedCount > 0 && (
              <span className="badge info">≈ {num(estimated)} pesan total</span>
            )}
            <button className="ghost sm" onClick={selectAll} disabled={devices.length === 0}>
              <IconCheck /> Pilih semua
            </button>
            <button className="ghost sm" onClick={clearAll} disabled={selectedCount === 0}>
              <IconX /> Kosongkan
            </button>
          </div>
        </div>
        <div className="card-body">
          {devices.length === 0 ? (
            <EmptyState icon={IconCpu} title="Belum ada device">
              Tambahkan device di halaman <strong>Devices</strong> terlebih dahulu.
            </EmptyState>
          ) : (
            devices.map((device) => {
              const cfg = selected[device.id];
              const target = device.protocol === "mqtt" ? device.mqtt?.brokerUrl : device.http?.ingestUrl;
              return (
                <div key={device.id} className={`subcard ${cfg ? "selected" : ""}`}>
                  <label
                    className="row"
                    style={{ gap: 10, cursor: "pointer", flexWrap: "nowrap" }}
                  >
                    <input type="checkbox" checked={!!cfg} onChange={() => toggleDevice(device)} />
                    <strong style={{ fontSize: "0.87rem" }}>{device.label}</strong>
                    <span className={`badge proto ${device.protocol === "mqtt" ? "info" : "ok"}`}>
                      {device.protocol.toUpperCase()}
                    </span>
                    <span className="muted mono truncate" title={target}>
                      {target}
                    </span>
                  </label>

                  {cfg && (
                    <div className="grid" style={{ marginTop: 14, gap: 14 }}>
                      <RateEditor
                        rate={cfg.rate}
                        onChange={(rate) => updateDeviceConfig(device.id, { rate })}
                      />
                      <PayloadEditor
                        payload={cfg.payload}
                        randomize={cfg.randomize}
                        onChange={({ payload, randomize }) =>
                          updateDeviceConfig(device.id, { payload, randomize })
                        }
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="row between">
            <div className="muted">
              {selectedCount === 0
                ? "Pilih minimal satu device untuk memulai."
                : `${selectedCount} device · ${duration(Number(durationSeconds) || 0)} · estimasi ${num(estimated)} pesan`}
            </div>
            <button
              className="primary"
              disabled={starting || isBusy || selectedCount === 0}
              onClick={handleStart}
            >
              <IconPlay />
              {isBusy ? "Run sedang berjalan" : starting ? "Memulai…" : "Start Run"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
