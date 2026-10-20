import { useState } from 'react'
import { useGrantPro } from '../../api/admin'
import { errorMessage } from '../../lib/api'
import { Button } from '../ui/Button'
import { Field, Input, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

const CHIPS = [7, 30, 90, 365]

export function GrantProModal({
  open,
  onClose,
  accountId,
  isPro,
}: {
  open: boolean
  onClose: () => void
  accountId: string
  isPro: boolean
}) {
  const toast = useToast()
  const grant = useGrantPro()
  const [days, setDays] = useState('30')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()

  const submit = () => {
    const n = Number(days)
    if (!Number.isInteger(n) || n < 1 || n > 3660) return setError('Số ngày phải là số nguyên từ 1 đến 3660.')
    if (note.length > 255) return setError(undefined)
    setError(undefined)
    grant.mutate(
      { accountId, days: n, note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(`Đã cấp ${n} ngày Pro.`)
          onClose()
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cấp Pro"
      description={
        isPro
          ? 'Người dùng đang là Pro: số ngày sẽ được cộng nối tiếp sau ngày hết hạn hiện tại.'
          : 'Gói Pro bắt đầu tính từ bây giờ và kéo dài theo số ngày bạn nhập.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={grant.isPending} onClick={submit}>
            Cấp Pro
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Số ngày (1–3660)" error={error}>
          {(id, describedBy, invalid) => (
            <>
              <Input
                id={id}
                type="number"
                inputMode="numeric"
                min={1}
                max={3660}
                value={days}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                onChange={(e) => setDays(e.target.value)}
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {CHIPS.map((d) => (
                  <Button key={d} size="sm" variant={Number(days) === d ? 'primary' : 'secondary'} onClick={() => setDays(String(d))}>
                    {d} ngày
                  </Button>
                ))}
              </div>
            </>
          )}
        </Field>
        <Field
          label="Ghi chú (không bắt buộc)"
          hint={`${note.length}/255 ký tự`}
          error={note.length > 255 ? 'Ghi chú tối đa 255 ký tự.' : undefined}
        >
          {(id, describedBy, invalid) => (
            <Textarea
              id={id}
              value={note}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </Field>
      </div>
    </Modal>
  )
}
