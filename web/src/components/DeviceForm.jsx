import { useState } from "react";
import { IconAlert, IconCheck } from "./Icons.jsx";

const emptyForm = {
  label: "",
  protocol: "mqtt",
  tags: "",
  mqtt: { brokerUrl: "", username: "", password: "", topic: "", qos: 1 },
  http: { ingestUrl: "", accessKey: "" },
};

export function DeviceForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          label: initial.label,
          protocol: initial.protocol,
          tags: (initial.tags || []).join(", "),
          mqtt: initial.mqtt || emptyForm.mqtt,
          http: initial.http || emptyForm.http,
        }
      : emptyForm,
  );
  const [error, setError] = useState(null);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }
  function updateNested(section, field, value) {
    setForm((f) => ({ ...f, [section]: { ...f[section], [field]: value } }));
  }

  function submit(e) {
    e.preventDefault();
    setError(null);
    const body = {
      label: form.label,
      protocol: form.protocol,
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      mqtt:
        form.protocol === "mqtt"
          ? { ...form.mqtt, qos: Number(form.mqtt.qos) }
          : null,
      http: form.protocol === "http" ? form.http : null,
    };
    onSubmit(body).catch((err) => setError(err.message));
  }

  return (
    <form onSubmit={submit} className="grid" style={{ gap: 12 }}>
      <div className="field">
        <label>Label</label>
        <input value={form.label} onChange={(e) => update("label", e.target.value)} required />
      </div>

      <div className="field">
        <label>Protokol</label>
        <select value={form.protocol} onChange={(e) => update("protocol", e.target.value)}>
          <option value="mqtt">MQTT</option>
          <option value="http">HTTP</option>
        </select>
      </div>

      <div className="field">
        <label>Tags (pisah koma)</label>
        <input value={form.tags} onChange={(e) => update("tags", e.target.value)} />
      </div>

      {form.protocol === "mqtt" ? (
        <>
          <div className="field">
            <label>Broker URL</label>
            <input
              placeholder="mqtt://host:1883"
              value={form.mqtt.brokerUrl}
              onChange={(e) => updateNested("mqtt", "brokerUrl", e.target.value)}
              required
            />
          </div>
          <div className="row">
            <div className="field" style={{ flex: 1 }}>
              <label>Username</label>
              <input value={form.mqtt.username} onChange={(e) => updateNested("mqtt", "username", e.target.value)} required />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Password</label>
              <input
                type="password"
                value={form.mqtt.password}
                onChange={(e) => updateNested("mqtt", "password", e.target.value)}
                required
              />
            </div>
          </div>
          <div className="field">
            <label>Topic (Publish)</label>
            <input
              placeholder="v1/tenant/app/device/accessKey/publish"
              value={form.mqtt.topic}
              onChange={(e) => updateNested("mqtt", "topic", e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>QoS</label>
            <select value={form.mqtt.qos} onChange={(e) => updateNested("mqtt", "qos", e.target.value)}>
              <option value={0}>0</option>
              <option value={1}>1</option>
            </select>
          </div>
        </>
      ) : (
        <>
          <div className="field">
            <label>Ingest URL</label>
            <input
              placeholder="https://host/api/v1/ingest"
              value={form.http.ingestUrl}
              onChange={(e) => updateNested("http", "ingestUrl", e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Access Key</label>
            <input value={form.http.accessKey} onChange={(e) => updateNested("http", "accessKey", e.target.value)} required />
          </div>
        </>
      )}

      {error && (
        <div className="alert error" style={{ marginBottom: 0 }}>
          <IconAlert />
          <span>{error}</span>
        </div>
      )}

      <div className="row end" style={{ marginTop: 4 }}>
        <button type="button" onClick={onCancel}>
          Batal
        </button>
        <button type="submit" className="primary">
          <IconCheck /> Simpan
        </button>
      </div>
    </form>
  );
}
