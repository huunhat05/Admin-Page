// Tiện ích dùng chung cho Recharts: màu theo theme hiện tại + tooltip thống nhất.
import type { ReactNode } from 'react'
import type { TooltipProps } from 'recharts'
import { cssColor, useTheme } from '../lib/theme'

/** Màu chart đọc từ CSS token — gọi lại mỗi lần đổi theme (dùng `theme` làm dependency). */
// eslint-disable-next-line react-refresh/only-export-components
export function useChartColors() {
  const { theme } = useTheme()
  return {
    theme,
    series: [cssColor('chart-1'), cssColor('chart-2'), cssColor('chart-3'), cssColor('chart-4'), cssColor('chart-5')],
    primary: cssColor('chart-1'),
    primaryFill: cssColor('chart-1', 0.18),
    success: cssColor('success'),
    warning: cssColor('warning'),
    danger: cssColor('danger'),
    grid: cssColor('chart-grid'),
    axis: cssColor('fg-subtle'),
  }
}

/** Props chung cho trục: chữ nhỏ, không vạch. */
// eslint-disable-next-line react-refresh/only-export-components
export function axisProps(color: string) {
  return {
    tick: { fill: color, fontSize: 11 },
    tickLine: false,
    axisLine: false,
  } as const
}

/** Tooltip: tiêu đề = label đã format, mỗi dòng 1 series với chấm màu. */
export function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
}: TooltipProps<number, string> & {
  labelFormatter?: (label: string) => ReactNode
  valueFormatter?: (value: number, name: string) => ReactNode
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-fg">{labelFormatter ? labelFormatter(String(label)) : label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-fg-muted">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} aria-hidden />
          <span>{p.name}:</span>
          <span className="tabular font-medium text-fg">
            {valueFormatter ? valueFormatter(Number(p.value), String(p.name)) : p.value}
          </span>
        </p>
      ))}
    </div>
  )
}
