import { Activity, Search, UserPlus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useUsers, useUserStats } from '../../api/admin'
import { DateRangePicker } from '../../components/DateRangePicker'
import { PageHeader } from '../../components/PageHeader'
import { UserGrowthChart } from '../../components/users/UserGrowthChart'
import { Badge } from '../../components/ui/Badge'
import { Card, CardBody, CardHeader } from '../../components/ui/Card'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Input, Select } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { formatDateTime, formatNumber, formatPercent, formatVnd } from '../../lib/format'
import { ACCOUNT_STATUS, PLAN } from '../../lib/labels'
import type { AccountStatus, AdminUser, Plan } from '../../lib/types'
import { useDateRange } from '../../lib/useDateRange'

const STATUSES: AccountStatus[] = ['ACTIVE', 'UNVERIFIED', 'LOCKED']
const PLANS: Plan[] = ['FREE', 'PRO']

export default function UsersPage() {
  const navigate = useNavigate()
  const { range, setRange } = useDateRange()
  const [params, setParams] = useSearchParams()

  const q = params.get('q') ?? ''
  const statusParam = params.get('status')
  const planParam = params.get('plan')
  const status: AccountStatus | '' = STATUSES.find((s) => s === statusParam) ?? ''
  const plan: Plan | '' = PLANS.find((p) => p === planParam) ?? ''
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

  // Ô tìm kiếm giữ state riêng, debounce 300ms rồi mới ghi lên URL
  const [search, setSearch] = useState(q)
  useEffect(() => setSearch(q), [q])
  useEffect(() => {
    const trimmed = search.trim()
    if (trimmed === q) return
    const t = setTimeout(() => setParam('q', trimmed), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const stats = useUserStats(range)
  const users = useUsers({ q: q || undefined, status, plan, page })
  const s = stats.data
  const sLoading = stats.isPending
  const filtered = Boolean(q || status || plan)

  const columns: Column<AdminUser>[] = [
    {
      key: 'user',
      header: 'Người dùng',
      cell: (u) => (
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-medium text-fg">
            <span className="truncate">{u.fullName || '—'}</span>
            {u.google && <Badge tone="info">Google</Badge>}
          </p>
          <p className="truncate text-xs text-fg-subtle">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (u) => <Badge tone={ACCOUNT_STATUS[u.status].tone}>{ACCOUNT_STATUS[u.status].label}</Badge>,
    },
    {
      key: 'plan',
      header: 'Gói',
      cell: (u) => (
        <div className="flex flex-col items-start gap-0.5">
          <Badge tone={PLAN[u.plan].tone}>{PLAN[u.plan].label}</Badge>
          {u.plan === 'PRO' && u.proExpiresAt && (
            <span className="tabular text-xs text-fg-subtle">đến {formatDateTime(u.proExpiresAt, 'vn')}</span>
          )}
        </div>
      ),
    },
    {
      key: 'orders',
      header: 'Đơn đã trả',
      align: 'right',
      hideOnMobile: true,
      className: 'tabular',
      cell: (u) => formatNumber(u.paidOrders),
    },
    {
      key: 'paid',
      header: 'Tổng đã trả',
      align: 'right',
      hideOnMobile: true,
      className: 'tabular',
      cell: (u) => formatVnd(u.totalPaid),
    },
    {
      key: 'created',
      header: 'Ngày tạo',
      hideOnMobile: true,
      className: 'tabular whitespace-nowrap text-fg-muted',
      cell: (u) => formatDateTime(u.createdAt, 'utc'),
    },
  ]

  return (
    <>
      <PageHeader
        title="Người dùng"
        description="Thống kê tăng trưởng, mức độ hoạt động và danh sách tài khoản"
        actions={<DateRangePicker value={range} onChange={setRange} />}
      />

      {stats.error ? (
        <Card>
          <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Tổng tài khoản"
              value={formatNumber(s?.totalAccounts)}
              hint={
                s &&
                `${formatNumber(s.byStatus.ACTIVE)} hoạt động · ${formatNumber(s.byStatus.UNVERIFIED)} chưa xác thực · ${formatNumber(s.byStatus.LOCKED)} khóa · ${formatNumber(s.googleAccounts)} Google / ${formatNumber(s.emailAccounts)} email`
              }
              icon={<Users className="h-4 w-4" />}
              loading={sLoading}
            />
            <StatCard
              label="Người dùng mới"
              value={formatNumber(s?.newUsers)}
              delta={s?.newUsersChangePercent}
              hint={s && `Kỳ trước: ${formatNumber(s.previousNewUsers)}`}
              icon={<UserPlus className="h-4 w-4" />}
              loading={sLoading}
            />
            <StatCard
              label="DAU · WAU · MAU"
              value={s ? `${formatNumber(s.dau)} · ${formatNumber(s.wau)} · ${formatNumber(s.mau)}` : '—'}
              hint="24 giờ · 7 ngày · 30 ngày gần nhất"
              icon={<Activity className="h-4 w-4" />}
              loading={sLoading}
            />
            <StatCard
              label="Mức gắn bó (DAU/MAU)"
              value={formatPercent(s?.stickiness)}
              hint="Hoạt động = có ghi bữa ăn/cân nặng, dùng AI phân tích ảnh hoặc chat AI Coach"
              icon={<Activity className="h-4 w-4" />}
              loading={sLoading}
            />
          </div>

          <Card className="mt-3">
            <CardHeader title="Người dùng theo ngày" description="Người dùng mới đăng ký và người dùng hoạt động" />
            <CardBody>
              <UserGrowthChart data={s?.daily} loading={sLoading} />
            </CardBody>
          </Card>
        </>
      )}

      <Card className="mt-3">
        <CardHeader title="Danh sách người dùng" />
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
            <Input
              type="search"
              aria-label="Tìm theo email hoặc tên"
              placeholder="Tìm theo email hoặc tên…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            aria-label="Lọc theo trạng thái"
            className="w-auto min-w-[150px]"
            value={status}
            onChange={(e) => setParam('status', e.target.value)}
          >
            <option value="">Mọi trạng thái</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {ACCOUNT_STATUS[st].label}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Lọc theo gói"
            className="w-auto min-w-[120px]"
            value={plan}
            onChange={(e) => setParam('plan', e.target.value)}
          >
            <option value="">Mọi gói</option>
            {PLANS.map((p) => (
              <option key={p} value={p}>
                {PLAN[p].label}
              </option>
            ))}
          </Select>
        </div>
        <DataTable
          columns={columns}
          rows={users.data?.content}
          rowKey={(u) => u.id}
          loading={users.isPending || users.isFetching}
          error={users.error}
          onRetry={() => users.refetch()}
          onRowClick={(u) => navigate(`/users/${u.id}`)}
          rowLabel={(u) => `Xem chi tiết ${u.fullName || u.email}`}
          empty={
            <EmptyState
              title="Không có người dùng"
              description={filtered ? 'Không có tài khoản khớp bộ lọc. Thử đổi từ khóa hoặc bỏ bộ lọc.' : 'Chưa có tài khoản nào.'}
            />
          }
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
