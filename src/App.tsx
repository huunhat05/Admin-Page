import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ErrorState, Spinner } from './components/ui/States'
import { AppLayout } from './layouts/AppLayout'
import { useAuth } from './lib/auth'
import { LoginPage } from './pages/LoginPage'

const OverviewPage = lazy(() => import('./pages/OverviewPage'))
const RevenuePage = lazy(() => import('./pages/RevenuePage'))
const SubscribersPage = lazy(() => import('./pages/SubscribersPage'))
const PaymentsPage = lazy(() => import('./pages/payments/PaymentsPage'))
const TransactionDetailPage = lazy(() => import('./pages/payments/TransactionDetailPage'))
const OrderDetailPage = lazy(() => import('./pages/payments/OrderDetailPage'))
const UsersPage = lazy(() => import('./pages/users/UsersPage'))
const UserDetailPage = lazy(() => import('./pages/users/UserDetailPage'))
const ReviewsPage = lazy(() => import('./pages/ReviewsPage'))
const AiUsagePage = lazy(() => import('./pages/ai-usage/AiUsagePage'))
const AiUsageUserPage = lazy(() => import('./pages/ai-usage/AiUsageUserPage'))
const CampaignsPage = lazy(() => import('./pages/campaigns/CampaignsPage'))
const CampaignDetailPage = lazy(() => import('./pages/campaigns/CampaignDetailPage'))
const PromotionsPage = lazy(() => import('./pages/PromotionsPage'))

function FullScreenLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Spinner />
    </div>
  )
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const { me, loading, bootError, retryBoot } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoader />
  if (bootError) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <ErrorState error={bootError} onRetry={retryBoot} />
      </div>
    )
  }
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <RequireAdmin>
              <AppLayout />
            </RequireAdmin>
          }
        >
          <Route
            path="*"
            element={
              <Suspense fallback={<Spinner className="p-6" />}>
                <Routes>
                  <Route index element={<OverviewPage />} />
                  <Route path="revenue" element={<RevenuePage />} />
                  <Route path="subscribers" element={<SubscribersPage />} />
                  <Route path="payments" element={<PaymentsPage />} />
                  <Route path="payments/transactions/:id" element={<TransactionDetailPage />} />
                  <Route path="payments/orders/:orderCode" element={<OrderDetailPage />} />
                  <Route path="users" element={<UsersPage />} />
                  <Route path="users/:accountId" element={<UserDetailPage />} />
                  <Route path="reviews" element={<ReviewsPage />} />
                  <Route path="ai-usage" element={<AiUsagePage />} />
                  <Route path="ai-usage/:accountId" element={<AiUsageUserPage />} />
                  <Route path="campaigns" element={<CampaignsPage />} />
                  <Route path="campaigns/:id" element={<CampaignDetailPage />} />
                  <Route path="promotions" element={<PromotionsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
