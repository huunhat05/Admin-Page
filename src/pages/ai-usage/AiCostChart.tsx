import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { axisProps, ChartTooltip, useChartColors } from '../../components/charts'
import { EmptyState, Skeleton } from '../../components/ui/States'
import { formatDate, formatDayShort, formatNumber, formatVnd, formatVndCompact } from '../../lib/format'

/** Chi phí AI theo ngày (cột, VND) + số lượt gọi (đường, trục phải). */
export function AiCostChart({
  data,
  loading,
  height = 260,
}: {
  data: { date: string; calls: number; costVnd: number }[] | undefined
  loading?: boolean
  height?: number
}) {
  const c = useChartColors()
  if (loading && !data) {
    return (
      <div style={{ height }}>
        <Skeleton className="h-full w-full" />
      </div>
    )
  }
  if (!data?.length || data.every((d) => d.calls === 0 && d.costVnd === 0)) {
    return <EmptyState title="Chưa có lượt gọi AI trong kỳ" />
  }
  // Dưới 4 điểm thì chart không có ý nghĩa: hiện số
  if (data.length < 4) {
    return (
      <ul className="divide-y divide-border text-sm">
        {data.map((d) => (
          <li key={d.date} className="flex justify-between gap-3 py-2">
            <span className="text-fg-muted">{formatDate(d.date)}</span>
            <span className="tabular text-fg">
              {formatVnd(d.costVnd)} · {formatNumber(d.calls)} lượt
            </span>
          </li>
        ))}
      </ul>
    )
  }

  const total = data.reduce((s, d) => s + d.costVnd, 0)
  return (
    <figure>
      <figcaption className="sr-only">
        Chi phí AI và số lượt gọi theo ngày từ {formatDate(data[0]?.date)} đến {formatDate(data[data.length - 1]?.date)}, tổng chi
        phí {formatVnd(total)}.
      </figcaption>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tickFormatter={formatDayShort} minTickGap={24} {...axisProps(c.axis)} />
            <YAxis yAxisId="cost" tickFormatter={(v: number) => formatVndCompact(v)} width={72} {...axisProps(c.axis)} />
            <YAxis yAxisId="calls" orientation="right" allowDecimals={false} width={40} {...axisProps(c.axis)} />
            <Tooltip
              cursor={{ fill: c.grid, fillOpacity: 0.4 }}
              content={
                <ChartTooltip
                  labelFormatter={formatDate}
                  valueFormatter={(v, name) => (name === 'Chi phí' ? formatVnd(v) : formatNumber(v))}
                />
              }
            />
            <Legend verticalAlign="top" align="right" height={28} wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="cost" dataKey="costVnd" name="Chi phí" fill={c.series[0]} radius={[4, 4, 0, 0]} />
            <Line
              yAxisId="calls"
              type="monotone"
              dataKey="calls"
              name="Số lượt"
              stroke={c.series[1]}
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
