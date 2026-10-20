import { Badge } from '../ui/Badge'
import { ORDER_STATUS, RESOLUTION, TRANSACTION_STATUS } from '../../lib/labels'
import type { PaymentOrderStatus, PaymentResolution, PaymentTransactionStatus } from '../../lib/types'

export function TransactionStatusBadge({ status }: { status: PaymentTransactionStatus }) {
  const s = TRANSACTION_STATUS[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function OrderStatusBadge({ status }: { status: PaymentOrderStatus }) {
  const s = ORDER_STATUS[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function ResolutionBadge({ resolution }: { resolution: PaymentResolution }) {
  const s = RESOLUTION[resolution]
  return <Badge tone={s.tone}>{s.label}</Badge>
}
