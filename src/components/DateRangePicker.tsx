import { CalendarDays } from 'lucide-react'
import { useEffect, useState } from 'react'
import { addDays, formatDate, formatDayShort, todayVn } from '../lib/format'
import { RANGE_PRESETS, presetRange, type DateRange } from '../lib/useDateRange'
import { Button } from './ui/Button'
import { Dropdown, type DropdownOption } from './ui/Dropdown'
import { Field, Input } from './ui/Field'
import { Modal } from './ui/Modal'

/** Backend giới hạn tối đa 366 ngày mỗi lần truy vấn. */
const MAX_DAYS = 366

function diffDays(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

export function DateRangePicker({ value, onChange }: { value: DateRange; onChange: (r: DateRange) => void }) {
  const matched = RANGE_PRESETS.find((p) => {
    const r = presetRange(p.key)
    return r.from === value.from && r.to === value.to
  })
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (open) {
      setDraft(value)
      setError(undefined)
    }
  }, [open, value])

  const apply = () => {
    if (draft.from > draft.to) return setError('Ngày bắt đầu phải trước ngày kết thúc.')
    if (diffDays(draft.from, draft.to) + 1 > MAX_DAYS) return setError(`Tối đa ${MAX_DAYS} ngày mỗi lần xem.`)
    onChange(draft)
    setOpen(false)
  }

  const options: DropdownOption<string>[] = [
    ...RANGE_PRESETS.map((p) => {
      const r = presetRange(p.key)
      return {
        value: p.key,
        label: p.label,
        hint: r.from === r.to ? formatDayShort(r.from) : `${formatDayShort(r.from)} – ${formatDayShort(r.to)}`,
      }
    }),
    { value: 'custom', label: 'Tùy chọn…', separated: true },
  ]

  return (
    <>
      <Dropdown
        label="Khoảng thời gian"
        value={matched?.key ?? 'custom'}
        options={options}
        align="end"
        icon={<CalendarDays className="h-4 w-4" />}
        className="w-full sm:w-auto"
        renderValue={() => (
          <span className="truncate">
            <span className="font-medium">{matched?.label ?? 'Tùy chọn'}</span>
            <span className="tabular ml-2 text-fg-subtle">
              {formatDate(value.from)} – {formatDate(value.to)}
            </span>
          </span>
        )}
        onChange={(key) => {
          if (key === 'custom') setOpen(true)
          else onChange(presetRange(key as (typeof RANGE_PRESETS)[number]['key']))
        }}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Chọn khoảng thời gian"
        description="Theo lịch Việt Nam, tối đa 366 ngày."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={apply}>
              Áp dụng
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Từ ngày">
            {(id) => (
              <Input
                id={id}
                type="date"
                value={draft.from}
                max={todayVn()}
                onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))}
              />
            )}
          </Field>
          <Field label="Đến ngày">
            {(id) => (
              <Input
                id={id}
                type="date"
                value={draft.to}
                max={addDays(todayVn(), 0)}
                onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
              />
            )}
          </Field>
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </Modal>
    </>
  )
}
