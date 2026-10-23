import { formatNumber, formatPercent } from '../../lib/format'
import { CAMPAIGN_DEVICE, CAMPAIGN_DEVICES, CAMPAIGN_PLATFORM } from '../../lib/labels'
import type { CampaignPlatformStats } from '../../lib/types'
import { MetricBar } from '../analytics/MetricBar'
import { Card, CardBody, CardHeader } from '../ui/Card'
import { DataTable, type Column } from '../ui/DataTable'
import { Skeleton } from '../ui/States'

const share = (n: number, total: number) => (total > 0 ? (n / total) * 100 : 0)

function Cell({ n, total }: { n: number; total: number }) {
  return (
    <>
      {formatNumber(n)} <span className="text-fg-subtle">({formatPercent(share(n, total), 0)})</span>
    </>
  )
}

/** Thiết bị và nơi mở link (trong app MXH hay trình duyệt). Số luôn hiện bằng chữ, thanh chỉ để so nhanh. */
export function BreakdownCard({
  platforms,
  loading,
}: {
  platforms: CampaignPlatformStats[] | undefined
  loading?: boolean
}) {
  const clicks = platforms?.reduce((s, p) => s + p.clicks, 0) ?? 0
  const inApp = platforms?.reduce((s, p) => s + p.inAppClicks, 0) ?? 0
  const browser = Math.max(0, clicks - inApp)
  const device = (d: (typeof CAMPAIGN_DEVICES)[number]) => platforms?.reduce((s, p) => s + p.devices[d], 0) ?? 0

  const columns: Column<CampaignPlatformStats>[] = [
    { key: 'platform', header: 'Nền tảng', cell: (p) => <span className="font-medium">{CAMPAIGN_PLATFORM[p.platform].label}</span> },
    ...CAMPAIGN_DEVICES.map<Column<CampaignPlatformStats>>((d) => ({
      key: d,
      header: CAMPAIGN_DEVICE[d],
      align: 'right',
      className: 'tabular whitespace-nowrap',
      cell: (p) => <Cell n={p.devices[d]} total={p.clicks} />,
    })),
    {
      key: 'inApp',
      header: 'Trong app MXH',
      align: 'right',
      className: 'tabular whitespace-nowrap',
      cell: (p) => <Cell n={p.inAppClicks} total={p.clicks} />,
    },
    {
      key: 'browser',
      header: 'Trình duyệt',
      align: 'right',
      className: 'tabular whitespace-nowrap',
      cell: (p) => <Cell n={Math.max(0, p.clicks - p.inAppClicks)} total={p.clicks} />,
    },
  ]

  return (
    <Card>
      <CardHeader
        title="Thiết bị và nơi mở link"
        description="Trong app MXH là trình duyệt tích hợp của Facebook, Zalo, TikTok... Phần trăm tính trên click của từng dòng."
      />
      {loading || !platforms ? (
        <CardBody>
          <Skeleton className="h-40 w-full" />
        </CardBody>
      ) : (
        <>
          <CardBody className="grid gap-6 border-b border-border md:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wide text-fg-subtle">Thiết bị (tất cả nền tảng)</h3>
              {CAMPAIGN_DEVICES.map((d) => (
                <MetricBar
                  key={d}
                  label={CAMPAIGN_DEVICE[d]}
                  percent={share(device(d), clicks)}
                  value={<Cell n={device(d)} total={clicks} />}
                />
              ))}
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wide text-fg-subtle">Nơi mở link (tất cả nền tảng)</h3>
              <MetricBar
                label="Trong app MXH"
                labelWidth="w-28"
                percent={share(inApp, clicks)}
                value={<Cell n={inApp} total={clicks} />}
              />
              <MetricBar
                label="Trình duyệt"
                labelWidth="w-28"
                percent={share(browser, clicks)}
                tone="neutral"
                value={<Cell n={browser} total={clicks} />}
              />
            </div>
          </CardBody>
          <DataTable
            columns={columns}
            rows={platforms}
            rowKey={(p) => p.platform}
          />
        </>
      )}
    </Card>
  )
}
