import { Link, useParams } from 'react-router-dom'
import { useTransactionDetail } from '../../api/admin'
import { PageHeader } from '../../components/PageHeader'
import { ResolutionBadge, TransactionStatusBadge } from '../../components/payments/PaymentBadges'
import { TransactionActions } from '../../components/payments/TransactionActions'
import { Card, CardBody, CardHeader, InfoRow } from '../../components/ui/Card'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { formatDateTime, formatVnd } from '../../lib/format'
import { TRANSACTION_STATUS_HINT } from '../../lib/labels'

function prettyJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2)
  } catch {
    return raw
  }
}

const linkCls = 'text-primary hover:underline'

export default function TransactionDetailPage() {
  const { id } = useParams()
  const query = useTransactionDetail(id)
  const tx = query.data

  if (query.error) {
    return (
      <>
        <PageHeader title="Chi tiết giao dịch" backTo="/payments" backLabel="Đối soát thanh toán" />
        <Card>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Card>
      </>
    )
  }

  if (!tx) {
    return (
      <>
        <PageHeader title="Chi tiết giao dịch" backTo="/payments" backLabel="Đối soát thanh toán" />
        <div className="space-y-3" role="status" aria-label="Đang tải">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      </>
    )
  }

  const hint = tx.needsAction ? TRANSACTION_STATUS_HINT[tx.status] : undefined
  const overAmount = tx.status === 'OVERPAID' && tx.orderAmount !== null ? tx.amount - tx.orderAmount : null

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="tabular">{formatVnd(tx.amount)}</span>
            <TransactionStatusBadge status={tx.status} />
            {tx.resolution && <ResolutionBadge resolution={tx.resolution} />}
          </span>
        }
        description={`Giao dịch ngân hàng #${tx.sepayId}`}
        backTo="/payments"
        backLabel="Đối soát thanh toán"
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {tx.needsAction && (
            <Card>
              <CardHeader title="Cần xử lý" />
              <CardBody className="space-y-4">
                {hint && (
                  <div role="note" className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
                    {hint}
                    {overAmount !== null && overAmount > 0 && (
                      <span className="tabular mt-1 block font-medium">Số tiền dư cần hoàn: {formatVnd(overAmount)}</span>
                    )}
                  </div>
                )}
                <TransactionActions tx={tx} />
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title="Thông tin giao dịch" />
            <CardBody>
              <dl className="divide-y divide-border">
                <InfoRow label="Số tiền">
                  <span className="tabular font-medium">{formatVnd(tx.amount)}</span>
                </InfoRow>
                <InfoRow label="Trạng thái">
                  <TransactionStatusBadge status={tx.status} />
                </InfoRow>
                <InfoRow label="Thời gian giao dịch">
                  <span className="tabular">{formatDateTime(tx.transactionDate, 'vn')}</span>
                </InfoRow>
                <InfoRow label="Nhận webhook lúc">
                  <span className="tabular">{formatDateTime(tx.createdAt, 'utc')}</span>
                </InfoRow>
                <InfoRow label="Nội dung chuyển khoản">
                  <span className="break-words">{tx.content || '—'}</span>
                </InfoRow>
                <InfoRow label="Ngân hàng">{tx.gateway || '—'}</InfoRow>
                <InfoRow label="Mã tham chiếu">
                  <span className="break-all font-mono text-xs">{tx.referenceCode || '—'}</span>
                </InfoRow>
                <InfoRow label="SePay ID">
                  <span className="tabular font-mono text-xs">{tx.sepayId}</span>
                </InfoRow>
                <InfoRow label="Đơn liên kết">
                  {tx.orderCode ? (
                    <span>
                      <Link to={`/payments/orders/${tx.orderCode}`} className={`font-mono text-xs ${linkCls}`}>
                        {tx.orderCode}
                      </Link>
                      {tx.orderAmount !== null && (
                        <span className="tabular ml-2 text-fg-subtle">({formatVnd(tx.orderAmount)})</span>
                      )}
                    </span>
                  ) : (
                    <span className="text-fg-subtle">Chưa gán đơn</span>
                  )}
                </InfoRow>
                <InfoRow label="Người dùng">
                  {tx.accountId ? (
                    <Link to={`/users/${tx.accountId}`} className={`break-all ${linkCls}`}>
                      {tx.email ?? tx.accountId}
                    </Link>
                  ) : (
                    <span className="text-fg-subtle">—</span>
                  )}
                </InfoRow>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <details>
                <summary className="cursor-pointer rounded text-sm font-medium text-fg">Dữ liệu webhook gốc</summary>
                {tx.rawPayload ? (
                  <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs text-fg">
                    {prettyJson(tx.rawPayload)}
                  </pre>
                ) : (
                  <p className="mt-3 text-sm text-fg-subtle">Không có dữ liệu gốc.</p>
                )}
              </details>
            </CardBody>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader title="Kết quả xử lý" />
            <CardBody>
              {tx.resolution ? (
                <dl className="divide-y divide-border">
                  <InfoRow label="Cách xử lý">
                    <ResolutionBadge resolution={tx.resolution} />
                  </InfoRow>
                  <InfoRow label="Người xử lý">
                    <span className="break-all">{tx.resolvedByEmail ?? tx.resolvedBy ?? '—'}</span>
                  </InfoRow>
                  <InfoRow label="Lúc">
                    <span className="tabular">{formatDateTime(tx.resolvedAt, 'vn')}</span>
                  </InfoRow>
                  {tx.refundedAmount !== null && (
                    <InfoRow label="Đã hoàn">
                      <span className="tabular font-medium">{formatVnd(tx.refundedAmount)}</span>
                    </InfoRow>
                  )}
                  <InfoRow label="Ghi chú">
                    <span className="break-words">{tx.resolutionNote || '—'}</span>
                  </InfoRow>
                </dl>
              ) : (
                <p className="text-sm text-fg-subtle">
                  {tx.needsAction ? 'Chưa xử lý.' : 'Giao dịch được hệ thống xử lý tự động, không cần can thiệp.'}
                </p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  )
}
