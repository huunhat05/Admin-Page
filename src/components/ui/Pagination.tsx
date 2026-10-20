import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatNumber } from '../../lib/format'
import { IconButton } from './Button'

/** page bắt đầu từ 0 như Backend. */
export function Pagination({
  page,
  totalPages,
  totalElements,
  onChange,
}: {
  page: number
  totalPages: number
  totalElements: number
  onChange: (page: number) => void
}) {
  if (totalElements === 0) return null
  return (
    <nav
      aria-label="Phân trang"
      className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-sm text-fg-subtle"
    >
      <span>
        Tổng <span className="tabular font-medium text-fg">{formatNumber(totalElements)}</span>
      </span>
      <div className="flex items-center gap-1">
        <IconButton label="Trang trước" disabled={page <= 0} onClick={() => onChange(page - 1)} className="disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </IconButton>
        <span className="tabular min-w-[64px] text-center">
          {page + 1} / {Math.max(totalPages, 1)}
        </span>
        <IconButton
          label="Trang sau"
          disabled={page >= totalPages - 1}
          onClick={() => onChange(page + 1)}
          className="disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </IconButton>
      </div>
    </nav>
  )
}
