import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axisProps, ChartTooltip, useChartColors } from '../charts'
import { EmptyState, Skeleton } from '../ui/States'
import { formatDate, formatDayShort, formatNumber } from '../../lib/format'

/** Người dùng mới + người dùng hoạt động theo ngày (2 đường, có legend). */
export function UserGrowthChart({
  data,
  loading,
  height = 260,
}: {
  data: { date: string; newUsers: number; activeUsers: number }[] | undefined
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
  if (!data?.length) return <EmptyState title="Chưa có dữ liệu trong kỳ" />

  const totalNew = data.reduce((s, d) => s + d.newUsers, 0)
  return (
    <figure>
      <figcaption className="sr-only">
        Người dùng mới và người dùng hoạt động theo ngày từ {formatDate(data[0]?.date)} đến{' '}
        {formatDate(data[data.length - 1]?.date)}; tổng {formatNumber(totalNew)} người dùng mới.
      </figcaption>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tickFormatter={formatDayShort} minTickGap={24} {...axisProps(c.axis)} />
            <YAxis allowDecimals={false} width={40} {...axisProps(c.axis)} />
            <Tooltip
              cursor={{ stroke: c.grid }}
              content={<ChartTooltip labelFormatter={formatDate} valueFormatter={(v) => formatNumber(v)} />}
            />
            <Legend verticalAlign="top" align="right" height={28} iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
            <Line
              type="monotone"
              dataKey="newUsers"
              name="Người dùng mới"
              stroke={c.series[0]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="activeUsers"
              name="Người dùng hoạt động"
              stroke={c.series[1]}
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
