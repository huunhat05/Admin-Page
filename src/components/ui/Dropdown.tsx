import clsx from 'clsx'
import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { BadgeTone } from './Badge'

export interface DropdownOption<V extends string> {
  value: V
  label: ReactNode
  /** Chữ phụ bên phải (vd khoảng ngày của preset) */
  hint?: ReactNode
  /** Chấm màu trước nhãn — dùng cho lọc trạng thái */
  tone?: BadgeTone
  /** Kẻ vạch ngăn phía trên option này */
  separated?: boolean
}

const DOT: Record<BadgeTone, string> = {
  neutral: 'bg-fg-subtle',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
}

/**
 * Select tự vẽ thay cho <select> gốc (theo ui-ux-pro-max: không dùng native select).
 * Bàn phím: ↑/↓/Home/End di chuyển, Enter/Space chọn, Esc/Tab đóng; focus quay về nút sau khi chọn.
 */
export function Dropdown<V extends string>({
  value,
  onChange,
  options,
  label,
  icon,
  renderValue,
  align = 'start',
  className,
  menuClassName,
}: {
  value: V
  onChange: (value: V) => void
  options: DropdownOption<V>[]
  /** aria-label của nút (bắt buộc vì không có <label> hiển thị) */
  label: string
  icon?: ReactNode
  /** Tuỳ biến nội dung hiển thị trên nút */
  renderValue?: (selected: DropdownOption<V> | undefined) => ReactNode
  /** Căn menu theo mép trái/phải của nút */
  align?: 'start' | 'end'
  className?: string
  menuClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const id = useId()
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const selected = options.find((o) => o.value === value)

  // Đóng khi bấm ra ngoài
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  // Mở menu: focus vào list, cuộn tới option đang active
  useEffect(() => {
    if (open) listRef.current?.focus()
  }, [open])
  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const openMenu = () => {
    setActive(selectedIndex)
    setOpen(true)
  }

  const choose = (index: number) => {
    const opt = options[index]
    if (!opt) return
    setOpen(false)
    buttonRef.current?.focus()
    // Gọi cả khi chọn lại giá trị cũ (vd "Tùy chọn…" cần mở lại hộp chọn ngày)
    onChange(opt.value)
  }

  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openMenu()
    }
  }

  const onListKey = (e: KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActive((i) => Math.min(i + 1, options.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActive((i) => Math.max(i - 1, 0))
        break
      case 'Home':
        e.preventDefault()
        setActive(0)
        break
      case 'End':
        e.preventDefault()
        setActive(options.length - 1)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        choose(active)
        break
      case 'Escape':
        e.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
        break
      case 'Tab':
        setOpen(false)
        break
    }
  }

  return (
    <div ref={rootRef} className={clsx('relative', className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-label={label}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onButtonKey}
        className={clsx(
          'flex h-10 w-full cursor-pointer items-center gap-2 rounded-lg border bg-surface pl-3 pr-2.5 text-left text-sm text-fg transition-colors duration-150',
          open ? 'border-primary ring-2 ring-primary/25' : 'border-border hover:border-fg-subtle/60 hover:bg-muted/40',
        )}
      >
        {icon && (
          <span className="shrink-0 text-fg-subtle" aria-hidden>
            {icon}
          </span>
        )}
        <span className="flex min-w-0 flex-1 items-center gap-2 truncate">
          {renderValue ? (
            renderValue(selected)
          ) : (
            <>
              {selected?.tone && <span className={clsx('h-2 w-2 shrink-0 rounded-full', DOT[selected.tone])} aria-hidden />}
              <span className="truncate">{selected?.label}</span>
            </>
          )}
        </span>
        <ChevronDown
          className={clsx('h-4 w-4 shrink-0 text-fg-subtle transition-transform duration-200', open && 'rotate-180')}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
          className={clsx(
            'dropdown-menu absolute z-40 mt-1.5 max-h-80 min-w-full overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-xl shadow-black/10 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0',
            align === 'end' ? 'right-0 origin-top-right' : 'left-0 origin-top-left',
            menuClassName,
          )}
        >
          {options.map((o, i) => {
            const isSelected = o.value === value
            return (
              <li
                key={o.value}
                id={`${id}-opt-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onPointerMove={() => setActive(i)}
                onClick={() => choose(i)}
                className={clsx(
                  o.separated && 'mt-1 border-t border-border pt-1',
                )}
              >
                <span
                  className={clsx(
                    'flex cursor-pointer select-none items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm transition-colors duration-100',
                    i === active ? 'bg-muted text-fg' : 'text-fg-muted',
                    isSelected && 'font-medium text-fg',
                  )}
                >
                  {o.tone && <span className={clsx('h-2 w-2 shrink-0 rounded-full', DOT[o.tone])} aria-hidden />}
                  <span className="flex-1">{o.label}</span>
                  {o.hint && <span className="tabular pl-4 text-xs text-fg-subtle">{o.hint}</span>}
                  <Check
                    className={clsx('h-4 w-4 shrink-0 text-primary', isSelected ? 'opacity-100' : 'opacity-0')}
                    aria-hidden
                  />
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
