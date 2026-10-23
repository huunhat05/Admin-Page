import { useMemo } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { addDays, formatDate, formatDayShort, formatNumber } from '../../lib/format'
import { CAMPAIGN_PLATFORM, CAMPAIGN_PLATFORMS } from '../../lib/labels'
import type { CampaignDaily, CampaignPlatform } from '../../lib/types'
import { axisProps, ChartTooltip, useChartColors } from '../charts'
import { Card, CardBody, CardHeader } from '../ui/Card'
import { Skeleton } from '../ui/States'

const MAX_DAYS = 400

/** Nền tảng thứ 6 trở đi dùng lại màu nên đổi kiểu nét để vẫn phân biệt được khi nhìn không màu. */
const DASH = [undefined, undefined, undefined, undefined, undefined, '6 3', '2 3'] as const

/** Click theo ngày, mỗi nền tảng một đường. */
export function CampaignDailyChart({ daily, loading }: { daily: CampaignDaily[] | undefined; loading?: boolean }) {
  const c = useChartColors()

  const { data, totals } = useMemo(() => {
    const byDate = new Map((daily ?? []).map((d) => [d.date, d.byPlatform]))
    const totals = Object.fromEntries(CAMPAIGN_PLATFORMS.map((p) => [p, 0])) as Record<CampaignPlatform, number>
    const dates = [...byDate.keys()].sort()
    const rows: Record<string, number | string>[] = []
    // Điền 0 cho ngày không có click để đường không nối ngang qua khoảng trống
    for (let d = dates[0], n = 0; d && d <= dates[dates.length - 1]! && n < MAX_DAYS; d = addDays(d, 1), n++) {
      const row: Record<string, number | string> = { date: d }
      for (const p of CAMPAIGN_PLATFORMS) {
        const v = byDate.get(d)?.[p] ?? 0
        row[p] = v
        totals[p] += v
      }
      rows.push(row)
    }
    return { data: rows, totals }
  }, [daily])

  const active = CAMPAIGN_PLATFORMS.filter((p) => totals[p] > 0)
  const total = active.reduce((s, p) => s + totals[p], 0)
  const colorOf = (p: CampaignPlatform) => c.series[CAMPAIGN_PLATFORMS.indexOf(p) % c.series.length]

  return (
    <Card>
      <CardHeader title="Click theo ngày" description="Lượt click hợp lệ mỗi ngày (giờ Việt Nam), theo nền tảng" />
      <CardBody>
        {loading || !daily ? (
          <Skeleton className="h-60 w-full" />
        ) : (daily.length ?? 0) < 4 ? (
          <div className="py-4 text-center text-sm text-fg-subtle">
            <p>
              Chưa đủ dữ liệu để vẽ biểu đồ (cần ít nhất 4 ngày có click). Tổng trong kỳ:{' '}
              <span className="tabular font-medium text-fg">{formatNumber(total)}</span> click.
            </p>
            {active.length > 0 && (
              <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
                {active.map((p) => (
                  <li key={p}>
                    {CAMPAIGN_PLATFORM[p].label}: <span className="tabular font-medium text-fg">{formatNumber(totals[p])}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <figure>
            <figcaption className="sr-only">
              Click theo ngày từ {formatDate(data[0]?.date as string)} đến {formatDate(data[data.length - 1]?.date as string)}, tổng{' '}
              {formatNumber(total)} click.{' '}
              {active.map((p) => `${CAMPAIGN_PLATFORM[p].label}: ${formatNumber(totals[p])}`).join(', ')}.
            </figcaption>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={formatDayShort} minTickGap={24} {...axisProps(c.axis)} />
                  <YAxis allowDecimals={false} width={36} {...axisProps(c.axis)} />
                  <Tooltip
                    cursor={{ stroke: c.grid }}
                    content={<ChartTooltip labelFormatter={formatDate} valueFormatter={(v) => formatNumber(v)} />}
                  />
                  {active.map((p) => (
                    <Line
                      key={p}
                      type="monotone"
                      dataKey={p}
                      name={CAMPAIGN_PLATFORM[p].label}
                      stroke={colorOf(p)}
                      strokeWidth={2}
                      strokeDasharray={DASH[CAMPAIGN_PLATFORMS.indexOf(p)]}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            {/* Chú giải tự dựng: có tổng số từng nền tảng và mẫu nét, đọc được không cần màu */}
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-fg-muted" aria-hidden>
              {active.map((p) => (
                <li key={p} className="inline-flex items-center gap-1.5">
                  <svg width="22" height="6" aria-hidden>
                    <line
                      x1="0"
                      y1="3"
                      x2="22"
                      y2="3"
                      stroke={colorOf(p)}
                      strokeWidth="2"
                      strokeDasharray={DASH[CAMPAIGN_PLATFORMS.indexOf(p)]}
                    />
                  </svg>
                  <span>{CAMPAIGN_PLATFORM[p].label}</span>
                  <span className="tabular text-fg-subtle">{formatNumber(totals[p])}</span>
                </li>
              ))}
            </ul>
          </figure>
        )}
      </CardBody>
    </Card>
  )
}
