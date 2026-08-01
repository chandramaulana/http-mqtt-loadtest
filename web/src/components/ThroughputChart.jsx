import {
  AreaChart,
  Area,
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

export function ThroughputChart({ data, height = 240 }) {
  if (!data || data.length === 0) return <ChartEmpty height={height} />;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="grad-ok" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--series-1)" stopOpacity={0.22} />
            <stop offset="100%" stopColor="var(--series-1)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="grad-failed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--series-2)" stopOpacity={0.22} />
            <stop offset="100%" stopColor="var(--series-2)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="t" tickFormatter={secondsTick} tick={axisTick} axisLine={axisLine} tickLine={false} />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
        <Tooltip {...tooltipProps} labelFormatter={secondsLabel} />
        <Legend {...legendProps} />
        <Area
          type="monotone"
          dataKey="ok"
          name="Sukses"
          stroke="var(--series-1)"
          strokeWidth={2}
          fill="url(#grad-ok)"
          dot={false}
          activeDot={{ r: 3 }}
        />
        <Area
          type="monotone"
          dataKey="failed"
          name="Gagal"
          stroke="var(--series-2)"
          strokeWidth={2}
          fill="url(#grad-failed)"
          dot={false}
          activeDot={{ r: 3 }}
        />
        <Line
          type="monotone"
          dataKey="msgPerSec"
          name="msg/s"
          stroke="var(--series-3)"
          strokeWidth={2}
          strokeDasharray="4 3"
          dot={false}
          activeDot={{ r: 3 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
