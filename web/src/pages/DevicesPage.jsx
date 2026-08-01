import { useEffect, useState, useCallback, useMemo } from "react";
import { api } from "../api/http.js";
import { DeviceTable } from "../components/DeviceTable.jsx";
import { DeviceForm } from "../components/DeviceForm.jsx";
import { GenerateDevicesForm } from "../components/GenerateDevicesForm.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import { IconPlus, IconLayers, IconAlert, IconX, IconCpu, IconRefresh } from "../components/Icons.jsx";

export function DevicesPage() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null=closed, {}=new, device=edit
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [protocolFilter, setProtocolFilter] = useState("all");

  const refresh = useCallback(() => {
    setLoading(true);
    return api
      .listDevices()
      .then((data) => setDevices(data.devices))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleSubmit(body) {
    if (editing && editing.id) {
      await api.updateDevice(editing.id, body);
    } else {
      await api.createDevice(body);
    }
    setEditing(null);
    await refresh();
  }

  async function handleDelete(device) {
    if (!window.confirm(`Hapus device "${device.label}"?`)) return;
    await api.deleteDevice(device.id);
    await refresh();
  }

  async function handleGenerate(body) {
    await api.generateDevices(body);
    setGenerating(false);
    await refresh();
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices.filter((d) => {
      if (protocolFilter !== "all" && d.protocol !== protocolFilter) return false;
      if (!q) return true;
      const target = d.protocol === "mqtt" ? d.mqtt?.brokerUrl : d.http?.ingestUrl;
      return (
        d.label?.toLowerCase().includes(q) ||
        target?.toLowerCase().includes(q) ||
        (d.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [devices, query, protocolFilter]);

  const mqttCount = devices.filter((d) => d.protocol === "mqtt").length;

  return (
    <div>
      {error && (
        <div className="alert error">
          <IconAlert />
          <span>{error}</span>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>
            Daftar device
            <span className="count-pill">
              {filtered.length === devices.length
                ? devices.length
                : `${filtered.length} / ${devices.length}`}
            </span>
          </h2>
          <div className="row">
            <button className="ghost sm" onClick={refresh} title="Muat ulang">
              <IconRefresh /> Refresh
            </button>
            <button onClick={() => setGenerating(true)}>
              <IconLayers /> Generate banyak
            </button>
            <button className="primary" onClick={() => setEditing({})}>
              <IconPlus /> Tambah device
            </button>
          </div>
        </div>

        {devices.length > 0 && (
          <div className="card-body tight" style={{ borderBottom: "1px solid var(--border)" }}>
            <div className="row">
              <div className="field" style={{ flex: 1, minWidth: 200 }}>
                <input
                  placeholder="Cari label, endpoint, atau tag…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="field" style={{ width: 150 }}>
                <select value={protocolFilter} onChange={(e) => setProtocolFilter(e.target.value)}>
                  <option value="all">Semua protokol ({devices.length})</option>
                  <option value="mqtt">MQTT ({mqttCount})</option>
                  <option value="http">HTTP ({devices.length - mqttCount})</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="card-body flush">
          {loading ? (
            <div className="card-body">
              <div className="skeleton" style={{ marginBottom: 10 }} />
              <div className="skeleton" style={{ marginBottom: 10, width: "85%" }} />
              <div className="skeleton" style={{ width: "60%" }} />
            </div>
          ) : devices.length === 0 ? (
            <EmptyState icon={IconCpu} title="Belum ada device">
              Tambahkan device satu per satu, atau generate banyak sekaligus dari satu template
              kredensial.
            </EmptyState>
          ) : filtered.length === 0 ? (
            <EmptyState title="Tidak ada device yang cocok">
              Ubah kata kunci pencarian atau filter protokol.
            </EmptyState>
          ) : (
            <DeviceTable devices={filtered} onEdit={setEditing} onDelete={handleDelete} />
          )}
        </div>
      </div>

      {editing !== null && (
        <Modal
          title={editing.id ? "Edit device" : "Tambah device"}
          onClose={() => setEditing(null)}
        >
          <DeviceForm
            initial={editing.id ? editing : null}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {generating && (
        <Modal title="Generate devices" onClose={() => setGenerating(false)}>
          <GenerateDevicesForm onGenerate={handleGenerate} onCancel={() => setGenerating(false)} />
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup">
            <IconX />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
