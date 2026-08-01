/**
 * Single KPI tile.
 *
 * @param tone   CSS color for the value + left accent bar (omit for neutral)
 * @param unit   small suffix rendered next to the value ("ms", "/s", …)
 * @param hint   one-line context under the value
 * @param icon   optional icon component rendered beside the label
 */
export function StatTile({ label, value, tone, unit, hint, icon: Icon }) {
  return (
    <div className="stat-tile">
      {tone && <span className="stat-tile-accent" style={{ background: tone }} />}
      <div className="stat-tile-head">
        {Icon && (
          <span style={{ color: tone || "var(--text-muted)", display: "grid", placeItems: "center" }}>
            <Icon style={{ width: 14, height: 14 }} />
          </span>
        )}
        <div className="label">{label}</div>
      </div>
      <div className="value" style={tone ? { color: tone } : undefined}>
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}
