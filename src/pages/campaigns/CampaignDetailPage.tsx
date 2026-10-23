import { Archive, ArchiveRestore, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCampaign, useUpdateCampaign } from '../../api/admin'
import { BreakdownCard } from '../../components/campaigns/BreakdownCard'
import { CampaignDailyChart } from '../../components/campaigns/CampaignDailyChart'
import { CampaignFormModal } from '../../components/campaigns/CampaignFormModal'
import { FunnelCard } from '../../components/campaigns/FunnelCard'
import { PlatformLinksCard } from '../../components/campaigns/PlatformLinksCard'
import { DateRangePicker } from '../../components/DateRangePicker'
import { PageHeader } from '../../components/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Modal } from '../../components/ui/Modal'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { useToast } from '../../components/ui/Toast'
import { errorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { CAMPAIGN_STATUS } from '../../lib/labels'
import type { CampaignDetail } from '../../lib/types'
import { useDateRange } from '../../lib/useDateRange'

/** Hộp xác nhận lưu trữ/khôi phục: nói rõ link cũ vẫn chạy nhưng chuyển về landing. */
function ArchiveModal({ campaign, open, onClose }: { campaign: CampaignDetail; open: boolean; onClose: () => void }) {
  const toast = useToast()
  const update = useUpdateCampaign()
  const restoring = campaign.archived

  const confirm = () =>
    update.mutate(
      {
        id: campaign.id,
        body: {
          name: campaign.name,
          destinationUrl: campaign.destinationUrl,
          note: campaign.note ?? undefined,
          archived: !restoring,
        },
      },
      {
        onSuccess: () => {
          toast.success(restoring ? 'Đã khôi phục chiến dịch' : 'Đã lưu trữ chiến dịch')
          onClose()
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    )

  return (
    <Modal
      open={open}
      onClose={update.isPending ? () => undefined : onClose}
      title={restoring ? 'Khôi phục chiến dịch?' : 'Lưu trữ chiến dịch?'}
      footer={
        <>
          <Button onClick={onClose} disabled={update.isPending}>
            Hủy
          </Button>
          <Button variant={restoring ? 'primary' : 'danger'} loading={update.isPending} onClick={confirm}>
            {restoring ? 'Khôi phục' : 'Lưu trữ'}
          </Button>
        </>
      }
    >
      {restoring ? (
        <p className="text-sm text-fg-muted">
          Cả 7 link của &ldquo;{campaign.name}&rdquo; sẽ chuyển tới trang đích đã đặt và ghi nhận click trở lại.
        </p>
      ) : (
        <div className="space-y-2 text-sm text-fg-muted">
          <p>
            Các link của &ldquo;{campaign.name}&rdquo; đã đăng trên mạng xã hội <strong className="text-fg">vẫn mở được</strong>,
            nhưng sẽ chuyển thẳng về trang landing và không ghi nhận click mới.
          </p>
          <p>Số liệu cũ được giữ nguyên. Bạn có thể khôi phục bất cứ lúc nào.</p>
        </div>
      )}
    </Modal>
  )
}

export default function CampaignDetailPage() {
  const { id } = useParams()
  const { range, setRange } = useDateRange()
  const campaign = useCampaign(id, range)
  const [editing, setEditing] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const c = campaign.data
  // Đang tải lại do đổi khoảng ngày: giữ dữ liệu cũ nhưng mờ đi
  const refreshing = campaign.isPlaceholderData

  if (campaign.error && !c) {
    return (
      <>
        <PageHeader title="Chiến dịch" backTo="/campaigns" backLabel="Danh sách chiến dịch" />
        <Card>
          <ErrorState error={campaign.error} onRetry={() => campaign.refetch()} />
        </Card>
      </>
    )
  }

  const status = c && CAMPAIGN_STATUS[c.archived ? 'archived' : 'active']

  return (
    <>
      <PageHeader
        backTo="/campaigns"
        backLabel="Danh sách chiến dịch"
        title={c ? c.name : <Skeleton className="h-7 w-48" />}
        description={
          c && status ? (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono">{c.slug}</span>
              <Badge tone={status.tone}>{status.label}</Badge>
              <span>Tạo lúc {formatDateTime(c.createdAt, 'utc')}</span>
            </span>
          ) : undefined
        }
        actions={
          <>
            <DateRangePicker value={range} onChange={setRange} />
            {c && (
              <>
                <Button icon={<Pencil className="h-4 w-4" aria-hidden />} onClick={() => setEditing(true)}>
                  Sửa
                </Button>
                <Button
                  icon={
                    c.archived ? (
                      <ArchiveRestore className="h-4 w-4" aria-hidden />
                    ) : (
                      <Archive className="h-4 w-4" aria-hidden />
                    )
                  }
                  onClick={() => setArchiving(true)}
                >
                  {c.archived ? 'Khôi phục' : 'Lưu trữ'}
                </Button>
              </>
            )}
          </>
        }
      />

      {c && (c.note || c.archived) && (
        <div className="mb-3 space-y-1 text-sm text-fg-muted">
          {c.archived && (
            <p>Chiến dịch đã lưu trữ: các link vẫn mở được nhưng chuyển về trang landing, không ghi nhận click mới.</p>
          )}
          {c.note && <p className="whitespace-pre-wrap break-words">Ghi chú: {c.note}</p>}
        </div>
      )}

      <div className={refreshing ? 'space-y-3 opacity-60 transition-opacity' : 'space-y-3'} aria-busy={refreshing}>
        <FunnelCard totals={c?.totals} loading={campaign.isPending} />
        <PlatformLinksCard platforms={c?.platforms} loading={campaign.isPending} />
        <CampaignDailyChart daily={c?.daily} loading={campaign.isPending} />
        <BreakdownCard platforms={c?.platforms} loading={campaign.isPending} />
      </div>

      {c && (
        <>
          <CampaignFormModal open={editing} onClose={() => setEditing(false)} campaign={c} />
          <ArchiveModal campaign={c} open={archiving} onClose={() => setArchiving(false)} />
        </>
      )}
    </>
  )
}
