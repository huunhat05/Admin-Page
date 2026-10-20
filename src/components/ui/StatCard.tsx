import clsx from 'clsx'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatPercent } from '../../lib/format'
import { Skeleton } from './States'

export function StatCard({
  label,
  value,
  hint,
  delta,
  deltaLabel = 'so với kỳ trước',
  icon,
  loading,
  className,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  /** % thay đổi; null/undefined = không hiện */
  delta?: number | null
  deltaLabel?: string
  icon?: ReactNode
  loading?: boolean
  className?: string
}) {
  const up = (delta ?? 0) >= 0
  return (
    <div className={clsx('rounded-xl border border-border bg-surface p-4', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">{label}</p>
        {icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden>
            {icon}
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-28" />
      ) : (
        <p className="tabular mt-1 font-mono text-2xl font-semibold text-fg">{value}</p>
      )}
      {!loading && (delta !== undefined && delta !== null ? (
        <p className="mt-1 flex items-center gap-1 text-xs">
          <span className={clsx('inline-flex items-center font-medium', up ? 'text-success' : 'text-danger')}>
            {up ? <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /> : <ArrowDownRight className="h-3.5 w-3.5" aria-hidden />}
            {up ? '+' : ''}
            {formatPercent(delta)}
          </span>
          <span className="text-fg-subtle">{deltaLabel}</span>
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-fg-subtle">{hint}</p>
      ))}
    </div>
  )
}
