import { Banknote, Receipt, TrendingUp, Users, Wallet } from 'lucide-react'
import { useRevenue } from '../api/admin'
import { MetricBar } from '../components/analytics/MetricBar'
import { DateRangePicker } from '../components/DateRangePicker'
import { PageHeader } from '../components/PageHeader'
import { RevenueChart } from '../components/RevenueChart'
import { Card, CardBody, CardHeader, InfoRow } from '../components/ui/Card'
import { StatCard } from '../components/ui/StatCard'
import { ErrorState, Skeleton } from '../components/ui/States'
import { formatNumber, formatPercent, formatVnd } from '../lib/format'
import { BILLING_CYCLE } from '../lib/labels'
import { useDateRange } from '../lib/useDateRange'

export default function RevenuePage() {
  const { range, setRange } = useDateRange()
  const q = useRevenue(range)
  const d = q.data
  const loading = q.isPending

  const header = (
    <PageHeader
      title="Doanh thu"
      description="Tính theo ngày thanh toán (giờ Việt Nam), chỉ các đơn đã thanh toán thành công."
      actions={<DateRangePicker value={range} onChange={setRange} />}
    />
  )

  if (q.error && !d) {
    return (
      <>
        {header}
        <Card>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </Card>
      </>
    )
  }

  const cycleTotal = d ? d.byCycle.reduce((s, c) => s + c.revenue, 0) : 0
  const ck = d?.checkout
  const created = ck?.created ?? 0
  const share = (n: number) => (created > 0 ? (n / created) * 100 : 0)
  const payingTotal = d ? d.newPayingUsers + d.renewalOrders : 0

  return (
    <>
      {header}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Doanh thu thành công"
          value={formatVnd(d?.revenue)}
          delta={d?.revenueChangePercent}
          hint={d && `Kỳ trước: ${formatVnd(d.previousRevenue)}`}
          icon={<TrendingUp className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Đơn đã thanh toán"
          value={formatNumber(d?.paidOrders)}
          hint={d && `Kỳ trước: ${formatNumber(d.previousPaidOrders)} đơn`}
          icon={<Receipt className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Người trả tiền"
          value={formatNumber(d?.payingUsers)}
          hint={d && `ARPPU: ${formatVnd(d.arppu)} (doanh thu / người trả tiền)`}
          icon={<Users className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Doanh thu ròng sau chi phí AI"
          value={formatVnd(d?.netRevenue)}
          hint={d && `Chi phí AI trong kỳ: ${formatVnd(d.aiCostVnd)}`}
          icon={<Wallet className="h-4 w-4" />}
          loading={loading}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Doanh thu theo ngày" description="Tổng giá các đơn đã thanh toán, theo ngày thanh toán" />
          <CardBody>
            {q.error ? (
              <ErrorState error={q.error} onRetry={() => q.refetch()} />
            ) : (
              <RevenueChart data={d?.daily} loading={loading} height={300} />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Dòng tiền thực"
            description="Tiền thực vào tài khoản ngân hàng (không tính giao dịch đã bỏ qua)"
          />
          <CardBody>
            {loading ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <>
                <dl className="divide-y divide-border">
                  <InfoRow label="Tiền đã nhận">
                    <span className="tabular font-mono">{formatVnd(d?.cashReceived)}</span>
                  </InfoRow>
                  <InfoRow label="Tiền đã hoàn">
                    <span className="tabular font-mono">{formatVnd(d?.cashRefunded)}</span>
                  </InfoRow>
                  <InfoRow label="Thực nhận ròng">
                    <span className="tabular font-mono font-semibold">{formatVnd(d?.cashNet)}</span>
                  </InfoRow>
                </dl>
                <p className="mt-3 flex gap-2 text-xs text-fg-subtle">
                  <Banknote className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>Có thể khác doanh thu vì khách chuyển dư, chuyển trùng hoặc giao dịch chưa khớp đơn.</span>
                </p>
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card>
          <CardHeader title="Theo chu kỳ gói" description="Số đơn và doanh thu theo gói Tháng/Năm" />
          <CardBody className="space-y-4">
            {loading ? (
              <Skeleton className="h-20 w-full" />
            ) : !d || cycleTotal === 0 ? (
              <p className="text-sm text-fg-subtle">Chưa có đơn thanh toán trong kỳ.</p>
            ) : (
              d.byCycle.map((c) => (
                <div key={c.cycle}>
                  <MetricBar
                    label={BILLING_CYCLE[c.cycle]}
                    labelWidth="w-14"
                    percent={(c.revenue / cycleTotal) * 100}
                    value={formatVnd(c.revenue)}
                  />
                  <p className="mt-1 pl-[68px] text-xs text-fg-subtle">
                    <span className="tabular">{formatNumber(c.orders)}</span> đơn ·{' '}
                    <span className="tabular">{formatPercent((c.revenue / cycleTotal) * 100)}</span> doanh thu
                  </p>
                </div>
              ))
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Phễu thanh toán"
            description={
              ck && ck.paidRate !== null
                ? `${formatNumber(ck.paid)}/${formatNumber(ck.created)} đơn đã thanh toán (${formatPercent(ck.paidRate)})`
                : 'Đơn tạo trong kỳ → đã thanh toán'
            }
          />
          <CardBody className="space-y-3">
            {loading ? (
              <Skeleton className="h-28 w-full" />
            ) : !ck || ck.created === 0 ? (
              <p className="text-sm text-fg-subtle">Chưa có đơn nào được tạo trong kỳ.</p>
            ) : (
              <>
                <MetricBar label="Đã tạo" percent={100} value={formatNumber(ck.created)} tone="neutral" />
                <MetricBar label="Đã thanh toán" percent={share(ck.paid)} value={formatNumber(ck.paid)} tone="success" />
                <MetricBar label="Hết hạn" percent={share(ck.expired)} value={formatNumber(ck.expired)} tone="warning" />
                <MetricBar label="Đã hủy" percent={share(ck.canceled)} value={formatNumber(ck.canceled)} tone="danger" />
                <MetricBar label="Đang chờ" percent={share(ck.pending)} value={formatNumber(ck.pending)} tone="primary" />
                <p className="text-xs text-fg-subtle">Tỉ lệ thanh toán = đã thanh toán / đã tạo.</p>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Người mới và gia hạn" description="Trong kỳ đang xem" />
          <CardBody className="space-y-3">
            {loading ? (
              <Skeleton className="h-20 w-full" />
            ) : !d || payingTotal === 0 ? (
              <p className="text-sm text-fg-subtle">Chưa có người trả tiền hoặc gia hạn trong kỳ.</p>
            ) : (
              <>
                <MetricBar
                  label="Mua lần đầu"
                  percent={(d.newPayingUsers / payingTotal) * 100}
                  value={formatNumber(d.newPayingUsers)}
                  tone="primary"
                />
                <MetricBar
                  label="Đơn gia hạn"
                  percent={(d.renewalOrders / payingTotal) * 100}
                  value={formatNumber(d.renewalOrders)}
                  tone="success"
                />
                <p className="text-xs text-fg-subtle">
                  Mua lần đầu: người trả tiền lần đầu tiên trong kỳ. Gia hạn: đơn của người đã từng trả tiền trước đó.
                </p>
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  )
}
