import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { addDays, todayVn } from './format'

export interface DateRange {
  from: string
  to: string
}

/** Mặc định giống Backend: từ đầu tháng (lịch VN) tới hôm nay. */
export function defaultRange(): DateRange {
  const today = todayVn()
  return { from: `${today.slice(0, 8)}01`, to: today }
}

export type RangePreset = 'today' | '7d' | '30d' | 'thisMonth' | 'lastMonth' | '90d' | 'thisYear'

export const RANGE_PRESETS: { key: RangePreset; label: string }[] = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7d', label: '7 ngày' },
  { key: '30d', label: '30 ngày' },
  { key: 'thisMonth', label: 'Tháng này' },
  { key: 'lastMonth', label: 'Tháng trước' },
  { key: '90d', label: '90 ngày' },
  { key: 'thisYear', label: 'Năm nay' },
]

export function presetRange(preset: RangePreset): DateRange {
  const today = todayVn()
  switch (preset) {
    case 'today':
      return { from: today, to: today }
    case '7d':
      return { from: addDays(today, -6), to: today }
    case '30d':
      return { from: addDays(today, -29), to: today }
    case '90d':
      return { from: addDays(today, -89), to: today }
    case 'thisMonth':
      return defaultRange()
    case 'lastMonth': {
      const firstThisMonth = `${today.slice(0, 8)}01`
      const lastDayPrev = addDays(firstThisMonth, -1)
      return { from: `${lastDayPrev.slice(0, 8)}01`, to: lastDayPrev }
    }
    case 'thisYear':
      return { from: `${today.slice(0, 4)}-01-01`, to: today }
  }
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Khoảng ngày lưu trên URL (?from=&to=) để F5/chia sẻ link giữ nguyên bộ lọc. */
export function useDateRange() {
  const [params, setParams] = useSearchParams()
  const fromParam = params.get('from')
  const toParam = params.get('to')

  const range = useMemo<DateRange>(() => {
    if (fromParam && toParam && ISO_DATE.test(fromParam) && ISO_DATE.test(toParam)) {
      return { from: fromParam, to: toParam }
    }
    return defaultRange()
  }, [fromParam, toParam])

  const setRange = useCallback(
    (next: DateRange) => {
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          p.set('from', next.from)
          p.set('to', next.to)
          p.delete('page')
          return p
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return { range, setRange }
}
