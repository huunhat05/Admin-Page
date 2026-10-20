import { Coins, Cpu, Phone, Users } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAiUsageSummary, useAiUsageUsers } from '../../api/admin'
import { DateRangePicker } from '../../components/DateRangePicker'
import { PageHeader } from '../../components/PageHeader'
import { Card, CardBody, CardHeader } from '../../components/ui/Card'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Pagination } from '../../components/ui/Pagination'
import { Segmented } from '../../components/ui/Tabs'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { formatNumber, formatRelative, formatUsd, formatVnd } from '../../lib/format'
import type { AiUsageUser } from '../../lib/types'
import { useDateRange } from '../../lib/useDateRange'
import { AiCostChart } from './AiCostChart'

type Sort = 'cost' | 'calls' | 'tokens'
const SORTS: Sort[] = ['cost', 'calls', 'tokens']

export default function AiUsagePage() {
  const navigate = useNavigate()
  const { range, setRange } = useDateRange()
  const [params, setParams] = useSearchParams()
  const sortParam = params.get('sort')
  const sort: Sort = SORTS.find((s) => s === sortParam) ?? 'cost'
  const page = Math.max(0, Number(params.get('page')) || 0)

  const setParam = (key: string, value: string, resetPage = true) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        if (value) p.set(key, value)
        else p.delete(key)
        if (resetPage) p.delete('page')
        return p
      },
      { replace: true },
    )

  const summary = useAiUsageSummary(range)
  const users = useAiUsageUsers(range, page, sort)
  const s = summary.data
  const loading = summary.isPending
  const avgCost = s && s.activeUsers > 0 ? s.costVnd / s.activeUsers : null

  const columns: Column<AiUsageUser>[] = [
    {
      key: 'user',
      header: 'Người dùng',
      cell: (u) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-fg">{u.fullName || '—'}</p>
          <p className="truncate text-xs text-fg-subtle">{u.email}</p>
        </div>
      ),
    },
    { key: 'calls', header: 'Lượt gọi', align: 'right', className: 'tabular', cell: (u) => formatNumber(u.calls) },
    {
      key: 'success',
      header: 'Thành công',
      align: 'right',
      hideOnMobile: true,
      className: 'tabular',
      cell: (u) => formatNumber(u.successCalls),
    },
    {
      key: 'failed',
      header: 'Lỗi',
      align: 'right',
      hideOnMobile: true,
      className: 'tabular',
      cell: (u) => (u.failedCalls > 0 ? <span className="text-danger">{formatNumber(u.failedCalls)}</span> : '0'),
    },
    {
      key: 'tokens',
      header: 'Token',
      align: 'right',
      hideOnMobile: true,
      className: 'tabular',
      cell: (u) => formatNumber(u.totalTokens),
    },
    {
      key: 'cost',
      header: 'Chi phí',
      align: 'right',
      className: 'tabular font-medium',
      cell: (u) => formatVnd(u.costVnd),
    },
    {
      key: 'last',
      header: 'Dùng gần nhất',
      hideOnMobile: true,
      className: 'whitespace-nowrap text-fg-muted',
      cell: (u) => formatRelative(u.lastUsedAt, 'utc'),
    },
  ]

  return (
    <>
      <PageHeader
        title="Chi phí AI"
        description="Chi phí và lượt gọi Gemini (phân tích ảnh, gợi ý, AI Coach)"
        actions={<DateRangePicker value={range} onChange={setRange} />}
      />

      {summary.error ? (
        <Card>
          <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Chi phí"
              value={formatVnd(s?.costVnd)}
              hint={s && `${formatUsd(s.costUsd)} (USD)`}
              icon={<Coins className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Lượt gọi"
              value={formatNumber(s?.totalCalls)}
              hint={
                s &&
                `${formatNumber(s.successCalls)} thành công · ${formatNumber(s.noFoodCalls)} ảnh không có đồ ăn · ${formatNumber(s.failedCalls)} lỗi · ${formatNumber(s.cacheHitCalls)} cache`
              }
              icon={<Phone className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Token"
              value={formatNumber(s?.totalTokens)}
              hint={
                s &&
                `Prompt ${formatNumber(s.promptTokens)} · cache ${formatNumber(s.cachedTokens)} · output ${formatNumber(s.outputTokens)} · thinking ${formatNumber(s.thinkingTokens)}`
              }
              icon={<Cpu className="h-4 w-4" />}
              loading={loading}
            />
            <StatCard
              label="Người dùng AI"
              value={formatNumber(s?.activeUsers)}
              hint={s && `Trung bình ${avgCost === null ? '—' : formatVnd(avgCost)} / người`}
              icon={<Users className="h-4 w-4" />}
              loading={loading}
            />
          </div>

          <Card className="mt-3">
            <CardHeader title="Chi phí theo ngày" description="Cột: chi phí (VND) · đường: số lượt gọi" />
            <CardBody>
              <AiCostChart data={s?.daily} loading={loading} />
            </CardBody>
          </Card>
        </>
      )}

      <Card className="mt-3">
        <CardHeader
          title="Người dùng theo mức sử dụng"
          actions={
            <Segmented<Sort>
              label="Sắp xếp theo"
              value={sort}
              onChange={(v) => setParam('sort', v === 'cost' ? '' : v)}
              options={[
                { value: 'cost', label: 'Chi phí' },
                { value: 'calls', label: 'Số lượt' },
                { value: 'tokens', label: 'Token' },
              ]}
            />
          }
        />
        <DataTable
          columns={columns}
          rows={users.data?.content}
          rowKey={(u) => u.accountId}
          loading={users.isPending || users.isFetching}
          error={users.error}
          onRetry={() => users.refetch()}
          onRowClick={(u) => navigate(`/ai-usage/${u.accountId}?from=${range.from}&to=${range.to}`)}
          rowLabel={(u) => `Xem chi tiết lượt gọi AI của ${u.fullName || u.email}`}
          empty={<EmptyState title="Chưa có người dùng nào gọi AI" description="Thử chọn khoảng thời gian rộng hơn." />}
        />
        {users.data && (
          <Pagination
            page={users.data.page}
            totalPages={users.data.totalPages}
            totalElements={users.data.totalElements}
            onChange={(p) => setParam('page', p > 0 ? String(p) : '', false)}
          />
        )}
      </Card>
    </>
  )
}
