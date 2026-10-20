import { Coins, Cpu, Phone } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAiUsageLogs } from '../../api/admin'
import { DateRangePicker } from '../../components/DateRangePicker'
import { PageHeader } from '../../components/PageHeader'
import { Badge, type BadgeTone } from '../../components/ui/Badge'
import { Card, CardHeader } from '../../components/ui/Card'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Pagination } from '../../components/ui/Pagination'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { formatDateTime, formatNumber, formatUsd, formatVnd } from '../../lib/format'
import type { AiUsageLogItem } from '../../lib/types'
import { useDateRange } from '../../lib/useDateRange'

const LOG_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  SUCCESS: { label: 'Thành công', tone: 'success' },
  CACHE_HIT: { label: 'Cache', tone: 'info' },
  NO_FOOD: { label: 'Không có đồ ăn', tone: 'warning' },
  FAILED: { label: 'Lỗi', tone: 'danger' },
}

function statusOf(status: string) {
  return LOG_STATUS[status] ?? { label: status, tone: 'danger' as BadgeTone }
}

const num = (v: number | null) => (v === null ? '—' : formatNumber(v))

export default function AiUsageUserPage() {
  const { accountId } = useParams<{ accountId: string }>()
  const { range, setRange } = useDateRange()
  const [params, setParams] = useSearchParams()
  const page = Math.max(0, Number(params.get('page')) || 0)

  const logs = useAiUsageLogs(accountId, range, page)
  const data = logs.data
  const t = data?.totals
  const backTo = `/ai-usage?from=${range.from}&to=${range.to}`

  const columns: Column<AiUsageLogItem>[] = [
    {
      key: 'time',
      header: 'Thời gian',
      className: 'tabular whitespace-nowrap',
      cell: (l) => formatDateTime(l.createdAt, 'utc'),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (l) => {
        const st = statusOf(l.status)
        return <Badge tone={st.tone}>{st.label}</Badge>
      },
    },
    { key: 'model', header: 'Model', hideOnMobile: true, className: 'font-mono text-xs', cell: (l) => l.model ?? '—' },
    {
      key: 'tokens',
      header: 'Token (vào / ra / tổng)',
      align: 'right',
      hideOnMobile: true,
      className: 'tabular whitespace-nowrap',
      cell: (l) => `${num(l.promptTokens)} / ${num(l.outputTokens)} / ${num(l.totalTokens)}`,
    },
    { key: 'cost', header: 'Chi phí', align: 'right', className: 'tabular', cell: (l) => formatVnd(l.costVnd) },
    {
      key: 'latency',
      header: 'Độ trễ',
      align: 'right',
      hideOnMobile: true,
      className: 'tabular whitespace-nowrap',
      cell: (l) => (l.latencyMs === null ? '—' : `${formatNumber(l.latencyMs)} ms`),
    },
    {
      key: 'error',
      header: 'Mã lỗi',
      hideOnMobile: true,
      className: 'font-mono text-xs text-danger',
      cell: (l) => l.errorCode ?? '',
    },
  ]

  if (logs.error && !data) {
    return (
      <>
        <PageHeader title="Chi phí AI của người dùng" backTo={backTo} backLabel="Chi phí AI" />
        <Card>
          <ErrorState error={logs.error} onRetry={() => logs.refetch()} />
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={data ? data.user.fullName || data.user.email : 'Chi phí AI của người dùng'}
        description={
          data && (
            <Link to={`/users/${data.user.accountId}`} className="text-primary hover:underline">
              {data.user.email}
            </Link>
          )
        }
        backTo={backTo}
        backLabel="Chi phí AI"
        actions={<DateRangePicker value={range} onChange={setRange} />}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Chi phí"
          value={formatVnd(t?.costVnd)}
          hint={t && formatUsd(t.costUsd)}
          icon={<Coins className="h-4 w-4" />}
          loading={logs.isPending}
        />
        <StatCard
          label="Lượt gọi"
          value={formatNumber(t?.calls)}
          hint={
            t &&
            `${formatNumber(t.successCalls)} thành công · ${formatNumber(t.noFoodCalls)} không có đồ ăn · ${formatNumber(t.failedCalls)} lỗi · ${formatNumber(t.cacheHitCalls)} cache`
          }
          icon={<Phone className="h-4 w-4" />}
          loading={logs.isPending}
        />
        <StatCard
          label="Token"
          value={formatNumber(t?.totalTokens)}
          icon={<Cpu className="h-4 w-4" />}
          loading={logs.isPending}
        />
      </div>

      <Card className="mt-3">
        <CardHeader title="Nhật ký gọi AI" description="Mới nhất trước, giờ Việt Nam" />
        <DataTable
          columns={columns}
          rows={data?.logs.content}
          rowKey={(l) => l.id}
          loading={logs.isPending || logs.isFetching}
          error={logs.error}
          onRetry={() => logs.refetch()}
          empty={<EmptyState title="Không có lượt gọi AI" description="Người dùng này chưa gọi AI trong khoảng thời gian đã chọn." />}
        />
        {data && (
          <Pagination
            page={data.logs.page}
            totalPages={data.logs.totalPages}
            totalElements={data.logs.totalElements}
            onChange={(p) =>
              setParams(
                (prev) => {
                  const next = new URLSearchParams(prev)
                  if (p > 0) next.set('page', String(p))
                  else next.delete('page')
                  return next
                },
                { replace: true },
              )
            }
          />
        )}
      </Card>
    </>
  )
}
