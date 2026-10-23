import { Crown, Lock, LockOpen, Sparkles, Star } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLockUser, useRevokePro, useUnlockUser, useUserDetail } from '../../api/admin'
import { PageHeader } from '../../components/PageHeader'
import { ReviewImages } from '../../components/ReviewImages'
import { GrantProModal } from '../../components/users/GrantProModal'
import { QuotaBar } from '../../components/users/QuotaBar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardBody, CardHeader, InfoRow } from '../../components/ui/Card'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Modal } from '../../components/ui/Modal'
import { Skeleton, ErrorState, EmptyState } from '../../components/ui/States'
import { useToast } from '../../components/ui/Toast'
import { errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { formatDate, formatDateTime, formatNumber, formatVnd } from '../../lib/format'
import { ACCOUNT_STATUS, BILLING_CYCLE, ORDER_STATUS, PLAN, SUBSCRIPTION_SOURCE } from '../../lib/labels'
import type { AdminPaymentOrder } from '../../lib/types'

type Confirm = 'revoke' | 'lock' | 'unlock' | null

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={i <= rating ? 'h-4 w-4 fill-warning text-warning' : 'h-4 w-4 text-fg-subtle'} aria-hidden />
      ))}
    </span>
  )
}

export default function UserDetailPage() {
  const { accountId } = useParams<{ accountId: string }>()
  const navigate = useNavigate()
  const { me } = useAuth()
  const toast = useToast()
  const detail = useUserDetail(accountId)
  const revoke = useRevokePro()
  const lock = useLockUser()
  const unlock = useUnlockUser()
  const [grantOpen, setGrantOpen] = useState(false)
  const [confirm, setConfirm] = useState<Confirm>(null)

  if (detail.error) {
    return (
      <>
        <PageHeader title="Chi tiết người dùng" backTo="/users" backLabel="Danh sách người dùng" />
        <Card>
          <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
        </Card>
      </>
    )
  }

  const d = detail.data
  if (!d || !accountId) {
    return (
      <>
        <PageHeader title="Chi tiết người dùng" backTo="/users" backLabel="Danh sách người dùng" />
        <div className="grid gap-3 lg:grid-cols-2" aria-busy="true">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </>
    )
  }

  const { user, entitlements: ent } = d
  const isSelf = me?.id === user.id
  const isPro = ent.plan === 'PRO'
  const locked = user.status === 'LOCKED'

  const run = (mutate: (o: { onSuccess: () => void; onError: (e: Error) => void }) => void, okMsg: string) =>
    mutate({
      onSuccess: () => {
        toast.success(okMsg)
        setConfirm(null)
      },
      onError: (err) => toast.error(errorMessage(err)),
    })

  const orderColumns: Column<AdminPaymentOrder>[] = [
    {
      key: 'code',
      header: 'Mã đơn',
      cell: (o) => <span className="font-mono text-xs">{o.orderCode}</span>,
    },
    { key: 'cycle', header: 'Chu kỳ', hideOnMobile: true, cell: (o) => `${BILLING_CYCLE[o.cycle]} · ${o.days} ngày` },
    { key: 'amount', header: 'Số tiền', align: 'right', className: 'tabular', cell: (o) => formatVnd(o.amount) },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (o) => <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>,
    },
    {
      key: 'created',
      header: 'Tạo lúc',
      hideOnMobile: true,
      className: 'tabular whitespace-nowrap text-fg-muted',
      cell: (o) => formatDateTime(o.createdAt, 'utc'),
    },
  ]

  return (
    <>
      <PageHeader
        title={user.fullName || user.email}
        description={user.email}
        backTo="/users"
        backLabel="Danh sách người dùng"
        actions={
          <>
            <Button variant="primary" icon={<Crown className="h-4 w-4" aria-hidden />} onClick={() => setGrantOpen(true)}>
              Cấp Pro
            </Button>
            {isPro && (
              <Button variant="secondary" onClick={() => setConfirm('revoke')}>
                Thu hồi Pro
              </Button>
            )}
            {locked ? (
              <Button icon={<LockOpen className="h-4 w-4" aria-hidden />} onClick={() => setConfirm('unlock')}>
                Mở khóa
              </Button>
            ) : (
              <Button
                variant="danger"
                icon={<Lock className="h-4 w-4" aria-hidden />}
                disabled={isSelf}
                title={isSelf ? 'Không thể khóa chính tài khoản của bạn' : undefined}
                onClick={() => setConfirm('lock')}
              >
                Khóa tài khoản
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader title="Hồ sơ" />
          <CardBody>
            <dl className="divide-y divide-border">
              <InfoRow label="Email">
                <span className="break-all">{user.email}</span>
              </InfoRow>
              <InfoRow label="Họ tên">{user.fullName || '—'}</InfoRow>
              <InfoRow label="Ngày sinh">{formatDate(d.dob)}</InfoRow>
              <InfoRow label="Giới tính">{d.gender ?? '—'}</InfoRow>
              <InfoRow label="Vai trò">
                <span className="inline-flex flex-wrap justify-end gap-1">
                  {d.roles.length ? d.roles.map((r) => <Badge key={r}>{r}</Badge>) : '—'}
                </span>
              </InfoRow>
              <InfoRow label="Trạng thái">
                <Badge tone={ACCOUNT_STATUS[user.status].tone}>{ACCOUNT_STATUS[user.status].label}</Badge>
              </InfoRow>
              <InfoRow label="Đăng nhập Google">{user.google ? <Badge tone="info">Có</Badge> : 'Không'}</InfoRow>
              <InfoRow label="Xác thực email lúc">
                <span className="tabular">{formatDateTime(d.emailVerifiedAt, 'utc')}</span>
              </InfoRow>
              <InfoRow label="Tạo lúc">
                <span className="tabular">{formatDateTime(user.createdAt, 'utc')}</span>
              </InfoRow>
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Gói dịch vụ"
            actions={
              <Link to={`/ai-usage/${user.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                <Sparkles className="h-4 w-4" aria-hidden />
                Xem chi phí AI
              </Link>
            }
          />
          <CardBody className="space-y-4">
            <dl className="divide-y divide-border">
              <InfoRow label="Gói">
                <Badge tone={PLAN[ent.plan].tone}>{PLAN[ent.plan].label}</Badge>
              </InfoRow>
              <InfoRow label="Nguồn">{ent.source ? SUBSCRIPTION_SOURCE[ent.source] : '—'}</InfoRow>
              <InfoRow label="Hết hạn">
                <span className="tabular">{formatDateTime(ent.expiresAt, 'vn')}</span>
              </InfoRow>
              <InfoRow label="Lịch sử ghi nhớ">
                {ent.historyDays === 0 ? 'Không giới hạn' : `${formatNumber(ent.historyDays)} ngày`}
              </InfoRow>
            </dl>
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">Hạn mức hôm nay</p>
              <QuotaBar label="Phân tích ảnh" quota={ent.photoAnalysis} />
              <QuotaBar label="Gợi ý món" quota={ent.suggestion} />
              <QuotaBar label="AI Coach" quota={ent.coach} />
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Đơn hàng gần đây" description={`${formatNumber(user.paidOrders)} đơn đã trả · tổng ${formatVnd(user.totalPaid)}`} />
          <DataTable
            columns={orderColumns}
            rows={d.recentOrders}
            rowKey={(o) => o.id}
            onRowClick={(o) => navigate(`/payments/orders/${o.orderCode}`)}
            rowLabel={(o) => `Xem chi tiết đơn ${o.orderCode}`}
            empty={<EmptyState title="Chưa có đơn hàng" description="Người dùng này chưa tạo đơn thanh toán nào." />}
          />
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Đánh giá" />
          <CardBody>
            {d.review ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <Stars rating={d.review.rating} />
                  <span className="tabular text-xs text-fg-subtle">
                    {formatDateTime(d.review.updatedAt, 'utc')}
                    {d.review.platform && ` · ${d.review.platform}`}
                    {d.review.appVersion && ` · v${d.review.appVersion}`}
                  </span>
                </div>
                <p className="text-sm text-fg">{d.review.comment || <span className="text-fg-subtle">Không có nhận xét.</span>}</p>
                <ReviewImages images={d.review.images} onReload={detail.refetch} size="sm" />
              </div>
            ) : (
              <p className="text-sm text-fg-subtle">Chưa đánh giá</p>
            )}
          </CardBody>
        </Card>
      </div>

      <GrantProModal open={grantOpen} onClose={() => setGrantOpen(false)} accountId={user.id} isPro={isPro} />

      <Modal
        open={confirm === 'revoke'}
        onClose={() => setConfirm(null)}
        title="Thu hồi Pro"
        description="Người dùng sẽ về gói Free ngay lập tức, mất quyền lợi Pro dù gói chưa hết hạn."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Hủy
            </Button>
            <Button variant="danger" loading={revoke.isPending} onClick={() => run((o) => revoke.mutate(user.id, o), 'Đã thu hồi Pro.')}>
              Thu hồi Pro
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-muted">
          Thu hồi Pro của <strong className="text-fg">{user.email}</strong>? Tiền đã thanh toán (nếu có) không được hoàn tự động.
        </p>
      </Modal>

      <Modal
        open={confirm === 'lock'}
        onClose={() => setConfirm(null)}
        title="Khóa tài khoản"
        description="Người dùng sẽ bị đăng xuất khỏi mọi thiết bị trong khoảng 5 phút và không thể đăng nhập lại."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Hủy
            </Button>
            <Button variant="danger" loading={lock.isPending} onClick={() => run((o) => lock.mutate(user.id, o), 'Đã khóa tài khoản.')}>
              Khóa tài khoản
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-muted">
          Khóa tài khoản <strong className="text-fg">{user.email}</strong>? Bạn có thể mở khóa lại bất cứ lúc nào.
        </p>
      </Modal>

      <Modal
        open={confirm === 'unlock'}
        onClose={() => setConfirm(null)}
        title="Mở khóa tài khoản"
        description="Người dùng có thể đăng nhập và sử dụng ứng dụng trở lại."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Hủy
            </Button>
            <Button variant="primary" loading={unlock.isPending} onClick={() => run((o) => unlock.mutate(user.id, o), 'Đã mở khóa tài khoản.')}>
              Mở khóa
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-muted">
          Mở khóa tài khoản <strong className="text-fg">{user.email}</strong>?
        </p>
      </Modal>
    </>
  )
}
