import clsx from 'clsx'
import type { ReactNode } from 'react'

/** Nhóm nút chọn 1 (segmented control) — dùng cho lọc trạng thái, chuyển tab. */
export function Segmented<K extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: K
  onChange: (value: K) => void
  options: { value: K; label: ReactNode; count?: number }[]
  /** aria-label cho nhóm */
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={clsx(
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors duration-150',
              active ? 'bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg',
            )}
          >
            {o.label}
            {o.count !== undefined && o.count > 0 && (
              <span className="tabular rounded bg-danger px-1.5 text-xs text-white">{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
