import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  axisTick,
  axisLine,
  gridProps,
  tooltipProps,
  legendProps,
  secondsTick,
  secondsLabel,
  ChartEmpty,
} from "./chartTheme.jsx";

export function LatencyChart({ data, height = 240 }) {
  if (!data || data.length === 0) return <ChartEmpty height={height} />;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="t" tickFormatter={secondsTick} tick={axisTick} axisLine={axisLine} tickLine={false} />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={50} unit="ms" />
        <Tooltip
          {...tooltipProps}
          labelFormatter={secondsLabel}
          formatter={(value) => [`${Number(value).toFixed(1)} ms`]}
        />
        <Legend {...legendProps} />
        <Line type="monotone" dataKey="p50" name="p50" stroke="var(--series-1)" strokeWidth={2} dot={false} activeDot={{ r: 3 }} />
        <Line type="monotone" dataKey="p95" name="p95" stroke="var(--series-4)" strokeWidth={2} dot={false} activeDot={{ r: 3 }} />
        <Line type="monotone" dataKey="p99" name="p99" stroke="var(--series-2)" strokeWidth={2} dot={false} activeDot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
