import { Check, Copy, Download, QrCode } from 'lucide-react'
import { toDataURL } from 'qrcode'
import { useEffect, useRef, useState } from 'react'
import { formatNumber, formatVnd } from '../../lib/format'
import { CAMPAIGN_PLATFORM } from '../../lib/labels'
import type { CampaignPlatformStats } from '../../lib/types'
import { Button, IconButton } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { Modal } from '../ui/Modal'
import { Skeleton } from '../ui/States'
import { useToast } from '../ui/Toast'

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-subtle">{label}</dt>
      <dd className="tabular break-words text-sm font-medium text-fg">{value}</dd>
    </div>
  )
}

function QrModal({ stats, onClose }: { stats: CampaignPlatformStats | null; onClose: () => void }) {
  const toast = useToast()
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const url = stats?.url

  useEffect(() => {
    if (!url) return
    let cancelled = false
    setSrc(null)
    setFailed(false)
    toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: 'M' })
      .then((data) => !cancelled && setSrc(data))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [url])

  const label = stats ? CAMPAIGN_PLATFORM[stats.platform].label : ''

  const download = () => {
    if (!src || !stats) return
    const a = document.createElement('a')
    a.href = src
    a.download = `qr-${stats.code}.png`
    a.click()
    toast.success(`Đã tải QR ${label}`)
  }

  return (
    <Modal
      open={stats !== null}
      onClose={onClose}
      title={`QR link ${label}`}
      description="Quét mã để mở link theo dõi; lượt quét được tính vào nền tảng này."
      footer={
        <>
          <Button onClick={onClose}>Đóng</Button>
          <Button
            variant="primary"
            icon={<Download className="h-4 w-4" aria-hidden />}
            disabled={!src}
            onClick={download}
          >
            Tải QR (PNG)
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-64 w-64 items-center justify-center rounded-lg border border-border">
          {src ? (
            <img src={src} alt={`Mã QR của link ${label}: ${url}`} className="h-full w-full rounded-lg" />
          ) : failed ? (
            <p className="px-4 text-center text-sm text-danger">Không tạo được mã QR. Hãy đóng và thử lại.</p>
          ) : (
            <Skeleton className="h-full w-full" />
          )}
        </div>
        <p className="max-w-full break-all text-center font-mono text-xs text-fg-subtle">{url}</p>
      </div>
    </Modal>
  )
}

/** Mỗi nền tảng một dòng: link đầy đủ + nút copy/QR + số liệu của riêng nền tảng đó. */
export function PlatformLinksCard({
  platforms,
  loading,
}: {
  platforms: CampaignPlatformStats[] | undefined
  loading?: boolean
}) {
  const toast = useToast()
  const [copied, setCopied] = useState<string | null>(null)
  const [qr, setQr] = useState<CampaignPlatformStats | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async (p: CampaignPlatformStats) => {
    const label = CAMPAIGN_PLATFORM[p.platform].label
    try {
      await navigator.clipboard.writeText(p.url)
    } catch {
      toast.error('Không copy được. Hãy chọn link và copy thủ công.')
      return
    }
    toast.success(`Đã copy link ${label}`)
    setCopied(p.platform)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(null), 1800)
  }

  return (
    <Card>
      <CardHeader
        title="Link theo nền tảng"
        description="Dán đúng link vào từng nền tảng để số liệu không bị lẫn."
      />
      {loading || !platforms ? (
        <div className="space-y-3 p-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {platforms.map((p) => {
            const label = CAMPAIGN_PLATFORM[p.platform].label
            const isCopied = copied === p.platform
            return (
              <li key={p.platform} className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <p className="w-24 shrink-0 text-sm font-medium text-fg">{label}</p>
                  <code className="min-w-0 flex-1 truncate font-mono text-xs text-fg-muted" title={p.url}>
                    {p.url}
                  </code>
                  <IconButton label={isCopied ? `Đã copy link ${label}` : `Copy link ${label}`} onClick={() => copy(p)}>
                    {isCopied ? (
                      <Check className="h-4 w-4 text-success" aria-hidden />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden />
                    )}
                  </IconButton>
                  <IconButton label={`Xem QR link ${label}`} onClick={() => setQr(p)}>
                    <QrCode className="h-4 w-4" aria-hidden />
                  </IconButton>
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-6">
                  <Metric label="Click" value={formatNumber(p.clicks)} />
                  <Metric label="Người truy cập" value={formatNumber(p.uniqueVisitors)} />
                  <Metric label="Đăng ký" value={formatNumber(p.signups)} />
                  <Metric label="Quay lại" value={formatNumber(p.returningUsers ?? 0)} />
                  <Metric label="Mua Pro" value={formatNumber(p.proBuyers)} />
                  <Metric label="Doanh thu" value={formatVnd(p.revenue)} />
                </dl>
              </li>
            )
          })}
        </ul>
      )}
      <QrModal stats={qr} onClose={() => setQr(null)} />
    </Card>
  )
}
