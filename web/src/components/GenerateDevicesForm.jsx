import { useState } from "react";
import { IconAlert, IconLayers, IconInfo } from "./Icons.jsx";

const templatePlaceholder = `{
  "protocol": "http",
  "http": { "ingestUrl": "https://host/api/v1/ingest", "accessKey": "ACCESS_KEY" }
}`;

export function GenerateDevicesForm({ onGenerate, onCancel }) {
  const [templateText, setTemplateText] = useState(templatePlaceholder);
  const [count, setCount] = useState(10);
  const [labelPrefix, setLabelPrefix] = useState("gen");
  const [error, setError] = useState(null);

  function submit(e) {
    e.preventDefault();
    setError(null);
    let template;
    try {
      template = JSON.parse(templateText);
    } catch {
      setError("Template bukan JSON valid");
      return;
    }
    onGenerate({ template, count: Number(count), labelPrefix }).catch((err) => setError(err.message));
  }

  return (
    <form onSubmit={submit} className="grid" style={{ gap: 12 }}>
      <div className="alert info" style={{ marginBottom: 0 }}>
        <IconInfo />
        <span>
          Mode <strong>replicate</strong>: satu template kredensial diduplikasi sejumlah{" "}
          <code>count</code>. Cocok untuk stress-test satu endpoint HTTP. Untuk device yang
          benar-benar berbeda, tambahkan satu per satu atau gunakan{" "}
          <code>npm run gen -- --credentials export.json</code> di CLI.
        </span>
      </div>
      <div className="field">
        <label>Template device (JSON)</label>
        <textarea rows={8} value={templateText} onChange={(e) => setTemplateText(e.target.value)} />
      </div>
      <div className="row">
        <div className="field">
          <label>Jumlah</label>
          <input type="number" min={1} max={5000} value={count} onChange={(e) => setCount(e.target.value)} />
        </div>
        <div className="field">
          <label>Label prefix</label>
          <input value={labelPrefix} onChange={(e) => setLabelPrefix(e.target.value)} />
        </div>
      </div>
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
          <IconLayers /> Generate
        </button>
      </div>
    </form>
  );
}
