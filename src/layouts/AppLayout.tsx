import clsx from 'clsx'
import {
  BadgePercent,
  Bot,
  Crown,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Receipt,
  Star,
  Sun,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useOverview } from '../api/admin'
import { IconButton } from '../components/ui/Button'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  badge?: number
}

function SnafLogo() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <div className="leading-tight">
        <p className="text-sm font-semibold text-fg">Snaf</p>
        <p className="text-xs text-fg-subtle">Quản trị</p>
      </div>
    </div>
  )
}

export function AppLayout() {
  const { me, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const overview = useOverview()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setDrawerOpen(false), [location.pathname])

  const nav: NavItem[] = [
    { to: '/', label: 'Tổng quan', icon: LayoutDashboard },
    { to: '/revenue', label: 'Doanh thu', icon: TrendingUp },
    { to: '/subscribers', label: 'Gói Pro', icon: Crown },
    { to: '/payments', label: 'Đối soát thanh toán', icon: Receipt, badge: overview.data?.reconciliationCount },
    { to: '/users', label: 'Người dùng', icon: Users },
    { to: '/campaigns', label: 'Chiến dịch', icon: Megaphone },
    { to: '/promotions', label: 'Khuyến mãi', icon: BadgePercent },
    { to: '/reviews', label: 'Đánh giá', icon: Star },
    { to: '/ai-usage', label: 'Chi phí AI', icon: Bot },
  ]

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center border-b border-border px-3">
        <SnafLogo />
      </div>
      <nav aria-label="Điều hướng chính" className="flex-1 space-y-0.5 overflow-y-auto p-2">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150',
                isActive ? 'bg-primary-soft text-primary' : 'text-fg-muted hover:bg-muted hover:text-fg',
              )
            }
          >
            <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge ? (
              <span
                className="tabular rounded-full bg-danger px-1.5 py-0.5 text-xs font-semibold leading-none text-white"
                aria-label={`${item.badge} giao dịch cần xử lý`}
              >
                {item.badge}
              </span>
            ) : null}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-border p-3">
        <p className="truncate text-sm font-medium text-fg">{me?.fullName}</p>
        <p className="truncate text-xs text-fg-subtle">{me?.email}</p>
        <div className="mt-2 flex items-center gap-1">
          <IconButton label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} onClick={toggle}>
            {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
          </IconButton>
          <button
            type="button"
            onClick={logout}
            className="ml-auto inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-fg-muted transition-colors duration-150 hover:bg-danger-soft hover:text-danger"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Đăng xuất
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2"
      >
        Bỏ qua tới nội dung
      </a>

      {/* Sidebar cố định ở desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-border bg-surface lg:block">{sidebar}</aside>

      {/* Drawer ở mobile/tablet */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-surface shadow-xl">
            <div className="absolute right-2 top-2.5">
              <IconButton label="Đóng menu" onClick={() => setDrawerOpen(false)}>
                <X className="h-4 w-4" aria-hidden />
              </IconButton>
            </div>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface/90 px-4 backdrop-blur lg:hidden">
          <IconButton label="Mở menu" onClick={() => setDrawerOpen(true)}>
            <Menu className="h-5 w-5" aria-hidden />
          </IconButton>
          <SnafLogo />
        </header>
        <main id="main" className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 lg:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
