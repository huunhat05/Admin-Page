import { Banknote, Crown, Eye, Megaphone, MousePointerClick, Plus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useCampaigns } from '../../api/admin'
import { CampaignFormModal } from '../../components/campaigns/CampaignFormModal'
import { DateRangePicker } from '../../components/DateRangePicker'
import { PageHeader } from '../../components/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Checkbox } from '../../components/ui/Field'
import { EmptyState } from '../../components/ui/States'
import { StatCard } from '../../components/ui/StatCard'
import { formatDate, formatNumber, formatPercent, formatVnd } from '../../lib/format'
import { CAMPAIGN_STATUS } from '../../lib/labels'
import type { CampaignSummary } from '../../lib/types'
import { useDateRange } from '../../lib/useDateRange'

/** Tỷ lệ đăng ký trên click; chưa có click thì không tính. */
function signupRate(c: CampaignSummary): number | null {
  return c.clicks > 0 ? (c.signups / c.clicks) * 100 : null
}

function StatusBadge({ archived }: { archived: boolean }) {
  const s = CAMPAIGN_STATUS[archived ? 'archived' : 'active']
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export default function CampaignsPage() {
  const { range, setRange } = useDateRange()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const includeArchived = params.get('archived') === '1'
  const [creating, setCreating] = useState(false)

  const campaigns = useCampaigns(range, includeArchived)
  const rows = campaigns.data
  const loading = campaigns.isPending

  const sum = (pick: (c: CampaignSummary) => number) => (rows ? rows.reduce((s, c) => s + pick(c), 0) : undefined)
  const totalClicks = sum((c) => c.clicks)
  const totalSignups = sum((c) => c.signups)

  const setIncludeArchived = (checked: boolean) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        if (checked) p.set('archived', '1')
        else p.delete('archived')
        return p
      },
      { replace: true },
    )

  const columns: Column<CampaignSummary>[] = [
    {
      key: 'name',
      header: 'Chiến dịch',
      cell: (c) => (
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium text-fg">
            <span className="truncate">{c.name}</span>
            {/* Cột trạng thái ẩn ở mobile nên hiện badge lưu trữ ngay cạnh tên */}
            {c.archived && <Badge className="md:hidden">{CAMPAIGN_STATUS.archived.label}</Badge>}
          </p>
          <p className="truncate font-mono text-xs text-fg-subtle">{c.slug}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      hideOnMobile: true,
      cell: (c) => <StatusBadge archived={c.archived} />,
    },
    {
      key: 'clicks',
      header: 'Click',
      align: 'right',
      className: 'tabular',
      cell: (c) => formatNumber(c.clicks),
    },
    {
      key: 'unique',
      header: 'Người truy cập',
      align: 'right',
      className: 'tabular',
      hideOnMobile: true,
      cell: (c) => formatNumber(c.uniqueVisitors),
    },
    {
      key: 'signups',
      header: 'Đăng ký',
      align: 'right',
      className: 'tabular',
      cell: (c) => formatNumber(c.signups),
    },
    {
      key: 'returning',
      header: 'Quay lại',
      align: 'right',
      className: 'tabular',
      hideOnMobile: true,
      cell: (c) => formatNumber(c.returningUsers ?? 0),
    },
    {
      key: 'rate',
      header: 'Đăng ký/click',
      align: 'right',
      className: 'tabular',
      hideOnMobile: true,
      cell: (c) => formatPercent(signupRate(c)),
    },
    {
      key: 'pro',
      header: 'Mua Pro',
      align: 'right',
      className: 'tabular',
      hideOnMobile: true,
      cell: (c) => formatNumber(c.proBuyers),
    },
    {
      key: 'revenue',
      header: 'Doanh thu',
      align: 'right',
      className: 'tabular whitespace-nowrap',
      hideOnMobile: true,
      cell: (c) => formatVnd(c.revenue),
    },
  ]

  const createButton = (
    <Button variant="primary" icon={<Plus className="h-4 w-4" aria-hidden />} onClick={() => setCreating(true)}>
      Tạo chiến dịch
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Chiến dịch"
        description="Theo dõi link quảng bá theo từng nền tảng: bao nhiêu người bấm, đăng ký và mua Pro."
        actions={
          <>
            <DateRangePicker value={range} onChange={setRange} />
            {createButton}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Lượt click"
          value={formatNumber(totalClicks)}
          hint="Đã loại bot và click lặp"
          icon={<MousePointerClick className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Người truy cập"
          value={formatNumber(sum((c) => c.uniqueVisitors))}
          hint="Cộng theo từng chiến dịch"
          icon={<Eye className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Đăng ký"
          value={formatNumber(totalSignups)}
          hint={rows && `${formatPercent(totalClicks ? ((totalSignups ?? 0) / totalClicks) * 100 : null)} trên click`}
          icon={<UserPlus className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Mua Pro"
          value={formatNumber(sum((c) => c.proBuyers))}
          hint={rows && (
            <span className="inline-flex items-center gap-1">
              <Banknote className="h-3.5 w-3.5" aria-hidden />
              {formatVnd(sum((c) => c.revenue))}
            </span>
          )}
          icon={<Crown className="h-4 w-4" />}
          loading={loading}
        />
      </div>

      <Card className="mt-3">
        <CardHeader
          title="Danh sách chiến dịch"
          description={`Số liệu từ ${formatDate(range.from)} đến ${formatDate(range.to)}`}
          actions={
            <Checkbox
              label="Hiện chiến dịch đã lưu trữ"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
            />
          }
        />
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(c) => c.id}
          loading={loading || campaigns.isPlaceholderData}
          error={campaigns.error && !rows ? campaigns.error : undefined}
          onRetry={() => campaigns.refetch()}
          onRowClick={(c) => navigate(`/campaigns/${c.id}?from=${range.from}&to=${range.to}`)}
          rowLabel={(c) => `Xem chi tiết chiến dịch ${c.name}`}
          empty={
            <EmptyState
              icon={<Megaphone className="h-5 w-5" />}
              title="Chưa có chiến dịch nào"
              description="Chiến dịch là một đợt quảng bá (bài đăng, quảng cáo, KOL...). Mỗi chiến dịch có sẵn link riêng cho Facebook, TikTok, Zalo... để bạn biết nền tảng nào mang về người đăng ký và người mua Pro."
              action={createButton}
            />
          }
        />
      </Card>

      <CampaignFormModal open={creating} onClose={() => setCreating(false)} />
    </>
  )
}
