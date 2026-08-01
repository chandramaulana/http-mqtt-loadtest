/** Shared Recharts styling so every chart in the app reads as one system. */

export const axisTick = { fill: "var(--text-muted)", fontSize: 11 };

export const gridProps = {
  stroke: "var(--gridline)",
  strokeDasharray: "3 3",
  vertical: false,
};

export const tooltipProps = {
  contentStyle: {
    background: "var(--surface-1)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    boxShadow: "0 4px 14px rgba(15, 23, 42, 0.1)",
    fontSize: 12,
    padding: "8px 10px",
  },
  labelStyle: { color: "var(--text-muted)", fontSize: 11, marginBottom: 4 },
  itemStyle: { padding: "1px 0" },
  cursor: { stroke: "var(--border-strong)", strokeWidth: 1 },
};

export const legendProps = {
  wrapperStyle: { fontSize: 12, paddingTop: 6 },
  iconType: "plainline",
  iconSize: 14,
};

export const axisLine = { stroke: "var(--border)" };

/** Timeline `t` is ms since run start — render as whole seconds. */
export const secondsTick = (t) => `${Math.round(t / 1000)}s`;
export const secondsLabel = (t) => `t = ${(t / 1000).toFixed(1)}s`;

export function ChartEmpty({ height = 240, message = "Menunggu data…" }) {
  return (
    <div
      style={{
        height,
        display: "grid",
        placeItems: "center",
        color: "var(--text-muted)",
        fontSize: "0.83rem",
        background: "var(--surface-2)",
        border: "1px dashed var(--border)",
        borderRadius: "var(--radius-sm)",
      }}
    >
      {message}
    </div>
  );
}
