import { Crown, Gift, Hourglass, Percent, Repeat, UserMinus, UserPlus, Wallet } from 'lucide-react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useExpiringSubscribers, useSubscribers } from '../api/admin'
import { DateRangePicker } from '../components/DateRangePicker'
import { PageHeader } from '../components/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Card, CardHeader } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { Pagination } from '../components/ui/Pagination'
import { Segmented } from '../components/ui/Tabs'
import { StatCard } from '../components/ui/StatCard'
import { ErrorState, EmptyState } from '../components/ui/States'
import { formatDateTime, formatNumber, formatPercent, formatRelative } from '../lib/format'
import type { ExpiringSubscriber } from '../lib/types'
import { useDateRange } from '../lib/useDateRange'

const DAY_OPTIONS = [3, 7, 14, 30] as const

function parseDays(raw: string | null): number {
  const n = Number(raw)
  return (DAY_OPTIONS as readonly number[]).includes(n) ? n : 7
}

export default function SubscribersPage() {
  const navigate = useNavigate()
  const { range, setRange } = useDateRange()
  const [params, setParams] = useSearchParams()
  const days = parseDays(params.get('days'))
  const page = Math.max(0, Number(params.get('page')) || 0)

  const stats = useSubscribers(range, days)
  const expiring = useExpiringSubscribers(days, page)
  const s = stats.data
  const loading = stats.isPending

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

  const columns: Column<ExpiringSubscriber>[] = [
    {
      key: 'user',
      header: 'Người dùng',
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-fg">{r.fullName || '—'}</p>
          <p className="truncate text-xs text-fg-subtle">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'expiresAt',
      header: 'Hết hạn',
      cell: (r) => (
        <div>
          <p className="tabular text-fg">{formatDateTime(r.expiresAt, 'vn')}</p>
          <p className="text-xs text-fg-subtle">{formatRelative(r.expiresAt, 'vn')}</p>
        </div>
      ),
    },
    {
      key: 'paying',
      header: 'Loại',
      cell: (r) => (r.paying ? <Badge tone="success">Trả tiền</Badge> : <Badge tone="info">Được tặng</Badge>),
    },
    {
      key: 'lastPaidAt',
      header: 'Thanh toán gần nhất',
      hideOnMobile: true,
      cell: (r) => <span className="tabular text-fg-muted">{formatDateTime(r.lastPaidAt, 'vn')}</span>,
    },
  ]

  const periodNote = 'Trong kỳ đang chọn'

  return (
    <>
      <PageHeader
        title="Gói Pro"
        description="Số liệu “hiện tại” là ảnh chụp lúc này; số liệu “trong kỳ” theo khoảng ngày đang chọn."
        actions={<DateRangePicker value={range} onChange={setRange} />}
      />

      {stats.error && !s ? (
        <Card>
          <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
        </Card>
      ) : (
        <>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Hiện tại</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Đang dùng Pro"
              value={formatNumber(s?.activePro)}
              hint={s && `${formatNumber(s.activePaying)} trả tiền · ${formatNumber(s.activeGifted)} được tặng`}
              icon={<Crown className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Pro được tặng"
              value={formatNumber(s?.activeGifted)}
              hint="Đang Pro nhưng chưa từng trả tiền (admin tặng)"
              icon={<Gift className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Từng trả tiền"
              value={formatNumber(s?.everPaid)}
              hint={s && `Trên ${formatNumber(s.activatedUsers)} người dùng đã kích hoạt`}
              icon={<Wallet className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Tỉ lệ chuyển đổi"
              value={formatPercent(s?.conversionRate)}
              hint="Từng trả tiền / người dùng đã kích hoạt"
              icon={<Percent className="h-4 w-4" />}
              loading={loading}
            />
          </div>

          <h2 className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-fg-subtle">{periodNote}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Người trả tiền mới"
              value={formatNumber(s?.newPayingUsers)}
              hint="Lần đầu tiên trả tiền trong kỳ"
              icon={<UserPlus className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Đơn gia hạn"
              value={formatNumber(s?.renewalOrders)}
              hint="Đơn của người đã từng trả tiền"
              icon={<Repeat className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Người rời đi"
              value={formatNumber(s?.churnedUsers)}
              hint="Pro hết hạn trong kỳ và chưa gia hạn"
              icon={<UserMinus className="h-4 w-4" />}
              loading={loading}
            />
          </div>
        </>
      )}

      <Card className="mt-5">
        <CardHeader
          title="Sắp hết hạn"
          description={
            s
              ? `${formatNumber(s.expiringSoon)} người hết hạn trong ${s.expiringWithinDays} ngày tới (hiện tại)`
              : 'Người dùng Pro sắp hết hạn, gần nhất trước'
          }
          actions={
            <Segmented
              label="Hết hạn trong"
              value={String(days)}
              onChange={(v) => update({ days: v, page: null })}
              options={DAY_OPTIONS.map((n) => ({ value: String(n), label: `${n} ngày` }))}
            />
          }
        />
        <DataTable
          columns={columns}
          rows={expiring.data?.content}
          rowKey={(r) => r.accountId}
          loading={expiring.isPending}
          error={expiring.error}
          onRetry={() => expiring.refetch()}
          onRowClick={(r) => navigate(`/users/${r.accountId}`)}
          rowLabel={(r) => `Xem chi tiết ${r.fullName || r.email}`}
          empty={
            <EmptyState
              icon={<Hourglass className="h-5 w-5" />}
              title={`Không có ai hết hạn trong ${days} ngày tới`}
              description="Thử chọn khoảng dài hơn."
            />
          }
        />
        {expiring.data && (
          <Pagination
            page={expiring.data.page}
            totalPages={expiring.data.totalPages}
            totalElements={expiring.data.totalElements}
            onChange={(p) => update({ page: p === 0 ? null : String(p) })}
          />
        )}
      </Card>
    </>
  )
}
