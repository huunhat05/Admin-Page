import clsx from 'clsx'
import type { ReactNode } from 'react'

export type BarTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral'

const FILL: Record<BarTone, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  neutral: 'bg-fg-subtle',
}

/** Một hàng: nhãn – thanh ngang – giá trị. Giá trị luôn hiển thị bằng chữ nên thanh chỉ là phần trang trí. */
export function MetricBar({
  label,
  percent,
  value,
  tone = 'primary',
  labelWidth = 'w-24',
}: {
  label: ReactNode
  /** 0–100 */
  percent: number
  value: ReactNode
  tone?: BarTone
  labelWidth?: string
}) {
  const pct = Math.max(0, Math.min(100, percent))
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className={clsx('shrink-0 text-fg-muted', labelWidth)}>{label}</span>
      <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={clsx('h-full rounded-full', FILL[tone])} style={{ width: `${pct}%` }} />
      </div>
      <span className="tabular shrink-0 text-right text-fg">{value}</span>
    </div>
  )
}
