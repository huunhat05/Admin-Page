// Kiểu dữ liệu khớp DTO của Backend (modules admin, billing, review, aiusage, subscription).
// Quy ước giờ: field ghi chú "UTC" là LocalDateTime UTC không múi giờ (BaseEntity created_at/updated_at);
// field ghi chú "VN" là giờ Việt Nam không múi giờ. Hiển thị bằng formatDateTime(value, 'utc' | 'vn').

export type AccountStatus = 'ACTIVE' | 'UNVERIFIED' | 'LOCKED'
export type Plan = 'FREE' | 'PRO'
export type BillingCycle = 'MONTHLY' | 'YEARLY'
export type SubscriptionSource = 'ADMIN' | 'PAYMENT'
export type PaymentOrderStatus = 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELED'
export type PaymentTransactionStatus =
  | 'MATCHED'
  | 'UNMATCHED'
  | 'UNDERPAID'
  | 'DUPLICATE'
  | 'OVERPAID'
  | 'IGNORED'
export type PaymentResolution = 'MANUAL_MATCHED' | 'REFUNDED' | 'DISMISSED'

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface Me {
  id: string
  fullName: string
  email: string
  status: AccountStatus
  roles: string[]
}

// ---------- Dashboard ----------

export interface DashboardOverview {
  today: string
  revenueToday: number
  /** Đơn PAID hôm nay (giờ VN); backend cũ không có → undefined. */
  paidOrdersToday?: number
  revenueThisMonth: number
  paidOrdersThisMonth: number
  activePro: number
  activePaying: number
  newUsersToday: number
  dau: number
  /** Đơn PENDING còn hạn (user đang ở màn QR). */
  pendingOrders: number
  /** Giao dịch cần đối soát chưa xử lý (mọi thời điểm). */
  reconciliationCount: number
  reconciliationAmount: number
  reviewCount: number
  reviewAverage: number | null
  negativeReviewsLast7Days: number
}

export interface DashboardRevenue {
  from: string
  to: string
  /** Tổng giá đơn PAID trong kỳ theo ngày thanh toán (VN). */
  revenue: number
  paidOrders: number
  payingUsers: number
  arppu: number | null
  previousRevenue: number
  previousPaidOrders: number
  revenueChangePercent: number | null
  newPayingUsers: number
  renewalOrders: number
  /** Tiền thực vào tài khoản (trừ giao dịch DISMISSED). */
  cashReceived: number
  cashRefunded: number
  cashNet: number
  aiCostVnd: number
  /** revenue − aiCostVnd */
  netRevenue: number
  byCycle: { cycle: BillingCycle; orders: number; revenue: number }[]
  checkout: {
    created: number
    paid: number
    expired: number
    canceled: number
    pending: number
    /** paid / created (%) */
    paidRate: number | null
    byStatus: Record<PaymentOrderStatus, number>
  }
  daily: { date: string; orders: number; revenue: number }[]
}

export interface DashboardSubscribers {
  from: string
  to: string
  activePro: number
  activePaying: number
  /** Đang Pro nhưng chưa từng trả tiền (admin tặng). */
  activeGifted: number
  activatedUsers: number
  everPaid: number
  /** everPaid / activatedUsers (%) */
  conversionRate: number | null
  newPayingUsers: number
  renewalOrders: number
  churnedUsers: number
  expiringWithinDays: number
  expiringSoon: number
}

export interface ExpiringSubscriber {
  accountId: string
  email: string
  fullName: string
  /** VN */
  expiresAt: string
  /** false = Pro do admin tặng */
  paying: boolean
  /** VN */
  lastPaidAt: string | null
}

export interface DashboardUsers {
  from: string
  to: string
  totalAccounts: number
  byStatus: Record<AccountStatus, number>
  googleAccounts: number
  emailAccounts: number
  newUsers: number
  previousNewUsers: number
  newUsersChangePercent: number | null
  /** 24h / 7 ngày / 30 ngày gần nhất tính tới lúc gọi */
  dau: number
  wau: number
  mau: number
  /** dau / mau (%) */
  stickiness: number | null
  daily: { date: string; newUsers: number; activeUsers: number }[]
}

// ---------- Users ----------

export interface AdminUser {
  id: string
  email: string
  fullName: string
  status: AccountStatus
  google: boolean
  /** UTC */
  createdAt: string
  plan: Plan
  /** VN */
  proExpiresAt: string | null
  paidOrders: number
  totalPaid: number
}

export interface Quota {
  limit: number
  used: number
  remaining: number
}

export interface Entitlements {
  plan: Plan
  source: SubscriptionSource | null
  /** VN */
  expiresAt: string | null
  photoAnalysis: Quota
  suggestion: Quota
  coach: Quota
  /** 0 = không giới hạn */
  historyDays: number
  coachHistoryDays: number
}

export interface AdminUserDetail {
  user: AdminUser
  dob: string | null
  gender: string | null
  roles: string[]
  /** UTC */
  emailVerifiedAt: string | null
  entitlements: Entitlements
  recentOrders: AdminPaymentOrder[]
  review: Review | null
}

// ---------- Payments ----------

export interface AdminPaymentOrder {
  id: string
  orderCode: string
  accountId: string
  email: string
  fullName: string
  cycle: BillingCycle
  amount: number
  days: number
  status: PaymentOrderStatus
  /** UTC */
  createdAt: string
  /** VN */
  expiresAt: string | null
  /** VN */
  paidAt: string | null
  /** VN */
  canceledAt: string | null
  sepayTransactionId: number | null
  /** Chỉ có ở API gợi ý: tiền giao dịch − giá đơn */
  amountDiff: number | null
}

export interface AdminPaymentTransaction {
  id: string
  sepayId: number
  status: PaymentTransactionStatus
  /** status cần đối soát VÀ chưa có resolution */
  needsAction: boolean
  amount: number
  content: string | null
  gateway: string | null
  referenceCode: string | null
  /** VN */
  transactionDate: string | null
  /** UTC (lúc nhận webhook) */
  createdAt: string
  orderId: string | null
  orderCode: string | null
  orderAmount: number | null
  accountId: string | null
  email: string | null
  resolution: PaymentResolution | null
  refundedAmount: number | null
  resolvedBy: string | null
  resolvedByEmail: string | null
  /** VN */
  resolvedAt: string | null
  resolutionNote: string | null
  /** Chỉ có ở API chi tiết */
  rawPayload: string | null
}

export interface AdminPaymentOrderDetail {
  order: AdminPaymentOrder
  transactions: AdminPaymentTransaction[]
}

export interface MatchTransactionRequest {
  orderCode: string
  /** Bắt buộc true khi tiền giao dịch < giá đơn */
  acceptUnderpaid: boolean
  note?: string
}

export interface ResolveTransactionRequest {
  resolution: 'REFUNDED' | 'DISMISSED'
  /** Chỉ dùng với REFUNDED; bỏ trống = phần dư (OVERPAID) hoặc toàn bộ */
  refundedAmount?: number
  note?: string
}

// ---------- Reviews ----------

export interface ReviewImage {
  key: string
  /** Presigned URL, hết hạn sau ~60 phút; null khi backend không ký được */
  url: string | null
}

export interface Review {
  id: string
  accountId: string
  email: string | null
  fullName: string | null
  rating: number
  comment: string | null
  appVersion: string | null
  platform: string | null
  /** Tối đa 3 ảnh; backend cũ không trả field này → coi như [] */
  images?: ReviewImage[]
  /** UTC */
  createdAt: string
  /** UTC */
  updatedAt: string
}

export interface ReviewSummary {
  from: string
  to: string
  overallCount: number
  overallAverage: number | null
  /** "1".."5" → số đánh giá */
  overallDistribution: Record<string, number>
  periodCount: number
  periodAverage: number | null
  /** 4–5 sao */
  periodPositive: number
  /** 1–2 sao */
  periodNegative: number
  daily: { date: string; count: number; average: number | null }[]
}

// ---------- AI usage ----------

export interface AiUsageSummary {
  from: string
  to: string
  totalCalls: number
  successCalls: number
  noFoodCalls: number
  failedCalls: number
  cacheHitCalls: number
  promptTokens: number
  cachedTokens: number
  outputTokens: number
  thinkingTokens: number
  totalTokens: number
  costUsd: number
  costVnd: number
  activeUsers: number
  daily: { date: string; calls: number; totalTokens: number; costUsd: number; costVnd: number }[]
}

export interface AiUsageUser {
  accountId: string
  email: string
  fullName: string
  calls: number
  successCalls: number
  noFoodCalls: number
  failedCalls: number
  cacheHitCalls: number
  totalTokens: number
  costUsd: number
  costVnd: number
  /** UTC */
  lastUsedAt: string | null
}

export interface AiUsageLogItem {
  id: string
  /** UTC */
  createdAt: string
  status: string
  model: string | null
  promptTokens: number | null
  cachedTokens: number | null
  outputTokens: number | null
  thinkingTokens: number | null
  totalTokens: number | null
  costUsd: number | null
  costVnd: number | null
  latencyMs: number | null
  hasNote: boolean | null
  errorCode: string | null
}

export interface AiUsageUserLogs {
  user: { accountId: string; email: string; fullName: string }
  totals: AiUsageUser
  logs: PageResponse<AiUsageLogItem>
}

// ---------- Campaigns (link theo dõi chiến dịch) ----------

export type CampaignPlatform = 'FACEBOOK' | 'TIKTOK' | 'INSTAGRAM' | 'ZALO' | 'YOUTUBE' | 'GOOGLE' | 'OTHER'
export type CampaignDevice = 'ANDROID' | 'IOS' | 'DESKTOP' | 'OTHER'

/** Dòng ở danh sách; các số đã tính trong khoảng ngày (from/to). */
export interface CampaignSummary {
  id: string
  slug: string
  name: string
  destinationUrl: string
  note: string | null
  archived: boolean
  /** UTC */
  createdAt: string
  clicks: number
  uniqueVisitors: number
  signups: number
  /** Tài khoản cũ đăng nhập qua link trong kỳ (không tính vào signups); backend cũ có thể không trả */
  returningUsers?: number
  proBuyers: number
  revenue: number
}

export interface CampaignTotals {
  /** Chỉ tính click hợp lệ (đã loại bot và click lặp trong 30 phút) */
  clicks: number
  uniqueVisitors: number
  botClicks: number
  signups: number
  /** Tài khoản cũ đăng nhập qua link trong kỳ (không tính vào signups); backend cũ có thể không trả */
  returningUsers?: number
  verifiedSignups: number
  proBuyers: number
  revenue: number
}

export interface CampaignPlatformStats {
  platform: CampaignPlatform
  code: string
  /** Link đầy đủ để dán lên MXH */
  url: string
  clicks: number
  uniqueVisitors: number
  signups: number
  returningUsers?: number
  proBuyers: number
  revenue: number
  devices: Record<CampaignDevice, number>
  /** Click mở trong webview của app MXH (FBAN, Zalo, TikTok...) */
  inAppClicks: number
}

export interface CampaignDaily {
  /** yyyy-MM-dd, lịch VN; chỉ có ngày phát sinh click */
  date: string
  byPlatform: Partial<Record<CampaignPlatform, number>>
}

export interface CampaignDetail {
  id: string
  slug: string
  name: string
  destinationUrl: string
  note: string | null
  archived: boolean
  /** UTC */
  createdAt: string
  from: string
  to: string
  totals: CampaignTotals
  /** Đủ 7 nền tảng, đúng thứ tự enum */
  platforms: CampaignPlatformStats[]
  daily: CampaignDaily[]
}

export interface CreateCampaignRequest {
  slug: string
  name: string
  destinationUrl?: string
  note?: string
}

export interface UpdateCampaignRequest {
  name: string
  destinationUrl?: string
  note?: string
  archived: boolean
}

/** GET/PUT /admin/promotions/first-purchase — giảm giá lần nạp đầu (chỉ gói tháng). updatedAt: giờ VN. */
export interface FirstPurchasePromotion {
  enabled: boolean
  discountPercent: number
  monthlyAmount: number
  discountedAmount: number
  updatedAt: string | null
}
