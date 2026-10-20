import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate, formatDayShort, formatVnd, formatVndCompact } from '../lib/format'
import { axisProps, ChartTooltip, useChartColors } from './charts'
import { EmptyState, Skeleton } from './ui/States'

/** Doanh thu theo ngày (area chart). Dùng ở Tổng quan và trang Doanh thu. */
export function RevenueChart({
  data,
  loading,
  height = 280,
}: {
  data: { date: string; revenue: number; orders: number }[] | undefined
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
  if (!data?.length || data.every((d) => d.revenue === 0)) {
    return <EmptyState title="Chưa có doanh thu trong kỳ" />
  }

  const total = data.reduce((s, d) => s + d.revenue, 0)
  return (
    <figure>
      <figcaption className="sr-only">
        Doanh thu từ {formatDate(data[0].date)} đến {formatDate(data[data.length - 1].date)}, tổng {formatVnd(total)}.
      </figcaption>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c.primary} stopOpacity={0.28} />
                <stop offset="100%" stopColor={c.primary} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tickFormatter={formatDayShort} minTickGap={24} {...axisProps(c.axis)} />
            <YAxis tickFormatter={(v: number) => formatVndCompact(v)} width={72} {...axisProps(c.axis)} />
            <Tooltip
              cursor={{ stroke: c.grid }}
              content={
                <ChartTooltip
                  labelFormatter={formatDate}
                  valueFormatter={(v, name) => (name === 'Doanh thu' ? formatVnd(v) : v)}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="revenue"
              name="Doanh thu"
              stroke={c.primary}
              strokeWidth={2}
              fill="url(#revFill)"
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
