import clsx from 'clsx'
import { ArrowRight, BadgePercent, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { Field, Input } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { ErrorState, Skeleton } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { useFirstPurchasePromotion, useUpdateFirstPurchasePromotion } from '../api/admin'
import { errorMessage } from '../lib/api'
import { formatDateTime, formatVnd } from '../lib/format'
import type { FirstPurchasePromotion } from '../lib/types'

const MIN_PERCENT = 1
const MAX_PERCENT = 90

/** Cùng công thức làm tròn với backend (PricingServiceImpl.discounted). */
const discounted = (amount: number, percent: number) => Math.round((amount * (100 - percent)) / 100)

export default function PromotionsPage() {
  const query = useFirstPurchasePromotion()
  return (
    <>
      <PageHeader title="Khuyến mãi" description="Ưu đãi hiển thị trong app và webapp ở màn Snaf Pro và Thanh toán." />
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.data ? (
        <FirstPurchaseCard promo={query.data} />
      ) : (
        <Card>
          <CardBody className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </CardBody>
        </Card>
      )}
    </>
  )
}

function FirstPurchaseCard({ promo }: { promo: FirstPurchasePromotion }) {
  const update = useUpdateFirstPurchasePromotion()
  const toast = useToast()
  const [percentText, setPercentText] = useState(String(promo.discountPercent))
  const [confirmToggle, setConfirmToggle] = useState(false)

  // Server trả giá trị mới (sau khi lưu / tải lại) → đồng bộ ô nhập.
  useEffect(() => setPercentText(String(promo.discountPercent)), [promo.discountPercent])

  const percent = Number(percentText)
  const percentValid = Number.isInteger(percent) && percent >= MIN_PERCENT && percent <= MAX_PERCENT
  const percentError = percentText !== '' && !percentValid ? `Nhập số nguyên từ ${MIN_PERCENT} đến ${MAX_PERCENT}.` : undefined
  const dirty = percentValid && percent !== promo.discountPercent
  const previewPercent = percentValid ? percent : promo.discountPercent

  function save(body: { enabled: boolean; discountPercent: number }, message: string, after?: () => void) {
    update.mutate(body, {
      onSuccess: () => {
        toast.success(message)
        after?.()
      },
      onError: (err) => toast.error(errorMessage(err)),
    })
  }

  const nextEnabled = !promo.enabled

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <BadgePercent className="h-4 w-4 text-primary" aria-hidden />
              Giảm giá lần nạp đầu
              <Badge tone={promo.enabled ? 'success' : 'neutral'}>{promo.enabled ? 'Đang bật' : 'Đang tắt'}</Badge>
            </span>
          }
          description="Áp dụng cho gói tháng, với người dùng chưa từng thanh toán thành công."
          actions={
            <Switch
              checked={promo.enabled}
              label="Bật giảm giá lần nạp đầu"
              disabled={update.isPending}
              onToggle={() => setConfirmToggle(true)}
            />
          }
        />
        <CardBody className="space-y-5">
          <form
            className="flex flex-wrap items-start gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (!dirty) return
              save({ enabled: promo.enabled, discountPercent: percent }, `Đã đổi mức giảm thành ${percent}%.`)
            }}
          >
            <Field
              label="Mức giảm (%)"
              hint={`Từ ${MIN_PERCENT} đến ${MAX_PERCENT}%.`}
              error={percentError}
              className="w-40"
            >
              {(id, describedBy, invalid) => (
                <Input
                  id={id}
                  type="number"
                  inputMode="numeric"
                  min={MIN_PERCENT}
                  max={MAX_PERCENT}
                  step={1}
                  value={percentText}
                  onChange={(e) => setPercentText(e.target.value)}
                  aria-describedby={describedBy}
                  aria-invalid={invalid || undefined}
                  className="tabular"
                />
              )}
            </Field>
            <Button type="submit" variant="primary" className="mt-7" disabled={!dirty} loading={update.isPending && dirty}>
              Lưu mức giảm
            </Button>
          </form>

          <div className="rounded-lg border border-border bg-muted/40 p-4">
            <p className="text-xs font-medium text-fg-subtle">Người dùng đủ điều kiện sẽ thấy</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-sm text-fg-subtle line-through tabular">{formatVnd(promo.monthlyAmount)}</span>
              <ArrowRight className="h-4 w-4 text-fg-subtle" aria-hidden />
              <span className="font-mono text-2xl font-semibold text-fg tabular">
                {formatVnd(discounted(promo.monthlyAmount, previewPercent))}
              </span>
              <Badge tone="primary">-{previewPercent}% lần đầu</Badge>
            </div>
            <p className="mt-1 text-xs text-fg-subtle">Gói tháng · gói năm giữ nguyên giá.</p>
          </div>

          <p className="text-xs text-fg-subtle">Cập nhật lần cuối: {formatDateTime(promo.updatedAt, 'vn')}</p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Quy tắc áp dụng" />
        <CardBody>
          <ul className="space-y-3 text-sm text-fg-muted">
            {[
              'Chỉ giảm gói tháng, gói năm luôn giữ giá gốc.',
              'Chỉ người chưa từng có đơn thanh toán thành công. Người được admin tặng Pro vẫn được giảm.',
              'Giá chốt lúc tạo đơn: tắt ưu đãi không đổi giá các mã QR đang chờ (hết hạn sau 15 phút).',
              'Sau khi thanh toán 1 đơn giảm giá, các đơn giảm giá khác đang chờ của người đó tự hủy.',
              'App và webapp tải giá mới mỗi lần mở màn Snaf Pro, không cần cập nhật app.',
            ].map((rule) => (
              <li key={rule} className="flex gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <Modal
        open={confirmToggle}
        onClose={() => setConfirmToggle(false)}
        title={nextEnabled ? 'Bật giảm giá lần nạp đầu' : 'Tắt giảm giá lần nạp đầu'}
        description={
          nextEnabled
            ? `Người dùng chưa từng thanh toán sẽ trả ${formatVnd(discounted(promo.monthlyAmount, promo.discountPercent))} thay vì ${formatVnd(promo.monthlyAmount)} cho gói tháng, áp dụng ngay.`
            : `Gói tháng trở về ${formatVnd(promo.monthlyAmount)} cho mọi người ngay lập tức. Mã QR giảm giá đang chờ vẫn giữ giá cũ đến khi hết hạn.`
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmToggle(false)}>
              Hủy
            </Button>
            <Button
              variant={nextEnabled ? 'primary' : 'danger'}
              loading={update.isPending}
              onClick={() =>
                save(
                  { enabled: nextEnabled, discountPercent: promo.discountPercent },
                  nextEnabled ? 'Đã bật giảm giá lần nạp đầu.' : 'Đã tắt giảm giá lần nạp đầu.',
                  () => setConfirmToggle(false),
                )
              }
            >
              {nextEnabled ? 'Bật ưu đãi' : 'Tắt ưu đãi'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-muted">
          Mức giảm hiện tại: <span className="font-medium text-fg">{promo.discountPercent}%</span>
        </p>
      </Modal>
    </div>
  )
}

/** Công tắc bật/tắt (role="switch"), vùng chạm 44px. */
function Switch({
  checked,
  label,
  disabled,
  onToggle,
}: {
  checked: boolean
  label: string
  disabled?: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className="inline-flex h-11 cursor-pointer items-center rounded-full px-1 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        className={clsx(
          'relative inline-block h-6 w-11 rounded-full transition-colors duration-200',
          checked ? 'bg-primary' : 'bg-border',
        )}
      >
        <span
          className={clsx(
            'absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform duration-200 motion-reduce:transition-none',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  )
}
