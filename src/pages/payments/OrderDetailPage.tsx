import { Link, useParams } from 'react-router-dom'
import { useOrderDetail } from '../../api/admin'
import { PageHeader } from '../../components/PageHeader'
import { OrderStatusBadge } from '../../components/payments/PaymentBadges'
import { TransactionsTable } from '../../components/payments/TransactionsTable'
import { Card, CardBody, CardHeader, InfoRow } from '../../components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { formatDateTime, formatNumber, formatVnd } from '../../lib/format'
import { BILLING_CYCLE } from '../../lib/labels'

const BACK = '/payments?tab=orders'

export default function OrderDetailPage() {
  const { orderCode } = useParams()
  const query = useOrderDetail(orderCode)
  const detail = query.data

  if (query.error) {
    return (
      <>
        <PageHeader title="Chi tiết đơn hàng" backTo={BACK} backLabel="Danh sách đơn hàng" />
        <Card>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Card>
      </>
    )
  }

  if (!detail) {
    return (
      <>
        <PageHeader title="Chi tiết đơn hàng" backTo={BACK} backLabel="Danh sách đơn hàng" />
        <div className="space-y-3" role="status" aria-label="Đang tải">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </>
    )
  }

  const { order, transactions } = detail

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{order.orderCode}</span>
            <OrderStatusBadge status={order.status} />
          </span>
        }
        description={`${BILLING_CYCLE[order.cycle]} · ${formatNumber(order.days)} ngày Pro`}
        backTo={BACK}
        backLabel="Danh sách đơn hàng"
      />

      <div className="space-y-3">
        <Card>
          <CardHeader title="Thông tin đơn" />
          <CardBody>
            <dl className="divide-y divide-border">
              <InfoRow label="Người dùng">
                <Link to={`/users/${order.accountId}`} className="text-primary hover:underline">
                  {order.fullName}
                </Link>
                <span className="block break-all text-xs text-fg-subtle">{order.email}</span>
              </InfoRow>
              <InfoRow label="Số tiền">
                <span className="tabular font-medium">{formatVnd(order.amount)}</span>
              </InfoRow>
              <InfoRow label="Gói">{BILLING_CYCLE[order.cycle]}</InfoRow>
              <InfoRow label="Số ngày Pro">
                <span className="tabular">{formatNumber(order.days)}</span>
              </InfoRow>
              <InfoRow label="Tạo lúc">
                <span className="tabular">{formatDateTime(order.createdAt, 'utc')}</span>
              </InfoRow>
              <InfoRow label="Hết hạn thanh toán">
                <span className="tabular">{formatDateTime(order.expiresAt, 'vn')}</span>
              </InfoRow>
              <InfoRow label="Thanh toán lúc">
                <span className="tabular">{formatDateTime(order.paidAt, 'vn')}</span>
              </InfoRow>
              {order.canceledAt && (
                <InfoRow label="Hủy lúc">
                  <span className="tabular">{formatDateTime(order.canceledAt, 'vn')}</span>
                </InfoRow>
              )}
              <InfoRow label="SePay ID">
                <span className="tabular font-mono text-xs">{order.sepayTransactionId ?? '—'}</span>
              </InfoRow>
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Giao dịch liên quan" description="Mọi giao dịch ngân hàng đã gán cho đơn này" />
          <TransactionsTable
            rows={transactions}
            empty={<EmptyState title="Chưa có giao dịch" description="Chưa nhận được khoản chuyển nào cho đơn này." />}
          />
        </Card>
      </div>
    </>
  )
}
