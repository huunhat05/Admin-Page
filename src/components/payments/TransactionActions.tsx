import { AlertTriangle } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useMatchCandidates, useMatchTransaction, useResolveTransaction } from '../../api/admin'
import { errorMessage } from '../../lib/api'
import { formatNumber, formatVnd } from '../../lib/format'
import type { AdminPaymentOrder, AdminPaymentTransaction } from '../../lib/types'
import { Button } from '../ui/Button'
import { Checkbox, Field, Input, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { ErrorState, Skeleton } from '../ui/States'
import { useToast } from '../ui/Toast'

function Warning({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="flex gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  )
}

/** 0 = khớp, âm = thiếu, dương = dư (kèm chữ để không phân biệt chỉ bằng màu). */
export function DiffLabel({ diff }: { diff: number }) {
  if (diff === 0) return <span className="font-medium text-success">Khớp</span>
  if (diff < 0) return <span className="font-medium text-danger">Thiếu {formatVnd(-diff)}</span>
  return <span className="font-medium text-info">Dư {formatVnd(diff)}</span>
}

// ---------- Gán vào đơn ----------

function MatchModal({ tx, onClose }: { tx: AdminPaymentTransaction; onClose: () => void }) {
  const toast = useToast()
  const candidates = useMatchCandidates(tx.id)
  const match = useMatchTransaction()
  const [selected, setSelected] = useState('')
  const [manual, setManual] = useState('')
  const [accept, setAccept] = useState(false)
  const [note, setNote] = useState('')
  const [step, setStep] = useState<'select' | 'confirm'>('select')

  const manualCode = manual.trim().toUpperCase()
  const orderCode = manualCode || selected
  const order: AdminPaymentOrder | undefined = candidates.data?.find((o) => o.orderCode === orderCode)
  const diff = order ? tx.amount - order.amount : null
  const underpaid = diff !== null && diff < 0
  // Chưa biết giá đơn (nhập tay) thì để admin tự quyết định
  const unknownPrice = Boolean(orderCode) && !order
  const needAccept = underpaid || unknownPrice
  const canContinue = Boolean(orderCode) && (!underpaid || accept)

  const submit = () =>
    match.mutate(
      { id: tx.id, body: { orderCode, acceptUnderpaid: needAccept && accept, note: note.trim() || undefined } },
      {
        onSuccess: () => {
          toast.success(`Đã gán giao dịch vào đơn ${orderCode}`)
          onClose()
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={step === 'select' ? 'Gán giao dịch vào đơn' : 'Xác nhận gán đơn'}
      description={`Giao dịch ${formatVnd(tx.amount)} sẽ được dùng để thanh toán cho đơn bạn chọn.`}
      footer={
        step === 'select' ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Hủy
            </Button>
            <Button variant="primary" disabled={!canContinue} onClick={() => setStep('confirm')}>
              Tiếp tục
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={() => setStep('select')} disabled={match.isPending}>
              Quay lại
            </Button>
            <Button variant="danger" loading={match.isPending} onClick={submit}>
              Xác nhận gán đơn
            </Button>
          </>
        )
      }
    >
      {step === 'select' ? (
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-fg">Đơn gợi ý (chưa thanh toán)</legend>
            {candidates.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : candidates.error ? (
              <ErrorState error={candidates.error} onRetry={() => candidates.refetch()} />
            ) : candidates.data.length === 0 ? (
              <p className="text-sm text-fg-subtle">Không có đơn nào chưa thanh toán. Hãy nhập mã đơn thủ công bên dưới.</p>
            ) : (
              <ul className="max-h-60 space-y-1.5 overflow-y-auto">
                {candidates.data.map((o) => {
                  const d = tx.amount - o.amount
                  const checked = !manualCode && selected === o.orderCode
                  return (
                    <li key={o.id}>
                      <label
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors duration-150 hover:bg-muted ${
                          checked ? 'border-primary bg-primary-soft' : 'border-border'
                        }`}
                      >
                        <input
                          type="radio"
                          name="candidate"
                          className="h-4 w-4 cursor-pointer accent-[rgb(var(--primary))]"
                          checked={checked}
                          onChange={() => {
                            setSelected(o.orderCode)
                            setManual('')
                          }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block font-mono text-xs text-fg">{o.orderCode}</span>
                          <span className="block truncate text-xs text-fg-subtle">
                            {o.fullName} · {o.email}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="tabular block">{formatVnd(o.amount)}</span>
                          <span className="tabular block text-xs">
                            <DiffLabel diff={d} />
                          </span>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
          </fieldset>

          <Field label="Hoặc nhập mã đơn thủ công" hint="Ví dụ SNAF1A2B3C4D. Đơn phải chưa thanh toán.">
            {(id, desc) => (
              <Input
                id={id}
                aria-describedby={desc}
                className="font-mono uppercase"
                value={manual}
                onChange={(e) => {
                  setManual(e.target.value)
                  if (e.target.value) setSelected('')
                }}
                placeholder="SNAF…"
                autoComplete="off"
              />
            )}
          </Field>

          {underpaid && <Warning>Giao dịch thiếu {formatVnd(-(diff ?? 0))} so với giá đơn.</Warning>}
          {diff !== null && diff > 0 && (
            <Warning>
              Giao dịch dư {formatVnd(diff)}. Đơn vẫn được kích hoạt, giao dịch chuyển sang trạng thái “Chuyển dư” và vẫn nằm
              trong hàng đợi để bạn hoàn phần dư.
            </Warning>
          )}
          {needAccept && (
            <Checkbox
              checked={accept}
              onChange={(e) => setAccept(e.target.checked)}
              label="Chấp nhận chuyển thiếu"
              description={
                unknownPrice
                  ? 'Chỉ cần tick nếu số tiền nhỏ hơn giá đơn. Người dùng vẫn nhận đủ ngày Pro của gói.'
                  : 'Người dùng vẫn nhận ĐỦ ngày Pro của gói dù chuyển thiếu. Bắt buộc tick để tiếp tục.'
              }
            />
          )}

          <Field label="Ghi chú" hint="Nên ghi lý do gán để đối chiếu sau này.">
            {(id, desc) => (
              <Textarea id={id} aria-describedby={desc} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            )}
          </Field>
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          <dl className="space-y-1 rounded-lg bg-muted px-3 py-2">
            <div className="flex justify-between gap-4">
              <dt className="text-fg-subtle">Đơn</dt>
              <dd className="font-mono text-xs">{orderCode}</dd>
            </div>
            {order && (
              <>
                <div className="flex justify-between gap-4">
                  <dt className="text-fg-subtle">Người dùng</dt>
                  <dd className="min-w-0 truncate text-right">
                    {order.fullName} ({order.email})
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-fg-subtle">Giá đơn</dt>
                  <dd className="tabular">{formatVnd(order.amount)}</dd>
                </div>
              </>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-fg-subtle">Tiền nhận</dt>
              <dd className="tabular">{formatVnd(tx.amount)}</dd>
            </div>
          </dl>
          <p className="text-fg">
            {order ? (
              <>
                Người dùng <strong>{order.fullName}</strong> sẽ được cộng{' '}
                <strong className="tabular">{formatNumber(order.days)} ngày</strong> Pro. Đơn chuyển sang “Đã thanh toán”.
              </>
            ) : (
              <>Người dùng của đơn sẽ được cộng ngày Pro theo gói của đơn và đơn chuyển sang “Đã thanh toán”.</>
            )}{' '}
            Thao tác này <strong>không thể hoàn tác</strong>.
          </p>
          {underpaid && <Warning>Chấp nhận thiếu {formatVnd(-(diff ?? 0))}: người dùng vẫn nhận đủ Pro.</Warning>}
          {diff !== null && diff > 0 && (
            <Warning>
              Dư {formatVnd(diff)}: giao dịch sẽ được đánh dấu “Chuyển dư” và còn trong hàng đợi để hoàn tiền phần dư.
            </Warning>
          )}
        </div>
      )}
    </Modal>
  )
}

// ---------- Hoàn tiền ----------

function RefundModal({ tx, maxRefund, onClose }: { tx: AdminPaymentTransaction; maxRefund: number; onClose: () => void }) {
  const toast = useToast()
  const resolve = useResolveTransaction()
  const [amount, setAmount] = useState(String(maxRefund))
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()

  const submit = () => {
    const n = Number(amount)
    if (!Number.isInteger(n) || n < 1) return setError('Số tiền hoàn phải là số nguyên từ 1 ₫ trở lên.')
    if (n > maxRefund) return setError(`Số tiền hoàn tối đa ${formatVnd(maxRefund)}.`)
    setError(undefined)
    resolve.mutate(
      { id: tx.id, body: { resolution: 'REFUNDED', refundedAmount: n, note: note.trim() || undefined } },
      {
        onSuccess: () => {
          toast.success('Đã ghi nhận hoàn tiền')
          onClose()
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Ghi nhận đã hoàn tiền"
      description="Chỉ xác nhận sau khi bạn đã chuyển tiền trả lại khách qua app ngân hàng. Hệ thống không tự chuyển tiền."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={resolve.isPending} onClick={submit}>
            Xác nhận đã hoàn
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label="Số tiền đã hoàn (₫)"
          error={error}
          hint={`Tối đa ${formatVnd(maxRefund)}${tx.status === 'OVERPAID' ? ' (phần chuyển dư)' : ' (toàn bộ giao dịch)'}.`}
        >
          {(id, desc, invalid) => (
            <Input
              id={id}
              aria-describedby={desc}
              aria-invalid={invalid}
              type="number"
              inputMode="numeric"
              min={1}
              max={maxRefund}
              step={1}
              className="tabular"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          )}
        </Field>
        <Field label="Ghi chú" hint="Nên ghi mã giao dịch hoàn hoặc thời điểm chuyển.">
          {(id, desc) => (
            <Textarea id={id} aria-describedby={desc} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
          )}
        </Field>
      </div>
    </Modal>
  )
}

// ---------- Bỏ qua ----------

function DismissModal({ tx, onClose }: { tx: AdminPaymentTransaction; onClose: () => void }) {
  const toast = useToast()
  const resolve = useResolveTransaction()
  const [note, setNote] = useState('')

  const submit = () =>
    resolve.mutate(
      { id: tx.id, body: { resolution: 'DISMISSED', note: note.trim() || undefined } },
      {
        onSuccess: () => {
          toast.success('Đã bỏ qua giao dịch')
          onClose()
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )

  return (
    <Modal
      open
      onClose={onClose}
      title="Bỏ qua giao dịch"
      description={
        tx.status === 'OVERPAID'
          ? `Giữ lại phần dư, không hoàn cho khách. Giao dịch rời khỏi hàng đợi và vẫn tính đủ ${formatVnd(tx.amount)} vào tiền thực nhận.`
          : `Giao dịch ${formatVnd(tx.amount)} rời khỏi hàng đợi và không tính vào tiền thực nhận. Dùng cho chuyển khoản thử hoặc không cần xử lý.`
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={resolve.isPending} onClick={submit}>
            Xác nhận bỏ qua
          </Button>
        </>
      }
    >
      <Field label="Ghi chú (nên điền)" hint="Ví dụ: chuyển khoản thử, đã xử lý ngoài hệ thống.">
        {(id, desc) => (
          <Textarea id={id} aria-describedby={desc} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        )}
      </Field>
    </Modal>
  )
}

// ---------- Panel ----------

export function TransactionActions({ tx }: { tx: AdminPaymentTransaction }) {
  const [modal, setModal] = useState<'match' | 'refund' | 'dismiss' | null>(null)
  const close = () => setModal(null)
  const isOver = tx.status === 'OVERPAID'
  const maxRefund = isOver ? Math.max(tx.amount - (tx.orderAmount ?? 0), 0) : tx.amount

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {!isOver && (
          <Button variant="primary" onClick={() => setModal('match')}>
            Gán vào đơn
          </Button>
        )}
        <Button onClick={() => setModal('refund')} disabled={maxRefund < 1}>
          Đã hoàn tiền
        </Button>
        <Button variant="ghost" onClick={() => setModal('dismiss')}>
          Bỏ qua
        </Button>
      </div>
      {isOver && (
        <p className="text-xs text-fg-subtle">Giao dịch chuyển dư không thể gán lại: hoàn phần dư cho khách, hoặc bỏ qua nếu giữ lại phần dư.</p>
      )}
      {modal === 'match' && <MatchModal tx={tx} onClose={close} />}
      {modal === 'refund' && <RefundModal tx={tx} maxRefund={maxRefund} onClose={close} />}
      {modal === 'dismiss' && <DismissModal tx={tx} onClose={close} />}
    </div>
  )
}
