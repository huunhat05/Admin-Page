import { MessageSquareOff, Star, ThumbsDown, ThumbsUp } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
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
import { useReviewSummary, useReviews } from '../api/admin'
import { MetricBar } from '../components/analytics/MetricBar'
import { axisProps, ChartTooltip, useChartColors } from '../components/charts'
import { DateRangePicker } from '../components/DateRangePicker'
import { PageHeader } from '../components/PageHeader'
import { ReviewImages } from '../components/ReviewImages'
import { Badge } from '../components/ui/Badge'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { Checkbox } from '../components/ui/Field'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States'
import { StatCard } from '../components/ui/StatCard'
import { Segmented } from '../components/ui/Tabs'
import { formatDate, formatDateTime, formatDayShort, formatNumber, formatPercent } from '../lib/format'
import type { Review } from '../lib/types'
import { useDateRange } from '../lib/useDateRange'

const RATING_OPTIONS = [
  { value: '', label: 'Tất cả' },
  { value: '4,5', label: 'Tốt 4–5' },
  { value: '3', label: 'Trung bình 3' },
  { value: '1,2', label: 'Xấu 1–2' },
]

/** Hiển thị sao bằng icon, kèm text cho trình đọc màn hình. */
function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  const rounded = Math.round(value)
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${i <= rounded ? 'fill-warning text-warning' : 'text-border'}`}
          aria-hidden
        />
      ))}
    </span>
  )
}

function TrendChart({ data }: { data: { date: string; count: number; average: number | null }[] }) {
  const c = useChartColors()
  const total = data.reduce((s, d) => s + d.count, 0)
  return (
    <figure>
      <figcaption className="sr-only">
        Số đánh giá và điểm trung bình theo ngày từ {formatDate(data[0]?.date)} đến {formatDate(data[data.length - 1]?.date)},
        tổng {formatNumber(total)} lượt.
      </figcaption>
      <div style={{ height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tickFormatter={formatDayShort} minTickGap={24} {...axisProps(c.axis)} />
            <YAxis yAxisId="count" allowDecimals={false} width={32} {...axisProps(c.axis)} />
            <YAxis yAxisId="avg" orientation="right" domain={[1, 5]} width={28} {...axisProps(c.axis)} />
            <Tooltip
              cursor={{ fill: c.grid }}
              content={
                <ChartTooltip
                  labelFormatter={formatDate}
                  valueFormatter={(v, name) => (name === 'Điểm trung bình' ? v.toFixed(1) : formatNumber(v))}
                />
              }
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="count" dataKey="count" name="Số đánh giá" fill={c.series[0]} fillOpacity={0.45} radius={[3, 3, 0, 0]} />
            <Line
              yAxisId="avg"
              type="monotone"
              dataKey="average"
              name="Điểm trung bình"
              stroke={c.series[1]}
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

function ReviewRow({ r, onReload }: { r: Review; onReload: () => Promise<unknown> }) {
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stars value={r.rating} />
        <time className="tabular text-xs text-fg-subtle" dateTime={r.updatedAt}>
          {formatDateTime(r.updatedAt, 'utc')}
        </time>
      </div>
      {r.comment ? (
        <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-fg">{r.comment}</p>
      ) : (
        <p className="mt-1.5 text-sm text-fg-subtle">Không có bình luận</p>
      )}
      <ReviewImages images={r.images} onReload={onReload} className="mt-2" />
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <Link to={`/users/${r.accountId}`} className="font-medium text-primary hover:underline">
          {r.fullName || r.email || 'Người dùng'}
        </Link>
        {r.fullName && r.email && <span className="text-fg-subtle">{r.email}</span>}
        {r.platform && <Badge>{r.platform}</Badge>}
        {r.appVersion && <Badge>v{r.appVersion}</Badge>}
      </div>
    </li>
  )
}

export default function ReviewsPage() {
  const { range, setRange } = useDateRange()
  const [params, setParams] = useSearchParams()
  const rating = params.get('rating') ?? ''
  const withComment = params.get('withComment') === '1'
  const page = Math.max(0, Number(params.get('page')) || 0)

  const summary = useReviewSummary(range)
  const list = useReviews({ rating: rating || undefined, withComment, from: range.from, to: range.to, page })
  const s = summary.data
  const loading = summary.isPending

  const update = (patch: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(patch)) {
          if (v === null) p.delete(k)
          else p.set(k, v)
        }
        return p
      },
      { replace: true },
    )

  const dist = (star: number) => s?.overallDistribution[String(star)] ?? 0
  const maxDist = Math.max(1, ...[1, 2, 3, 4, 5].map(dist))

  return (
    <>
      <PageHeader
        title="Đánh giá"
        description="Mỗi người dùng có một đánh giá, cập nhật khi họ sửa lại. Thời gian hiển thị theo giờ Việt Nam."
        actions={<DateRangePicker value={range} onChange={setRange} />}
      />

      {summary.error && !s ? (
        <Card>
          <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <Card>
              <CardHeader title="Tổng thể" description="Toàn bộ đánh giá, không phụ thuộc kỳ" />
              <CardBody>
                {loading ? (
                  <Skeleton className="h-40 w-full" />
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="tabular font-mono text-4xl font-semibold text-fg">
                        {s?.overallAverage != null ? s.overallAverage.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) : '—'}
                      </span>
                      <div>
                        {s?.overallAverage != null && <Stars value={s.overallAverage} size="h-5 w-5" />}
                        <p className="mt-0.5 text-xs text-fg-subtle">
                          <span className="tabular">{formatNumber(s?.overallCount)}</span> lượt đánh giá
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 space-y-2">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const n = dist(star)
                        const pct = s && s.overallCount > 0 ? (n / s.overallCount) * 100 : 0
                        return (
                          <MetricBar
                            key={star}
                            label={
                              <span className="inline-flex items-center gap-1">
                                <span className="tabular">{star}</span>
                                <Star className="h-3.5 w-3.5 fill-warning text-warning" aria-hidden />
                                <span className="sr-only">sao</span>
                              </span>
                            }
                            labelWidth="w-10"
                            percent={(n / maxDist) * 100}
                            tone={star >= 4 ? 'success' : star === 3 ? 'warning' : 'danger'}
                            value={
                              <>
                                {formatNumber(n)} <span className="text-fg-subtle">({formatPercent(pct, 0)})</span>
                              </>
                            }
                          />
                        )
                      })}
                    </div>
                  </>
                )}
              </CardBody>
            </Card>

            <div className="flex flex-col gap-3 lg:col-span-2">
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <StatCard
                  label="Đánh giá trong kỳ"
                  value={formatNumber(s?.periodCount)}
                  hint="Số lượt đánh giá (cập nhật) trong kỳ"
                  icon={<Star className="h-4 w-4" />}
                  loading={loading}
                />
                <StatCard
                  label="Điểm TB trong kỳ"
                  value={s?.periodAverage != null ? s.periodAverage.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : '—'}
                  hint="Trên thang 5 sao"
                  icon={<Star className="h-4 w-4" />}
                  loading={loading}
                />
                <StatCard
                  label="Tích cực (4–5★)"
                  value={formatNumber(s?.periodPositive)}
                  hint={s && s.periodCount > 0 ? `${formatPercent((s.periodPositive / s.periodCount) * 100)} trong kỳ` : undefined}
                  icon={<ThumbsUp className="h-4 w-4" />}
                  loading={loading}
                />
                <StatCard
                  label="Tiêu cực (1–2★)"
                  value={formatNumber(s?.periodNegative)}
                  hint={s && s.periodCount > 0 ? `${formatPercent((s.periodNegative / s.periodCount) * 100)} trong kỳ` : undefined}
                  icon={<ThumbsDown className="h-4 w-4" />}
                  loading={loading}
                />
              </div>

              <Card className="flex-1">
                <CardHeader title="Xu hướng theo ngày" description="Số đánh giá và điểm trung bình mỗi ngày" />
                <CardBody>
                  {loading ? (
                    <Skeleton className="h-60 w-full" />
                  ) : !s || s.daily.length < 4 ? (
                    <p className="py-6 text-center text-sm text-fg-subtle">
                      Chưa đủ dữ liệu để vẽ biểu đồ (cần ít nhất 4 ngày). Tổng trong kỳ:{' '}
                      <span className="tabular font-medium text-fg">{formatNumber(s?.periodCount)}</span> lượt.
                    </p>
                  ) : (
                    <TrendChart data={s.daily} />
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        </>
      )}

      <Card className="mt-3">
        <CardHeader
          title="Danh sách đánh giá"
          description={`Cập nhật từ ${formatDate(range.from)} đến ${formatDate(range.to)}`}
          actions={
            <>
              <Checkbox
                label="Chỉ có bình luận"
                checked={withComment}
                onChange={(e) => update({ withComment: e.target.checked ? '1' : null, page: null })}
              />
              <Segmented
                label="Lọc theo số sao"
                value={RATING_OPTIONS.some((o) => o.value === rating) ? rating : ''}
                onChange={(v) => update({ rating: v || null, page: null })}
                options={RATING_OPTIONS}
              />
            </>
          }
        />
        {list.error ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isPending ? (
          <ul className="divide-y divide-border" aria-busy>
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="space-y-2 px-4 py-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-full max-w-md" />
                <Skeleton className="h-3 w-40" />
              </li>
            ))}
          </ul>
        ) : list.data.content.length === 0 ? (
          <EmptyState
            icon={<MessageSquareOff className="h-5 w-5" />}
            title="Không có đánh giá phù hợp"
            description="Thử bỏ bớt bộ lọc hoặc mở rộng khoảng thời gian."
          />
        ) : (
          <>
            <ul className={list.isPlaceholderData ? 'divide-y divide-border opacity-60' : 'divide-y divide-border'}>
              {list.data.content.map((r) => (
                <ReviewRow key={r.id} r={r} onReload={list.refetch} />
              ))}
            </ul>
            <Pagination
              page={list.data.page}
              totalPages={list.data.totalPages}
              totalElements={list.data.totalElements}
              onChange={(p) => update({ page: p === 0 ? null : String(p) })}
            />
          </>
        )}
      </Card>
    </>
  )
}
