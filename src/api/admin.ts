// Hook React Query cho mọi API admin. Trang chỉ gọi hook ở đây, không gọi api() trực tiếp.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { DateRange } from '../lib/useDateRange'
import type {
  AccountStatus,
  AdminPaymentOrder,
  AdminPaymentOrderDetail,
  AdminPaymentTransaction,
  AdminUser,
  AdminUserDetail,
  AiUsageSummary,
  AiUsageUser,
  AiUsageUserLogs,
  CampaignDetail,
  CampaignSummary,
  CreateCampaignRequest,
  DashboardOverview,
  DashboardRevenue,
  DashboardSubscribers,
  DashboardUsers,
  Entitlements,
  FirstPurchasePromotion,
  ExpiringSubscriber,
  MatchTransactionRequest,
  PageResponse,
  PaymentOrderStatus,
  PaymentTransactionStatus,
  Plan,
  ResolveTransactionRequest,
  Review,
  ReviewSummary,
  UpdateCampaignRequest,
} from '../lib/types'

const PAGE_SIZE = 20

// ---------- Dashboard ----------

/** Tự làm mới mỗi 60s để badge đối soát/đơn chờ luôn mới. */
export function useOverview() {
  return useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: () => api<DashboardOverview>('/admin/dashboard/overview'),
    refetchInterval: 60_000,
  })
}

export function useRevenue(range: DateRange) {
  return useQuery({
    queryKey: ['dashboard', 'revenue', range],
    queryFn: () => api<DashboardRevenue>('/admin/dashboard/revenue', { query: { ...range } }),
    placeholderData: keepPreviousData,
  })
}

export function useSubscribers(range: DateRange, expiringDays = 7) {
  return useQuery({
    queryKey: ['dashboard', 'subscribers', range, expiringDays],
    queryFn: () =>
      api<DashboardSubscribers>('/admin/dashboard/subscribers', { query: { ...range, expiringDays } }),
    placeholderData: keepPreviousData,
  })
}

export function useExpiringSubscribers(days: number, page: number) {
  return useQuery({
    queryKey: ['dashboard', 'expiring', days, page],
    queryFn: () =>
      api<PageResponse<ExpiringSubscriber>>('/admin/dashboard/subscribers/expiring', {
        query: { days, page, size: PAGE_SIZE },
      }),
    placeholderData: keepPreviousData,
  })
}

export function useUserStats(range: DateRange) {
  return useQuery({
    queryKey: ['dashboard', 'users', range],
    queryFn: () => api<DashboardUsers>('/admin/dashboard/users', { query: { ...range } }),
    placeholderData: keepPreviousData,
  })
}

// ---------- Users ----------

export interface UserFilter {
  q?: string
  status?: AccountStatus | ''
  plan?: Plan | ''
  page: number
}

export function useUsers(filter: UserFilter) {
  return useQuery({
    queryKey: ['users', filter],
    queryFn: () =>
      api<PageResponse<AdminUser>>('/admin/users', { query: { ...filter, size: PAGE_SIZE } }),
    placeholderData: keepPreviousData,
  })
}

export function useUserDetail(accountId: string | undefined) {
  return useQuery({
    queryKey: ['users', 'detail', accountId],
    queryFn: () => api<AdminUserDetail>(`/admin/users/${accountId}`),
    enabled: Boolean(accountId),
  })
}

function useInvalidateUser() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['users'] })
    qc.invalidateQueries({ queryKey: ['dashboard'] })
  }
}

export function useLockUser() {
  const invalidate = useInvalidateUser()
  return useMutation({
    mutationFn: (accountId: string) => api<AdminUser>(`/admin/users/${accountId}/lock`, { method: 'POST' }),
    onSuccess: invalidate,
  })
}

export function useUnlockUser() {
  const invalidate = useInvalidateUser()
  return useMutation({
    mutationFn: (accountId: string) => api<AdminUser>(`/admin/users/${accountId}/unlock`, { method: 'POST' }),
    onSuccess: invalidate,
  })
}

/** Cấp Pro tay: nối tiếp sau hạn hiện tại nếu đang Pro. days 1–3660. */
export function useGrantPro() {
  const invalidate = useInvalidateUser()
  return useMutation({
    mutationFn: ({ accountId, days, note }: { accountId: string; days: number; note?: string }) =>
      api<Entitlements>(`/admin/subscriptions/${accountId}`, { method: 'POST', body: { days, note } }),
    onSuccess: invalidate,
  })
}

export function useRevokePro() {
  const invalidate = useInvalidateUser()
  return useMutation({
    mutationFn: (accountId: string) => api<Entitlements>(`/admin/subscriptions/${accountId}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
}

// ---------- Payments ----------

export interface OrderFilter {
  /** Có thể nhiều trạng thái, phân cách dấu phẩy */
  status?: PaymentOrderStatus | string
  from: string
  to: string
  /** Mã đơn / email / họ tên */
  q?: string
  page: number
}

export function useOrders(filter: OrderFilter, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['payments', 'orders', filter],
    queryFn: () =>
      api<PageResponse<AdminPaymentOrder>>('/admin/payments/orders', { query: { ...filter, size: PAGE_SIZE } }),
    placeholderData: keepPreviousData,
  })
}

export function useOrderDetail(orderCode: string | undefined) {
  return useQuery({
    queryKey: ['payments', 'order', orderCode],
    queryFn: () => api<AdminPaymentOrderDetail>(`/admin/payments/orders/${orderCode}`),
    enabled: Boolean(orderCode),
  })
}

export interface TransactionFilter {
  status?: PaymentTransactionStatus | string
  /** true = chỉ giao dịch cần xử lý chưa resolve */
  needsAction: boolean
  /** Bỏ trống cả 2 khi needsAction = true → Backend trả toàn bộ tồn đọng (mọi thời điểm) */
  from?: string
  to?: string
  page: number
}

export function useTransactions(filter: TransactionFilter, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['payments', 'transactions', filter],
    queryFn: () =>
      api<PageResponse<AdminPaymentTransaction>>('/admin/payments/transactions', {
        query: { ...filter, size: PAGE_SIZE },
      }),
    placeholderData: keepPreviousData,
  })
}

export function useTransactionDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['payments', 'transaction', id],
    queryFn: () => api<AdminPaymentTransaction>(`/admin/payments/transactions/${id}`),
    enabled: Boolean(id),
  })
}

/** Đơn chưa PAID gợi ý để gán, sắp theo độ lệch tiền. */
export function useMatchCandidates(id: string | undefined) {
  return useQuery({
    queryKey: ['payments', 'candidates', id],
    queryFn: () => api<AdminPaymentOrder[]>(`/admin/payments/transactions/${id}/candidates`),
    enabled: Boolean(id),
  })
}

function useInvalidatePayments() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['payments'] })
    qc.invalidateQueries({ queryKey: ['dashboard'] })
    qc.invalidateQueries({ queryKey: ['users'] })
  }
}

export function useMatchTransaction() {
  const invalidate = useInvalidatePayments()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: MatchTransactionRequest }) =>
      api<AdminPaymentTransaction>(`/admin/payments/transactions/${id}/match`, { method: 'POST', body }),
    onSuccess: invalidate,
  })
}

export function useResolveTransaction() {
  const invalidate = useInvalidatePayments()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ResolveTransactionRequest }) =>
      api<AdminPaymentTransaction>(`/admin/payments/transactions/${id}/resolve`, { method: 'POST', body }),
    onSuccess: invalidate,
  })
}

// ---------- Reviews ----------

export function useReviewSummary(range: DateRange) {
  return useQuery({
    queryKey: ['reviews', 'summary', range],
    queryFn: () => api<ReviewSummary>('/admin/reviews/summary', { query: { ...range } }),
    placeholderData: keepPreviousData,
  })
}

export interface ReviewFilter {
  /** "1,2" hoặc "5"... */
  rating?: string
  withComment: boolean
  from: string
  to: string
  page: number
}

export function useReviews(filter: ReviewFilter) {
  return useQuery({
    queryKey: ['reviews', 'list', filter],
    queryFn: () => api<PageResponse<Review>>('/admin/reviews', { query: { ...filter, size: PAGE_SIZE } }),
    placeholderData: keepPreviousData,
  })
}

// ---------- AI usage ----------

export function useAiUsageSummary(range: DateRange) {
  return useQuery({
    queryKey: ['ai-usage', 'summary', range],
    queryFn: () => api<AiUsageSummary>('/admin/ai-usage/summary', { query: { ...range } }),
    placeholderData: keepPreviousData,
  })
}

export function useAiUsageUsers(range: DateRange, page: number, sort: 'cost' | 'calls' | 'tokens' = 'cost') {
  return useQuery({
    queryKey: ['ai-usage', 'users', range, page, sort],
    queryFn: () =>
      api<PageResponse<AiUsageUser>>('/admin/ai-usage/users', { query: { ...range, page, size: PAGE_SIZE, sort } }),
    placeholderData: keepPreviousData,
  })
}

export function useAiUsageLogs(accountId: string | undefined, range: DateRange, page: number) {
  return useQuery({
    queryKey: ['ai-usage', 'logs', accountId, range, page],
    queryFn: () =>
      api<AiUsageUserLogs>(`/admin/ai-usage/users/${accountId}/logs`, { query: { ...range, page, size: PAGE_SIZE } }),
    enabled: Boolean(accountId),
    placeholderData: keepPreviousData,
  })
}

// ---------- Campaigns ----------

export function useCampaigns(range: DateRange, includeArchived: boolean) {
  return useQuery({
    queryKey: ['campaigns', 'list', range, includeArchived],
    queryFn: () => api<CampaignSummary[]>('/admin/campaigns', { query: { ...range, includeArchived } }),
    placeholderData: keepPreviousData,
  })
}

export function useCampaign(id: string | undefined, range: DateRange) {
  return useQuery({
    queryKey: ['campaigns', 'detail', id, range],
    queryFn: () => api<CampaignDetail>(`/admin/campaigns/${id}`, { query: { ...range } }),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  })
}

export function useCreateCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateCampaignRequest) => api<CampaignDetail>('/admin/campaigns', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  })
}

/** Slug không đổi được; archived = true thì mã link vẫn chạy nhưng chuyển về landing. */
export function useUpdateCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateCampaignRequest }) =>
      api<CampaignDetail>(`/admin/campaigns/${id}`, { method: 'PUT', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  })
}

// ── Khuyến mãi ────────────────────────────────────────────────────────────────

export function useFirstPurchasePromotion() {
  return useQuery({
    queryKey: ['promotions', 'first-purchase'],
    queryFn: () => api<FirstPurchasePromotion>('/admin/promotions/first-purchase'),
  })
}

/** Bật/tắt hoặc đổi % — áp dụng ngay cho lần mở màn Pro kế tiếp của user, đơn đang chờ giữ giá cũ. */
export function useUpdateFirstPurchasePromotion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { enabled: boolean; discountPercent: number }) =>
      api<FirstPurchasePromotion>('/admin/promotions/first-purchase', { method: 'PUT', body }),
    onSuccess: (data) => qc.setQueryData(['promotions', 'first-purchase'], data),
  })
}
