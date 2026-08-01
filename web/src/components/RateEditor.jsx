export function RateEditor({ rate, onChange }) {
  const mode = rate.messagesPerSecond !== undefined ? "mps" : "interval";

  function setMode(newMode) {
    if (newMode === "mps") onChange({ messagesPerSecond: 1, jitterPct: rate.jitterPct || 0 });
    else onChange({ intervalSeconds: 10, jitterPct: rate.jitterPct || 0 });
  }

  return (
    <div className="row" style={{ alignItems: "flex-start" }}>
      <div className="field" style={{ width: 170 }}>
        <label>Mode rate</label>
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="mps">Pesan / detik</option>
          <option value="interval">Interval (detik)</option>
        </select>
      </div>
      {mode === "mps" ? (
        <div className="field">
          <label>Pesan/detik</label>
          <input
            type="number"
            min={0.1}
            step={0.1}
            value={rate.messagesPerSecond}
            onChange={(e) => onChange({ ...rate, messagesPerSecond: Number(e.target.value) })}
          />
        </div>
      ) : (
        <div className="field">
          <label>Interval (detik)</label>
          <input
            type="number"
            min={0.1}
            step={0.1}
            value={rate.intervalSeconds}
            onChange={(e) => onChange({ ...rate, intervalSeconds: Number(e.target.value) })}
          />
        </div>
      )}
      <div className="field" style={{ width: 150 }}>
        <label>Jitter (%)</label>
        <input
          type="number"
          min={0}
          max={100}
          value={rate.jitterPct || 0}
          onChange={(e) => onChange({ ...rate, jitterPct: Number(e.target.value) })}
        />
        <span className="field-hint">Variasi acak antar-kirim.</span>
      </div>
    </div>
  );
}
