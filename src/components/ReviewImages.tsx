import clsx from 'clsx'
import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from './ui/Button'
import type { ReviewImage } from '../lib/types'

const MAX_IMAGES = 3

/** Lightbox dùng <dialog> gốc: focus trap + Esc có sẵn; tự khoá cuộn nền và trả focus khi đóng. */
function Lightbox({
  images,
  start,
  onClose,
  onReload,
}: {
  images: ReviewImage[]
  start: number
  onClose: () => void
  onReload: () => Promise<unknown>
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  // Lưu url đã lỗi (thay vì cờ chung) để tự hết lỗi khi refetch trả url mới.
  const [broken, setBroken] = useState<string[]>([])
  const [reloading, setReloading] = useState(false)
  const count = images.length
  const current = images[index]
  const url = current?.url ?? null

  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      document.body.style.overflow = prevOverflow
      dialog?.close()
      opener?.focus()
    }
  }, [])

  const go = (step: number) => setIndex((i) => (i + step + count) % count)
  const isBroken = !url || broken.includes(url)

  const reload = async () => {
    setReloading(true)
    try {
      await onReload()
    } finally {
      setReloading(false)
    }
  }

  return (
    <dialog
      ref={ref}
      aria-label="Xem ảnh đính kèm"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onKeyDown={(e) => {
        if (count < 2) return
        if (e.key === 'ArrowLeft') go(-1)
        if (e.key === 'ArrowRight') go(1)
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-white backdrop:bg-black/85"
    >
      {/* Nhấn vào vùng tối quanh ảnh (không phải ảnh/nút) thì đóng */}
      <div
        className="flex h-full w-full items-center justify-center gap-2 p-4"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div className="absolute right-3 top-3 flex items-center gap-2">
          {count > 1 && (
            <span className="tabular rounded-lg bg-black/60 px-2.5 py-1 text-sm" aria-live="polite">
              {index + 1}/{count}
            </span>
          )}
          <IconButton label="Đóng" onClick={onClose} className="bg-black/60 text-white hover:bg-black/80 hover:text-white">
            <X className="h-5 w-5" aria-hidden />
          </IconButton>
        </div>

        {count > 1 && (
          <IconButton
            label="Ảnh trước"
            onClick={() => go(-1)}
            className="h-11 w-11 shrink-0 bg-black/60 text-white hover:bg-black/80 hover:text-white"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden />
          </IconButton>
        )}

        {isBroken ? (
          <div role="alert" className="flex max-w-sm flex-col items-center gap-3 rounded-xl bg-surface p-6 text-center text-fg">
            <ImageOff className="h-8 w-8 text-fg-subtle" aria-hidden />
            <p className="text-sm">Ảnh đã hết hạn xem, tải lại trang để xem lại</p>
            <Button variant="primary" size="sm" loading={reloading} onClick={reload}>
              Tải lại
            </Button>
          </div>
        ) : (
          <img
            key={url}
            src={url}
            alt={`Ảnh đính kèm ${index + 1}`}
            onError={() => setBroken((b) => [...b, url])}
            className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain"
          />
        )}

        {count > 1 && (
          <IconButton
            label="Ảnh sau"
            onClick={() => go(1)}
            className="h-11 w-11 shrink-0 bg-black/60 text-white hover:bg-black/80 hover:text-white"
          >
            <ChevronRight className="h-6 w-6" aria-hidden />
          </IconButton>
        )}
      </div>
    </dialog>
  )
}

/** Hàng ảnh thu nhỏ của một đánh giá; bấm vào để mở lightbox. `onReload` refetch query chứa url presigned. */
export function ReviewImages({
  images,
  onReload,
  size = 'md',
  className,
}: {
  images: ReviewImage[] | undefined
  onReload: () => Promise<unknown>
  size?: 'sm' | 'md'
  className?: string
}) {
  const [open, setOpen] = useState<number | null>(null)
  const list = (images ?? []).slice(0, MAX_IMAGES)
  if (list.length === 0) return null
  const box = size === 'sm' ? 'h-12 w-12' : 'h-16 w-16'

  return (
    <div className={clsx('flex flex-wrap items-center gap-2', className)}>
      {list.map((img, i) => (
        <button
          key={img.key}
          type="button"
          onClick={() => setOpen(i)}
          aria-label={`Xem ảnh đính kèm ${i + 1}`}
          className={clsx(
            box,
            'flex shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-border bg-muted transition-opacity duration-150 hover:opacity-80',
          )}
        >
          {img.url ? (
            <img
              src={img.url}
              alt={`Ảnh đính kèm ${i + 1}`}
              loading="lazy"
              className="h-full w-full object-cover"
              // Url hết hạn: ẩn ảnh lỗi, lightbox sẽ hướng dẫn tải lại
              onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
            />
          ) : (
            <ImageOff className="h-5 w-5 text-fg-subtle" aria-hidden />
          )}
        </button>
      ))}
      <span className="text-xs text-fg-subtle">
        <span className="tabular">{list.length}</span> ảnh
      </span>
      {open !== null && <Lightbox images={list} start={open} onClose={() => setOpen(null)} onReload={onReload} />}
    </div>
  )
}
