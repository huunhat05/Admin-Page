import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DataTable, type Column } from '../ui/DataTable'
import { formatDateTime, formatVnd } from '../../lib/format'
import type { AdminPaymentTransaction } from '../../lib/types'
import { ResolutionBadge, TransactionStatusBadge } from './PaymentBadges'

/** Bảng giao dịch dùng chung cho trang đối soát và chi tiết đơn. */
export function TransactionsTable({
  rows,
  loading,
  error,
  onRetry,
  empty,
}: {
  rows: AdminPaymentTransaction[] | undefined
  loading?: boolean
  error?: unknown
  onRetry?: () => void
  empty?: ReactNode
}) {
  const navigate = useNavigate()

  const columns: Column<AdminPaymentTransaction>[] = [
    {
      key: 'date',
      header: 'Thời gian',
      cell: (t) => <span className="tabular whitespace-nowrap">{formatDateTime(t.transactionDate, 'vn')}</span>,
    },
    {
      key: 'amount',
      header: 'Số tiền',
      align: 'right',
      className: 'tabular whitespace-nowrap font-medium',
      cell: (t) => formatVnd(t.amount),
    },
    {
      key: 'content',
      header: 'Nội dung',
      hideOnMobile: true,
      cell: (t) => (
        <span className="block max-w-[260px] truncate text-fg-muted" title={t.content ?? undefined}>
          {t.content || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (t) => (
        <span className="flex flex-wrap gap-1">
          <TransactionStatusBadge status={t.status} />
          {t.resolution && <ResolutionBadge resolution={t.resolution} />}
        </span>
      ),
    },
    {
      key: 'order',
      header: 'Đơn / Email',
      hideOnMobile: true,
      cell: (t) =>
        t.orderCode ? (
          <span className="block min-w-0">
            <Link
              to={`/payments/orders/${t.orderCode}`}
              onClick={(e) => e.stopPropagation()}
              className="font-mono text-xs text-primary hover:underline"
            >
              {t.orderCode}
            </Link>
            <span className="block max-w-[200px] truncate text-xs text-fg-subtle" title={t.email ?? undefined}>
              {t.email ?? ''}
            </span>
          </span>
        ) : (
          <span className="text-fg-subtle">—</span>
        ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(t) => t.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      onRowClick={(t) => navigate(`/payments/transactions/${t.id}`)}
      rowLabel={(t) => `Xem chi tiết giao dịch ${formatVnd(t.amount)}`}
      empty={empty}
    />
  )
}
