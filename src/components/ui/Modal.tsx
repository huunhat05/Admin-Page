import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { IconButton } from './Button'

/** Dialog dùng thẻ <dialog> gốc: tự có focus trap, Esc để đóng, nền mờ. */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg'
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressedOnBackdrop = useRef(false)

  const isOutside = (e: { clientX: number; clientY: number }) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return false
    return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom
  }

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // Chỉ đóng khi nhấn VÀ thả chuột đều trên nền mờ (ngoài khung). Popup gốc của trình duyệt
      // (lịch <input type="date">) nằm ngoài DOM: kéo thanh cuộn rồi thả ra ngoài khung sẽ bắn click
      // vào <dialog> dù không hề nhấn trên nền → không được đóng.
      onPointerDown={(e) => {
        pressedOnBackdrop.current = e.target === ref.current && isOutside(e)
      }}
      onClick={(e) => {
        const shouldClose = pressedOnBackdrop.current && e.target === ref.current && isOutside(e)
        pressedOnBackdrop.current = false
        if (shouldClose) onClose()
      }}
      className={`m-auto w-[calc(100%-32px)] rounded-xl border border-border bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/50 ${
        size === 'lg' ? 'max-w-2xl' : 'max-w-lg'
      }`}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 id={titleId} className="text-base font-semibold">
                {title}
              </h2>
              {description && <p className="mt-1 text-sm text-fg-subtle">{description}</p>}
            </div>
            <IconButton label="Đóng" onClick={onClose} className="-mr-2 -mt-1">
              <X className="h-4 w-4" aria-hidden />
            </IconButton>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-border px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}
