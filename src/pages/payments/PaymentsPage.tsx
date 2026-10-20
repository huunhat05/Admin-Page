import { CheckCircle2, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useOrders, useOverview, useTransactions } from '../../api/admin'
import { DateRangePicker } from '../../components/DateRangePicker'
import { PageHeader } from '../../components/PageHeader'
import { OrderStatusBadge } from '../../components/payments/PaymentBadges'
import { TransactionsTable } from '../../components/payments/TransactionsTable'
import { Card } from '../../components/ui/Card'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Input, Select } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { Segmented } from '../../components/ui/Tabs'
import { EmptyState } from '../../components/ui/States'
import { formatDateTime, formatNumber, formatVnd } from '../../lib/format'
import { BILLING_CYCLE, ORDER_STATUS, TRANSACTION_STATUS } from '../../lib/labels'
import type { AdminPaymentOrder } from '../../lib/types'
import { useDateRange } from '../../lib/useDateRange'

type Tab = 'pending' | 'all' | 'orders'

function parseTab(v: string | null): Tab {
  return v === 'all' || v === 'orders' ? v : 'pending'
}

export default function PaymentsPage() {
  const [params, setParams] = useSearchParams()
  const tab = parseTab(params.get('tab'))
  const page = Math.max(Number(params.get('page')) || 0, 0)
  const status = params.get('status') ?? ''
  const q = params.get('q') ?? ''
  const { range, setRange } = useDateRange()
  const overview = useOverview()

  const updateParams = (patch: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(patch)) {
          if (v === null || v === '') p.delete(k)
          else p.set(k, v)
        }
        return p
      },
      { replace: true },
    )

  const changeTab = (next: Tab) => setParams(next === 'pending' ? {} : { tab: next }, { replace: true })

  // Ô tìm kiếm có state riêng, đẩy lên URL sau 300ms
  const [search, setSearch] = useState(q)
  useEffect(() => setSearch(q), [q])
  useEffect(() => {
    if (search === q) return
    const t = setTimeout(() => updateParams({ q: search.trim(), page: null }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  // "Cần xử lý" bỏ trống from/to để Backend trả toàn bộ tồn đọng, khớp với badge đếm mọi thời điểm
  const transactions = useTransactions(
    {
      needsAction: tab === 'pending',
      status: tab === 'all' && status ? status : undefined,
      from: tab === 'pending' ? undefined : range.from,
      to: tab === 'pending' ? undefined : range.to,
      page,
    },
    tab !== 'orders',
  )
  const orders = useOrders(
    {
      status: tab === 'orders' ? status || undefined : undefined,
      q: q || undefined,
      from: range.from,
      to: range.to,
      page,
    },
    tab === 'orders',
  )

  const o = overview.data
  const active = tab === 'orders' ? orders : transactions
  const data = active.data

  return (
    <>
      <PageHeader title="Đối soát thanh toán" description="Giao dịch ngân hàng nhận qua SePay và đơn hàng Pro." />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented<Tab>
          label="Chế độ xem"
          value={tab}
          onChange={changeTab}
          options={[
            { value: 'pending', label: 'Cần xử lý', count: o?.reconciliationCount },
            { value: 'all', label: 'Tất cả giao dịch' },
            { value: 'orders', label: 'Đơn hàng' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          {tab === 'all' && (
            <Select
              aria-label="Lọc theo trạng thái giao dịch"
              className="w-auto min-w-[160px]"
              value={status}
              onChange={(e) => updateParams({ status: e.target.value, page: null })}
            >
              <option value="">Mọi trạng thái</option>
              {Object.entries(TRANSACTION_STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          )}
          {tab === 'orders' && (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
                <Input
                  type="search"
                  aria-label="Tìm theo mã đơn, email hoặc họ tên"
                  placeholder="Mã đơn, email, họ tên…"
                  className="w-full pl-9 sm:w-64"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select
                aria-label="Lọc theo trạng thái đơn"
                className="w-auto min-w-[150px]"
                value={status}
                onChange={(e) => updateParams({ status: e.target.value, page: null })}
              >
                <option value="">Mọi trạng thái</option>
                {Object.entries(ORDER_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </>
          )}
          {tab !== 'pending' && <DateRangePicker value={range} onChange={setRange} />}
        </div>
      </div>

      {tab === 'pending' && o && o.reconciliationCount > 0 && (
        <p className="mb-3 text-sm text-fg-muted">
          <span className="tabular font-medium text-fg">{formatNumber(o.reconciliationCount)}</span> giao dịch đang treo, tổng{' '}
          <span className="tabular font-medium text-fg">{formatVnd(o.reconciliationAmount)}</span>. Mở từng giao dịch để gán
          đơn, ghi nhận hoàn tiền hoặc bỏ qua.
        </p>
      )}

      <Card>
        {tab === 'orders' ? (
          <OrdersTable
            rows={orders.data?.content}
            loading={orders.isPending}
            error={orders.error}
            onRetry={() => orders.refetch()}
          />
        ) : (
          <TransactionsTable
            rows={transactions.data?.content}
            loading={transactions.isPending}
            error={transactions.error}
            onRetry={() => transactions.refetch()}
            empty={
              tab === 'pending' ? (
                <EmptyState
                  icon={<CheckCircle2 className="h-5 w-5 text-success" />}
                  title="Không có giao dịch nào cần xử lý"
                  description="Mọi giao dịch đã được khớp đơn hoặc xử lý xong."
                />
              ) : (
                <EmptyState title="Không có giao dịch" description="Thử đổi trạng thái hoặc mở rộng khoảng thời gian." />
              )
            }
          />
        )}
        {data && !active.error && (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onChange={(p) => updateParams({ page: p === 0 ? null : String(p) })}
          />
        )}
      </Card>
    </>
  )
}

function OrdersTable({
  rows,
  loading,
  error,
  onRetry,
}: {
  rows: AdminPaymentOrder[] | undefined
  loading: boolean
  error: unknown
  onRetry: () => void
}) {
  const navigate = useNavigate()
  const columns: Column<AdminPaymentOrder>[] = [
    {
      key: 'code',
      header: 'Mã đơn',
      cell: (r) => <span className="font-mono text-xs">{r.orderCode}</span>,
    },
    {
      key: 'user',
      header: 'Người dùng',
      cell: (r) => (
        <span className="block min-w-0">
          <span className="block max-w-[200px] truncate">{r.fullName}</span>
          <span className="block max-w-[200px] truncate text-xs text-fg-subtle" title={r.email}>
            {r.email}
          </span>
        </span>
      ),
    },
    { key: 'cycle', header: 'Gói', hideOnMobile: true, cell: (r) => BILLING_CYCLE[r.cycle] },
    {
      key: 'amount',
      header: 'Số tiền',
      align: 'right',
      className: 'tabular whitespace-nowrap font-medium',
      cell: (r) => formatVnd(r.amount),
    },
    { key: 'status', header: 'Trạng thái', cell: (r) => <OrderStatusBadge status={r.status} /> },
    {
      key: 'created',
      header: 'Tạo lúc',
      hideOnMobile: true,
      cell: (r) => <span className="tabular whitespace-nowrap">{formatDateTime(r.createdAt, 'utc')}</span>,
    },
    {
      key: 'paid',
      header: 'Thanh toán lúc',
      hideOnMobile: true,
      cell: (r) => <span className="tabular whitespace-nowrap">{formatDateTime(r.paidAt, 'vn')}</span>,
    },
  ]
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      onRowClick={(r) => navigate(`/payments/orders/${r.orderCode}`)}
      rowLabel={(r) => `Xem chi tiết đơn ${r.orderCode}`}
      empty={<EmptyState title="Không có đơn hàng" description="Thử đổi bộ lọc, từ khóa hoặc khoảng thời gian." />}
    />
  )
}
