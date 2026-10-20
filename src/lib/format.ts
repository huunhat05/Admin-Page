// Định dạng số/tiền/ngày giờ theo kiểu Việt Nam.

const VN_TZ = 'Asia/Ho_Chi_Minh'

const numberFmt = new Intl.NumberFormat('vi-VN')
const compactFmt = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 })

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return numberFmt.format(value)
}

/** 1.250.000 ₫ */
export function formatVnd(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return `${numberFmt.format(Math.round(value))} ₫`
}

/** 1,3 Tr ₫ — dùng cho trục chart */
export function formatVndCompact(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return `${compactFmt.format(value)} ₫`
}

export function formatCompact(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return compactFmt.format(value)
}

export function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`
}

/** 12,5% */
export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined) return '—'
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: digits })}%`
}

/**
 * Backend trả LocalDateTime không múi giờ: 'utc' = giờ UTC (created_at/updated_at),
 * 'vn' = đã là giờ Việt Nam (paid_at, expires_at, transaction_date, resolved_at...).
 */
export type TimeBasis = 'utc' | 'vn'

function toDate(value: string, basis: TimeBasis): Date {
  // Cắt phần nano giây để Date parse được, rồi gắn múi giờ theo quy ước
  const trimmed = value.replace(/(\.\d{3})\d+/, '$1')
  return new Date(basis === 'utc' ? `${trimmed}Z` : `${trimmed}+07:00`)
}

/** 20/10/2026 14:05 (giờ VN) */
export function formatDateTime(value: string | null | undefined, basis: TimeBasis): string {
  if (!value) return '—'
  const d = toDate(value, basis)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('vi-VN', {
    timeZone: VN_TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

/** 'YYYY-MM-DD' (LocalDate) → 20/10/2026 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const [y, m, d] = value.slice(0, 10).split('-')
  return d && m && y ? `${d}/${m}/${y}` : value
}

/** 'YYYY-MM-DD' → 20/10 — dùng cho trục chart theo ngày */
export function formatDayShort(value: string): string {
  const [, m, d] = value.slice(0, 10).split('-')
  return d && m ? `${d}/${m}` : value
}

/** "3 phút trước", "2 ngày trước"... */
export function formatRelative(value: string | null | undefined, basis: TimeBasis): string {
  if (!value) return '—'
  const diffSec = (Date.now() - toDate(value, basis).getTime()) / 1000
  const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })
  const abs = Math.abs(diffSec)
  if (abs < 60) return rtf.format(-Math.round(diffSec), 'second')
  if (abs < 3600) return rtf.format(-Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return rtf.format(-Math.round(diffSec / 3600), 'hour')
  return rtf.format(-Math.round(diffSec / 86400), 'day')
}

/** Ngày hôm nay theo lịch VN dạng YYYY-MM-DD */
export function todayVn(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: VN_TZ })
}

/** Cộng/trừ ngày cho chuỗi YYYY-MM-DD */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
