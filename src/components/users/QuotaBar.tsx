import clsx from 'clsx'
import { formatNumber } from '../../lib/format'
import type { Quota } from '../../lib/types'

/** Hạn mức dùng trong ngày: đã dùng / giới hạn. */
export function QuotaBar({ label, quota }: { label: string; quota: Quota }) {
  const pct = quota.limit > 0 ? Math.min(100, Math.round((quota.used / quota.limit) * 100)) : 0
  const full = quota.limit > 0 && quota.used >= quota.limit
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="text-fg-muted">{label}</span>
        <span className="tabular font-medium text-fg">
          {formatNumber(quota.used)} / {formatNumber(quota.limit)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={quota.limit}
        aria-valuenow={Math.min(quota.used, quota.limit)}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className={clsx('h-full rounded-full', full ? 'bg-danger' : 'bg-primary')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
