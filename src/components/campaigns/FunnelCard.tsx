import clsx from 'clsx'
import { ArrowRight, TrendingDown } from 'lucide-react'
import { formatNumber, formatPercent } from '../../lib/format'
import type { CampaignTotals } from '../../lib/types'
import { Badge } from '../ui/Badge'
import { Card, CardBody, CardHeader } from '../ui/Card'
import { Skeleton } from '../ui/States'

interface Step {
  key: string
  label: string
  value: number
}

/** Phễu Click → Mua Pro, mỗi bước kèm % so với bước trước; bước rơi nhiều nhất được gắn nhãn chữ. */
export function FunnelCard({ totals, loading }: { totals: CampaignTotals | undefined; loading?: boolean }) {
  const steps: Step[] = totals
    ? [
        { key: 'clicks', label: 'Click', value: totals.clicks },
        { key: 'unique', label: 'Người truy cập', value: totals.uniqueVisitors },
        { key: 'signups', label: 'Đăng ký', value: totals.signups },
        { key: 'verified', label: 'Xác thực', value: totals.verifiedSignups },
        { key: 'pro', label: 'Mua Pro', value: totals.proBuyers },
      ]
    : []

  // Tỷ lệ chuyển đổi so với bước liền trước; bước trước = 0 thì không tính được
  const rates = steps.map((s, i) => {
    const prev = steps[i - 1]
    return prev && prev.value > 0 ? (s.value / prev.value) * 100 : null
  })
  let worst = -1
  rates.forEach((r, i) => {
    if (r !== null && r < 100 && (worst < 0 || r < (rates[worst] ?? 100))) worst = i
  })

  return (
    <Card>
      <CardHeader
        title="Phễu chuyển đổi"
        description="Từ lượt bấm link đến người mua Pro. Phần trăm so với bước liền trước."
      />
      <CardBody>
        {loading || !totals ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : (
          <>
            <ol className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {steps.map((s, i) => {
                const rate = rates[i]
                const isWorst = i === worst
                return (
                  <li
                    key={s.key}
                    className={clsx(
                      'relative rounded-lg border px-3 py-2.5',
                      isWorst ? 'border-danger/50 bg-danger-soft/40' : 'border-border',
                    )}
                  >
                    <p className="text-xs font-medium text-fg-subtle">
                      {i + 1}. {s.label}
                    </p>
                    <p className="tabular mt-1 font-mono text-xl font-semibold text-fg">{formatNumber(s.value)}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-fg-subtle">
                      {i === 0 ? (
                        <span>Điểm bắt đầu</span>
                      ) : (
                        <>
                          <ArrowRight className="h-3 w-3" aria-hidden />
                          <span className="tabular">{formatPercent(rate)} so với bước trước</span>
                        </>
                      )}
                    </p>
                    {isWorst && (
                      <Badge tone="danger" className="mt-1.5">
                        <TrendingDown className="h-3 w-3" aria-hidden />
                        Rơi nhiều nhất
                      </Badge>
                    )}
                  </li>
                )
              })}
            </ol>
            {(totals.returningUsers ?? 0) > 0 && (
              <p className="mt-3 text-xs text-fg-subtle">
                +<span className="tabular">{formatNumber(totals.returningUsers ?? 0)}</span> người dùng cũ quay lại qua
                link (không tính vào Đăng ký, có tính vào Mua Pro nên Mua Pro có thể vượt Xác thực).
              </p>
            )}
            {totals.botClicks > 0 && (
              <p className="mt-3 text-xs text-fg-subtle">
                Đã loại <span className="tabular">{formatNumber(totals.botClicks)}</span> lượt bot/xem trước link.
              </p>
            )}
          </>
        )}
      </CardBody>
    </Card>
  )
}
