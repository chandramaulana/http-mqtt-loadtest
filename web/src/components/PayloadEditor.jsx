import { useState } from "react";

export function PayloadEditor({ payload, randomize, onChange }) {
  const [text, setText] = useState(() => JSON.stringify({ payload, randomize }, null, 2));
  const [error, setError] = useState(null);

  function handleBlur() {
    try {
      const parsed = JSON.parse(text);
      setError(null);
      onChange({ payload: parsed.payload || {}, randomize: parsed.randomize || {} });
    } catch {
      setError("JSON tidak valid");
    }
  }

  return (
    <div className="field">
      <label>Payload + randomize (JSON)</label>
      <textarea
        rows={10}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={handleBlur}
      />
      {error && <span className="badge error">{error}</span>}
      <span className="field-hint">
        Bentuk:{" "}
        <code>
          {`{"payload": {"temperature": 25.5}, "randomize": {"temperature": {"min":20,"max":35,"decimals":1}}}`}
        </code>
      </span>
    </div>
  );
}
