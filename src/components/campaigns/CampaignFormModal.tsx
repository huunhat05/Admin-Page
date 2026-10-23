import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateCampaign, useUpdateCampaign } from '../../api/admin'
import { ApiError, errorMessage } from '../../lib/api'
import { LANDING_URL, SLUG_MAX, slugify, validateSlug, validateUrl } from '../../lib/campaign'
import { CAMPAIGN_PLATFORM, CAMPAIGN_PLATFORMS } from '../../lib/labels'
import type { CampaignSummary } from '../../lib/types'
import { Button } from '../ui/Button'
import { Field, Input, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

type FieldKey = 'name' | 'slug' | 'destinationUrl' | 'note'
type FieldErrors = Partial<Record<FieldKey, string>>

/** Chỉ cần các field sửa được; CampaignDetail cũng thỏa kiểu này. */
export type EditableCampaign = Pick<CampaignSummary, 'id' | 'slug' | 'name' | 'destinationUrl' | 'note' | 'archived'>

interface FormValues {
  name: string
  slug: string
  destinationUrl: string
  note: string
}

function CampaignForm({
  formId,
  campaign,
  serverErrors,
  onClearServerError,
  onSubmit,
}: {
  formId: string
  campaign?: EditableCampaign
  serverErrors: FieldErrors
  onClearServerError: (key: FieldKey) => void
  onSubmit: (values: FormValues) => void
}) {
  const editing = Boolean(campaign)
  const [name, setName] = useState(campaign?.name ?? '')
  const [slug, setSlug] = useState(campaign?.slug ?? '')
  // Slug tự sinh theo tên cho tới khi admin tự sửa tay
  const [slugTouched, setSlugTouched] = useState(false)
  const [destinationUrl, setDestinationUrl] = useState(
    campaign && campaign.destinationUrl !== LANDING_URL ? campaign.destinationUrl : '',
  )
  const [note, setNote] = useState(campaign?.note ?? '')
  const [errors, setErrors] = useState<FieldErrors>({})

  const err = (k: FieldKey) => errors[k] ?? serverErrors[k]

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: FieldErrors = {}
    if (!name.trim()) next.name = 'Nhập tên chiến dịch.'
    else if (name.trim().length > 120) next.name = 'Tên tối đa 120 ký tự.'
    if (!editing) {
      const slugErr = validateSlug(slug)
      if (slugErr) next.slug = slugErr
    }
    const urlErr = validateUrl(destinationUrl.trim())
    if (urlErr) next.destinationUrl = urlErr
    else if (destinationUrl.trim().length > 500) next.destinationUrl = 'URL tối đa 500 ký tự.'
    if (note.length > 500) next.note = 'Ghi chú tối đa 500 ký tự.'
    setErrors(next)
    if (Object.keys(next).length) return
    onSubmit({ name: name.trim(), slug, destinationUrl: destinationUrl.trim(), note: note.trim() })
  }

  const slugValid = !validateSlug(slug)

  return (
    <form id={formId} onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Tên chiến dịch" error={err('name')}>
        {(id, describedBy, invalid) => (
          <Input
            id={id}
            value={name}
            maxLength={120}
            placeholder="Ví dụ: Ra mắt T11"
            autoFocus
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onChange={(e) => {
              setName(e.target.value)
              if (!editing && !slugTouched) {
                setSlug(slugify(e.target.value))
                onClearServerError('slug')
              }
            }}
          />
        )}
      </Field>

      {!editing && (
        <Field
          label="Slug"
          error={err('slug')}
          hint={
            <>
              Dùng làm mã link và <span className="font-mono">utm_campaign</span>. Không đổi được sau khi tạo.
            </>
          }
        >
          {(id, describedBy, invalid) => (
            <Input
              id={id}
              value={slug}
              maxLength={SLUG_MAX}
              placeholder="ra-mat-t11"
              className="font-mono"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(e.target.value.toLowerCase())
                setErrors((prev) => ({ ...prev, slug: undefined }))
                onClearServerError('slug')
              }}
            />
          )}
        </Field>
      )}

      {!editing && (
        <div className="rounded-lg bg-muted/60 px-3 py-2.5">
          <p className="text-xs font-medium text-fg-muted">Mã link sẽ được tạo ({CAMPAIGN_PLATFORMS.length})</p>
          {slugValid ? (
            <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
              {CAMPAIGN_PLATFORMS.map((p) => (
                <li key={p} className="break-all font-mono text-xs text-fg">
                  {slug}-{CAMPAIGN_PLATFORM[p].code}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-xs text-fg-subtle">Nhập tên hoặc slug hợp lệ để xem trước.</p>
          )}
        </div>
      )}

      <Field
        label="Trang đích (không bắt buộc)"
        error={err('destinationUrl')}
        hint="Để trống để chuyển về trang landing mặc định."
      >
        {(id, describedBy, invalid) => (
          <Input
            id={id}
            type="url"
            inputMode="url"
            value={destinationUrl}
            maxLength={500}
            placeholder={LANDING_URL}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onChange={(e) => setDestinationUrl(e.target.value)}
          />
        )}
      </Field>

      <Field label="Ghi chú (không bắt buộc)" error={err('note')}>
        {(id, describedBy, invalid) => (
          <Textarea
            id={id}
            value={note}
            maxLength={500}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onChange={(e) => setNote(e.target.value)}
          />
        )}
      </Field>
    </form>
  )
}

/** Modal tạo chiến dịch (không truyền `campaign`) hoặc sửa tên/trang đích/ghi chú. */
export function CampaignFormModal({
  open,
  onClose,
  campaign,
}: {
  open: boolean
  onClose: () => void
  campaign?: EditableCampaign
}) {
  const formId = useId()
  const toast = useToast()
  const navigate = useNavigate()
  const create = useCreateCampaign()
  const update = useUpdateCampaign()
  const [serverErrors, setServerErrors] = useState<FieldErrors>({})
  const pending = create.isPending || update.isPending

  const close = () => {
    setServerErrors({})
    onClose()
  }

  const handleError = (e: unknown) => {
    if (e instanceof ApiError && e.code === 'campaign_slug_taken') {
      setServerErrors({ slug: 'Slug này đã được dùng. Hãy chọn slug khác.' })
      return
    }
    toast.error(errorMessage(e))
  }

  const submit = (v: FormValues) => {
    setServerErrors({})
    if (campaign) {
      update.mutate(
        {
          id: campaign.id,
          body: {
            name: v.name,
            destinationUrl: v.destinationUrl || undefined,
            note: v.note || undefined,
            archived: campaign.archived,
          },
        },
        {
          onSuccess: () => {
            toast.success('Đã cập nhật chiến dịch')
            close()
          },
          onError: handleError,
        },
      )
      return
    }
    create.mutate(
      {
        slug: v.slug,
        name: v.name,
        destinationUrl: v.destinationUrl || undefined,
        note: v.note || undefined,
      },
      {
        onSuccess: (created) => {
          toast.success('Đã tạo chiến dịch và 7 link theo dõi')
          close()
          navigate(`/campaigns/${created.id}`)
        },
        onError: handleError,
      },
    )
  }

  return (
    <Modal
      open={open}
      onClose={pending ? () => undefined : close}
      title={campaign ? 'Sửa chiến dịch' : 'Tạo chiến dịch'}
      description={
        campaign
          ? `Slug "${campaign.slug}" không đổi được, nên các link đã đăng vẫn hoạt động.`
          : 'Mỗi chiến dịch tự có 7 link riêng cho từng nền tảng để biết nguồn nào hiệu quả.'
      }
      footer={
        <>
          <Button onClick={close} disabled={pending}>
            Hủy
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={pending}>
            {campaign ? 'Lưu thay đổi' : 'Tạo chiến dịch'}
          </Button>
        </>
      }
    >
      <CampaignForm
        formId={formId}
        campaign={campaign}
        serverErrors={serverErrors}
        onClearServerError={(k) => setServerErrors((prev) => ({ ...prev, [k]: undefined }))}
        onSubmit={submit}
      />
    </Modal>
  )
}
