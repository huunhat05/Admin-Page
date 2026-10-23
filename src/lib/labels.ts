// Nhãn tiếng Việt + tông màu Badge cho các enum của Backend.
import type {
  AccountStatus,
  BillingCycle,
  CampaignDevice,
  CampaignPlatform,
  PaymentOrderStatus,
  PaymentResolution,
  PaymentTransactionStatus,
  Plan,
  SubscriptionSource,
} from './types'
import type { BadgeTone } from '../components/ui/Badge'

type LabelMap<K extends string> = Record<K, { label: string; tone: BadgeTone }>

export const ACCOUNT_STATUS: LabelMap<AccountStatus> = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  UNVERIFIED: { label: 'Chưa xác thực', tone: 'neutral' },
  LOCKED: { label: 'Đã khóa', tone: 'danger' },
}

export const PLAN: LabelMap<Plan> = {
  FREE: { label: 'Free', tone: 'neutral' },
  PRO: { label: 'Pro', tone: 'primary' },
}

export const SUBSCRIPTION_SOURCE: Record<SubscriptionSource, string> = {
  ADMIN: 'Admin tặng',
  PAYMENT: 'Thanh toán',
}

export const BILLING_CYCLE: Record<BillingCycle, string> = {
  MONTHLY: 'Tháng',
  YEARLY: 'Năm',
}

export const ORDER_STATUS: LabelMap<PaymentOrderStatus> = {
  PENDING: { label: 'Chờ thanh toán', tone: 'warning' },
  PAID: { label: 'Đã thanh toán', tone: 'success' },
  EXPIRED: { label: 'Hết hạn', tone: 'neutral' },
  CANCELED: { label: 'Đã hủy', tone: 'neutral' },
}

export const TRANSACTION_STATUS: LabelMap<PaymentTransactionStatus> = {
  MATCHED: { label: 'Đã khớp', tone: 'success' },
  UNMATCHED: { label: 'Không khớp đơn', tone: 'danger' },
  UNDERPAID: { label: 'Chuyển thiếu', tone: 'warning' },
  DUPLICATE: { label: 'Trả trùng', tone: 'warning' },
  OVERPAID: { label: 'Chuyển dư', tone: 'info' },
  IGNORED: { label: 'Bỏ qua (tự động)', tone: 'neutral' },
}

/** Giải thích ngắn cho admin biết cần làm gì với từng trạng thái cần đối soát. */
export const TRANSACTION_STATUS_HINT: Partial<Record<PaymentTransactionStatus, string>> = {
  UNMATCHED: 'Nội dung chuyển khoản không chứa mã đơn hợp lệ. Gán tay vào đúng đơn, hoàn tiền hoặc bỏ qua.',
  UNDERPAID: 'Khách chuyển ít hơn giá đơn. Có thể gán chấp nhận thiếu, hoặc hoàn tiền.',
  DUPLICATE: 'Đơn đã được thanh toán trước đó, đây là lần chuyển thêm. Thường cần hoàn tiền.',
  OVERPAID: 'Đơn đã được kích hoạt, khách chuyển dư. Hoàn phần dư, hoặc bỏ qua nếu giữ lại phần dư.',
}

export const RESOLUTION: LabelMap<PaymentResolution> = {
  MANUAL_MATCHED: { label: 'Gán tay', tone: 'success' },
  REFUNDED: { label: 'Đã hoàn tiền', tone: 'info' },
  DISMISSED: { label: 'Đã bỏ qua', tone: 'neutral' },
}

export const CAMPAIGN_PLATFORMS: CampaignPlatform[] = [
  'FACEBOOK',
  'TIKTOK',
  'INSTAGRAM',
  'ZALO',
  'YOUTUBE',
  'GOOGLE',
  'OTHER',
]

/** `code` là hậu tố của mã link: `{slug}-{code}`, khớp Backend. */
export const CAMPAIGN_PLATFORM: Record<CampaignPlatform, { label: string; code: string }> = {
  FACEBOOK: { label: 'Facebook', code: 'fb' },
  TIKTOK: { label: 'TikTok', code: 'tt' },
  INSTAGRAM: { label: 'Instagram', code: 'ig' },
  ZALO: { label: 'Zalo', code: 'zl' },
  YOUTUBE: { label: 'YouTube', code: 'yt' },
  GOOGLE: { label: 'Google', code: 'gg' },
  OTHER: { label: 'Khác', code: 'kh' },
}

export const CAMPAIGN_DEVICES: CampaignDevice[] = ['ANDROID', 'IOS', 'DESKTOP', 'OTHER']

export const CAMPAIGN_DEVICE: Record<CampaignDevice, string> = {
  ANDROID: 'Android',
  IOS: 'iOS',
  DESKTOP: 'Máy tính',
  OTHER: 'Khác',
}

export const CAMPAIGN_STATUS = {
  active: { label: 'Đang chạy', tone: 'success' },
  archived: { label: 'Đã lưu trữ', tone: 'neutral' },
} as const satisfies Record<string, { label: string; tone: BadgeTone }>
