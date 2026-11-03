import { AlertTriangle, ArrowRight, CircleCheck, Crown, Star, TrendingUp, UserPlus, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useOverview, useRevenue } from '../api/admin'
import { PageHeader } from '../components/PageHeader'
import { RevenueChart } from '../components/RevenueChart'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { StatCard } from '../components/ui/StatCard'
import { ErrorState } from '../components/ui/States'
import { formatDate, formatNumber, formatVnd } from '../lib/format'
import { presetRange } from '../lib/useDateRange'

const LAST_30_DAYS = presetRange('30d')

/** Thẻ cảnh báo cần admin làm gì đó — chỉ hiện khi có việc. */
function ActionItem({
  to,
  tone,
  title,
  description,
}: {
  to: string
  tone: 'danger' | 'warning'
  title: string
  description: string
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors duration-150 hover:bg-muted"
    >
      <span
        className={
          tone === 'danger'
            ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger'
            : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning'
        }
        aria-hidden
      >
        <AlertTriangle className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-fg">{title}</span>
        <span className="block text-xs text-fg-subtle">{description}</span>
      </span>
      <ArrowRight className="h-4 w-4 text-fg-subtle transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
    </Link>
  )
}

export default function OverviewPage() {
  const overview = useOverview()
  const revenue = useRevenue(LAST_30_DAYS)
  const o = overview.data
  const loading = overview.isPending

  if (overview.error) {
    return (
      <>
        <PageHeader title="Tổng quan" />
        <Card>
          <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
        </Card>
      </>
    )
  }

  const actions = o
    ? [
        o.reconciliationCount > 0 && {
          to: '/payments',
          tone: 'danger' as const,
          title: `${formatNumber(o.reconciliationCount)} giao dịch cần đối soát`,
          description: `Tổng ${formatVnd(o.reconciliationAmount)} đang treo, chưa gán đơn hoặc chưa hoàn tiền.`,
        },
        o.negativeReviewsLast7Days > 0 && {
          to: '/reviews?rating=1,2',
          tone: 'warning' as const,
          title: `${formatNumber(o.negativeReviewsLast7Days)} đánh giá 1–2 sao trong 7 ngày`,
          description: 'Xem góp ý để xử lý sớm.',
        },
      ].filter(Boolean)
    : []

  return (
    <>
      <PageHeader title="Tổng quan" description={o ? `Số liệu hôm nay, ${formatDate(o.today)} (giờ Việt Nam)` : undefined} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Doanh thu hôm nay"
          value={formatVnd(o?.revenueToday)}
          icon={<TrendingUp className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Doanh thu tháng này"
          value={formatVnd(o?.revenueThisMonth)}
          hint={o && `${formatNumber(o.paidOrdersThisMonth)} đơn đã thanh toán`}
          icon={<TrendingUp className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Đang dùng Pro"
          value={formatNumber(o?.activePro)}
          hint={o && `${formatNumber(o.activePaying)} trả tiền · ${formatNumber(o.activePro - o.activePaying)} được tặng`}
          icon={<Crown className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Người dùng hoạt động (24h)"
          value={formatNumber(o?.dau)}
          hint={o && `${formatNumber(o.newUsersToday)} người mới hôm nay`}
          icon={<Users className="h-4 w-4" />}
          loading={loading}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Doanh thu 30 ngày gần nhất"
            description="Tổng giá các đơn đã thanh toán, theo ngày thanh toán"
            actions={
              <Link to="/revenue" className="text-sm font-medium text-primary hover:underline">
                Xem chi tiết
              </Link>
            }
          />
          <CardBody>
            {revenue.error ? (
              <ErrorState error={revenue.error} onRetry={() => revenue.refetch()} />
            ) : (
              <RevenueChart data={revenue.data?.daily} loading={revenue.isPending} height={260} />
            )}
          </CardBody>
        </Card>

        <div className="flex flex-col gap-3">
          <Card>
            <CardHeader title="Cần xử lý" />
            <CardBody className="space-y-2">
              {loading ? (
                <p className="text-sm text-fg-subtle">Đang kiểm tra…</p>
              ) : actions.length ? (
                actions.map((a) => a && <ActionItem key={a.to} {...a} />)
              ) : (
                <p className="text-sm text-fg-subtle">Không có việc tồn đọng.</p>
              )}
            </CardBody>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label="Đơn thành công"
              value={formatNumber(o?.paidOrdersToday)}
              hint={o && `Hôm nay · ${formatNumber(o.paidOrdersThisMonth)} đơn tháng này`}
              icon={<CircleCheck className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Đánh giá TB"
              value={o?.reviewAverage != null ? `${o.reviewAverage.toFixed(1)}★` : '—'}
              hint={o && `${formatNumber(o.reviewCount)} lượt đánh giá`}
              icon={<Star className="h-4 w-4" />}
              loading={loading}
            />
          </div>
          <Link
            to="/users"
            className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-fg transition-colors duration-150 hover:bg-muted"
          >
            <span className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-primary" aria-hidden />
              Quản lý người dùng
            </span>
            <ArrowRight className="h-4 w-4 text-fg-subtle" aria-hidden />
          </Link>
        </div>
      </div>
    </>
  )
}
