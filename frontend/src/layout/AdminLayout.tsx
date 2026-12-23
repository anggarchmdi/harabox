import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import useCardPointerFx from '../hooks/useCardPointerFx'
import { toast } from 'sonner'
import {
  Bell,
  Boxes,
  ChevronDown,
  ExternalLink,
  FileSpreadsheet,
  CalendarDays,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Moon,
  Package,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sun,
  Tags,
  Trash2,
  Users,
  X,
} from 'lucide-react'

import { authService } from '../services/auth.service'
import { useAuthStore } from '../stores/auth.store'
import { useThemeStore } from '../stores/theme.store'
import { toggleAdminThemeWithTransition } from '../utils/themeTransition'
import { useSEO } from '../hooks/useSEO'
import { dashboardService } from '../services/dashboard.service'
import LogoProfile from '../assets/PawonHara.webp'
import {
  registerServiceWorker,
  showForegroundOrBackgroundNotification,
  getCurrentPushSubscription,
} from '../services/pwa.service'
import { showDynamicIslandToast } from '../components/ui/AppToaster'
import NotificationSettingsModal from '../components/admin/NotificationSettingsModal'

interface MenuItem {
  label: string
  to: string
  icon: typeof LayoutDashboard
  badgeKey?: 'pending_orders' | 'active_products'
  end?: boolean
  superAdminOnly?: boolean
}

const mainMenus: MenuItem[] = [
  {
    label: 'Dashboard',
    to: '/admin',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'Pesanan Masuk',
    to: '/admin/orders',
    icon: ShoppingCart,
    badgeKey: 'pending_orders',
    end: true,
  },
  {
    label: 'Kalender Pesanan',
    to: '/admin/orders/calendar',
    icon: CalendarDays,
  },
  {
    label: 'Rekap Pesanan',
    to: '/admin/orders/recap',
    icon: FileSpreadsheet,
    end: true,
  },
  {
    label: 'Sampah Pesanan',
    to: '/admin/orders/trash',
    icon: Trash2,
    end: true,
  },
  {
    label: 'Katalog Produk',
    to: '/admin/products',
    icon: Package,
    badgeKey: 'active_products',
  },
  {
    label: 'Kategori Menu',
    to: '/admin/categories',
    icon: Tags,
  },
  {
    label: 'Testimoni Pelanggan',
    to: '/admin/testimonials',
    icon: MessageSquareQuote,
  },
  {
    label: 'Kapasitas & Pengaturan',
    to: '/admin/settings',
    icon: SlidersHorizontal,
  },
  {
    label: 'Kelola Admin',
    to: '/admin/users',
    icon: Users,
    superAdminOnly: true,
  },
]

export default function AdminLayout() {
  useSEO({
    title: 'Admin Panel | Pawon Hara',
    noindex: true,
  })

  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const theme = useThemeStore((state) => state.theme)
  const isDark = theme === 'dark'

  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [, setLogoutText] = useState('Mengakhiri Sesi...')
  const [, setLogoutSubtext] = useState('Membersihkan kredensial & mengamankan akun admin...')
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  // Tilt 3D kartu (.arbora-card-hover) untuk semua halaman admin, satu listener terdelegasi
  const [mainEl, setMainEl] = useState<HTMLElement | null>(null)
  useCardPointerFx(mainEl)

  const navItemRefs = useRef<(HTMLDivElement | null)[]>([])
  const prevActiveIndexRef = useRef<number | null>(null)
  const [indicatorStyle, setIndicatorStyle] = useState<{ top: number; height: number; opacity: number }>({
    top: 0,
    height: 0,
    opacity: 0,
  })

  // Sidebar desktop dibuat selalu ringkas (collapsed)
  const isCollapsed = true

  const visibleMenus = useMemo(
    () => mainMenus.filter((menu) => !menu.superAdminOnly || user?.role === 'super_admin'),
    [user?.role]
  )

  const activeMenuIndex = useMemo(() => {
    return visibleMenus.findIndex((menu) => {
      const isEnd = menu.end ?? menu.to === '/admin'
      if (isEnd) return location.pathname === menu.to
      return location.pathname === menu.to || location.pathname.startsWith(menu.to + '/')
    })
  }, [visibleMenus, location.pathname])

  useEffect(() => {
    if (activeMenuIndex < 0) {
      setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }))
      prevActiveIndexRef.current = null
      return
    }

    const timers: ReturnType<typeof setTimeout>[] = []
    const nextEl = navItemRefs.current[activeMenuIndex]
    if (!nextEl) return

    const prevIndex = prevActiveIndexRef.current
    prevActiveIndexRef.current = activeMenuIndex

    if (prevIndex === null || prevIndex === activeMenuIndex || !navItemRefs.current[prevIndex]) {
      setIndicatorStyle({
        top: nextEl.offsetTop,
        height: nextEl.offsetHeight,
        opacity: 1,
      })
      return
    }

    const prevEl = navItemRefs.current[prevIndex]!
    const minTop = Math.min(prevEl.offsetTop, nextEl.offsetTop)
    const maxBottom = Math.max(prevEl.offsetTop + prevEl.offsetHeight, nextEl.offsetTop + nextEl.offsetHeight)

    // Phase 1: Stretch to cover from previous menu to target menu
    setIndicatorStyle({
      top: minTop,
      height: maxBottom - minTop,
      opacity: 1,
    })

    // Phase 2: Sequentially release intermediate items
    const stepDir = activeMenuIndex > prevIndex ? 1 : -1
    const steps = Math.abs(activeMenuIndex - prevIndex)
    const initialDelay = 85
    const stepDelay = 45

    for (let s = 1; s <= steps; s++) {
      const currentStepIdx = prevIndex + s * stepDir
      const t = setTimeout(() => {
        const stepEl = navItemRefs.current[currentStepIdx]
        if (!stepEl) return
        if (stepDir > 0) {
          const newTop = stepEl.offsetTop
          const targetBottom = nextEl.offsetTop + nextEl.offsetHeight
          setIndicatorStyle({
            top: newTop,
            height: Math.max(nextEl.offsetHeight, targetBottom - newTop),
            opacity: 1,
          })
        } else {
          const targetTop = nextEl.offsetTop
          const newBottom = stepEl.offsetTop + stepEl.offsetHeight
          setIndicatorStyle({
            top: targetTop,
            height: Math.max(nextEl.offsetHeight, newBottom - targetTop),
            opacity: 1,
          })
        }
      }, initialDelay + (s - 1) * stepDelay)
      timers.push(t)
    }

    return () => {
      timers.forEach(clearTimeout)
    }
  }, [activeMenuIndex, isCollapsed])

  // Polling data dashboard untuk monitoring badge di sidebar & navbar
  const { data: dashboardData } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardService.get(),
    refetchInterval: 20_000,
  })

  const pendingOrdersCount = dashboardData?.summary?.pending_orders ?? 0
  const activeProductsCount = dashboardData?.summary?.active_products ?? 0

  const [notificationModalOpen, setNotificationModalOpen] = useState(false)
  const [isPushActive, setIsPushActive] = useState(false)
  const previousOrdersCountRef = useRef<number | null>(null)

  // Register service worker on mount & check push subscription status
  useEffect(() => {
    registerServiceWorker()
    getCurrentPushSubscription().then((sub) => {
      setIsPushActive(Boolean(sub))
    })
  }, [])

  // Incoming order chime & notifications on polling update
  useEffect(() => {
    if (dashboardData?.summary?.pending_orders !== undefined) {
      const currentCount = dashboardData.summary.pending_orders
      if (previousOrdersCountRef.current !== null && currentCount > previousOrdersCountRef.current) {
        const diff = currentCount - previousOrdersCountRef.current
        showForegroundOrBackgroundNotification('🔔 Pesanan Baru Masuk!', {
          body: `Ada ${diff} pesanan baru yang menunggu konfirmasi dapur Pawon Hara.`,
          tag: 'new-incoming-order',
        })
        showDynamicIslandToast({
          title: '🔔 Pesanan Baru Masuk!',
          message: `Ada ${diff} pesanan baru menunggu konfirmasi dapur.`,
          type: 'order',
          actionLabel: 'Lihat',
          onAction: () => navigate('/admin/orders'),
        })
      }
      previousOrdersCountRef.current = currentCount
    }
  }, [dashboardData?.summary?.pending_orders, navigate])

  // Tutup mobile drawer saat berpindah halaman
  useEffect(() => {
    setMobileSidebarOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  // Deteksi judul halaman aktif
  const pageTitle = useMemo(() => {
    const path = location.pathname
    if (path === '/admin') return 'Dashboard Monitoring'
    if (path.startsWith('/admin/orders/recap')) return 'Rekapitulasi Data Pesanan'
    if (path.startsWith('/admin/orders/trash')) return 'Sampah Pesanan'
    if (path === '/admin/orders/create') return 'Tambah Pesanan Manual'
    if (path.startsWith('/admin/orders')) return 'Manajemen Pesanan'
    if (path === '/admin/products/create') return 'Tambah Menu Katering'
    if (path.includes('/admin/products/') && path.includes('/edit')) return 'Edit Menu Katering'
    if (path.startsWith('/admin/products')) return 'Katalog Produk Katering'
    if (path.startsWith('/admin/categories')) return 'Kategori Menu'
    if (path.startsWith('/admin/addons')) return 'Kelola Add-on & Kustomisasi'
    if (path.startsWith('/admin/testimonials')) return 'Manajemen Testimoni & Ulasan'
    return 'Admin Panel'
  }, [location.pathname])

  const handleLogout = async () => {
    if (isLoggingOut) return

    try {
      setIsLoggingOut(true)
      setProfileOpen(false)
      setMobileSidebarOpen(false)
      setLogoutText('Mengakhiri Sesi...')
      setLogoutSubtext('Membersihkan kredensial & mengamankan akun admin...')

      const textTimer = setTimeout(() => {
        setLogoutText('Mengalihkan ke Gerbang Masuk...')
        setLogoutSubtext('Sampai jumpa kembali di Pawon Hara!')
      }, 1000)

      // Jeda minimum 2 detik agar animasi loader tradisional Kendil Gerabah tampil anggun dan mantap
      const minDelay = new Promise((resolve) => setTimeout(resolve, 2000))

      try {
        await authService.logout()
      } catch {
        // Tetap lanjutkan logout jika network error
      }

      await minDelay
      clearTimeout(textTimer)
    } finally {
      logout()
      toast.success('Berhasil logout dari panel admin.')
      navigate('/hc-admin', { replace: true })
      setIsLoggingOut(false)
    }
  }

  return (
    <div
      className={`min-h-screen w-full max-w-full overflow-x-clip font-sans transition-colors duration-300 ${isDark
        ? 'bg-[#1C0B09] text-stone-100 selection:bg-[#F59E0B] selection:text-[#1C0B09]'
        : 'bg-[#FBF7F2] text-stone-900 selection:bg-[#F59E0B] selection:text-[#2B120E]'
        }`}
    >
      {/* Animasi Loader Tradisional Kendil Saat Logout */}
{/* =====================================================
          DESKTOP SIDEBAR (EXPAND / COLLAPSE) - FLOATING & CURVED
      ====================================================== */}
      <aside
        className={`fixed top-24 bottom-4 left-4 hidden flex-col border z-30 lg:flex transition-all duration-300 ease-in-out backdrop-blur-xl ${isDark
          ? 'border-[#60241E]/80 bg-[#240E0C]/95 shadow-[0_12px_40px_rgba(0,0,0,0.65)]'
          : 'border-stone-200/90 bg-white/95 shadow-[0_12px_36px_rgba(43,18,14,0.08)]'
          } w-[72px] rounded-[36px] py-2`}
      >
        {/* Navigation Menus */}
        <div className={`flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin ${isCollapsed ? 'rounded-[36px]' : 'rounded-3xl'}`}>
          {/* Main Menus */}
          <div>
            {!isCollapsed && (
              <p
                className={`px-3 text-[10px] font-bold uppercase tracking-[0.18em] mb-2 ${isDark ? 'text-amber-200/50' : 'text-stone-400'
                  }`}
              >
                Menu Utama
              </p>
            )}

            <nav className="relative space-y-1">
              {/* Sliding Stretch & Release Active Indicator */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-0 right-0 z-0 transition-all duration-150 ease-out ${isCollapsed
                  ? 'mx-auto w-11 rounded-full'
                  : 'rounded-full'
                  } ${isDark
                    ? 'bg-gradient-to-r from-[#95271D] to-[#60241E] shadow-md border border-[#F59E0B]/30'
                    : 'bg-stone-900 shadow-xs'
                  }`}
                style={{
                  top: `${indicatorStyle.top}px`,
                  height: `${indicatorStyle.height}px`,
                  opacity: indicatorStyle.opacity,
                }}
              />

              {visibleMenus.map((menu, idx) => {
                  const Icon = menu.icon
                  const isPendingBadge = menu.badgeKey === 'pending_orders' && pendingOrdersCount > 0
                  const isActiveProductBadge = menu.badgeKey === 'active_products' && activeProductsCount > 0

                  return (
                    <div
                      key={menu.to}
                      ref={(el) => {
                        navItemRefs.current[idx] = el
                      }}
                      className="relative group z-10"
                    >
                      <NavLink
                        to={menu.to}
                        end={menu.end ?? menu.to === '/admin'}
                        className={({ isActive }) =>
                          `group relative flex items-center rounded-full transition-colors duration-150 ${isCollapsed
                            ? 'h-11 w-11 mx-auto justify-center'
                            : 'justify-between px-3.5 py-2.5 text-xs sm:text-sm font-semibold'
                          } ${isActive
                            ? 'text-white'
                            : isDark
                              ? 'text-stone-300 hover:bg-[#2D120F]/70 hover:text-white'
                              : 'text-stone-600 hover:bg-stone-100/80 hover:text-stone-950'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <div className={`flex items-center ${isCollapsed ? 'justify-center relative' : 'gap-3'}`}>
                              <Icon
                                size={isCollapsed ? 19 : 17}
                                strokeWidth={isActive ? 2.2 : 1.8}
                                className={`transition-colors ${isActive
                                  ? 'text-white'
                                  : isDark
                                    ? 'text-amber-200/50 group-hover:text-amber-300'
                                    : 'text-stone-400 group-hover:text-stone-900'
                                  }`}
                              />

                              {!isCollapsed && <span>{menu.label}</span>}

                              {/* Collapsed Badge Dot / Number Counter */}
                              {isCollapsed && isPendingBadge && (
                                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                                  {pendingOrdersCount}
                                </span>
                              )}
                            </div>

                            {/* Expanded Badges */}
                            {!isCollapsed && isPendingBadge && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isActive
                                  ? 'bg-amber-400 text-stone-950'
                                  : isDark
                                    ? 'bg-red-950/60 text-red-400 border border-red-800/60'
                                    : 'bg-red-50 text-red-700 border border-red-200'
                                  }`}
                              >
                                {pendingOrdersCount} baru
                              </span>
                            )}

                            {!isCollapsed && isActiveProductBadge && !isPendingBadge && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${isActive
                                  ? 'bg-white/20 text-stone-100'
                                  : isDark
                                    ? 'text-stone-400'
                                    : 'text-stone-400'
                                  }`}
                              >
                                {activeProductsCount} menu
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>

                      {/* Floating Tooltip saat Collapsed */}
                      {isCollapsed && (
                        <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 hidden group-hover:flex items-center gap-2 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white shadow-xl z-50 whitespace-nowrap">
                          <span>{menu.label}</span>
                          {isPendingBadge && (
                            <span className="rounded-full bg-red-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                              {pendingOrdersCount} baru
                            </span>
                          )}
                          {isActiveProductBadge && !isPendingBadge && (
                            <span className="rounded-full bg-stone-800 px-1.5 py-0.2 text-[10px] font-medium text-stone-300">
                              {activeProductsCount}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
            </nav>
          </div>

          {/* Quick External Links */}
          <div>
            {!isCollapsed && (
              <p
                className={`px-3 text-[10px] font-bold uppercase tracking-[0.18em] mb-2 ${isDark ? 'text-amber-200/50' : 'text-stone-400'
                  }`}
              >
                Akses Publik
              </p>
            )}
            <div className="space-y-1">
              <div className="relative group">
                <Link
                  to="/menu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group flex items-center rounded-xl text-xs font-medium transition ${isCollapsed
                    ? 'h-10 w-10 mx-auto justify-center'
                    : 'justify-between px-3.5 py-2'
                    } ${isDark
                      ? 'text-stone-300 hover:bg-[#2D120F] hover:text-white'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'
                    }`}
                >
                  <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
                    <Boxes
                      size={isCollapsed ? 17 : 16}
                      className={isDark ? 'text-amber-200/50 group-hover:text-amber-300' : 'text-stone-400 group-hover:text-stone-900'}
                    />
                    {!isCollapsed && <span>Buka Menu Publik</span>}
                  </div>
                  {!isCollapsed && (
                    <ExternalLink
                      size={13}
                      className={isDark ? 'text-amber-200/50 group-hover:text-amber-300' : 'text-stone-400 group-hover:text-stone-900'}
                    />
                  )}
                </Link>

                {isCollapsed && (
                  <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 hidden group-hover:flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white shadow-xl z-50 whitespace-nowrap">
                    <span>Buka Menu Publik</span>
                    <ExternalLink size={12} className="text-stone-400" />
                  </div>
                )}
              </div>

              <div className="relative group">
                <Link
                  to="/cara-pesan"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group flex items-center rounded-xl text-xs font-medium transition ${isCollapsed
                    ? 'h-10 w-10 mx-auto justify-center'
                    : 'justify-between px-3.5 py-2'
                    } ${isDark
                      ? 'text-stone-300 hover:bg-[#2D120F] hover:text-white'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'
                    }`}
                >
                  <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
                    <HelpCircle
                      size={isCollapsed ? 17 : 16}
                      className={isDark ? 'text-amber-200/50 group-hover:text-amber-300' : 'text-stone-400 group-hover:text-stone-900'}
                    />
                    {!isCollapsed && <span>Panduan Cara Pesan</span>}
                  </div>
                  {!isCollapsed && (
                    <ExternalLink
                      size={13}
                      className={isDark ? 'text-amber-200/50 group-hover:text-amber-300' : 'text-stone-400 group-hover:text-stone-900'}
                    />
                  )}
                </Link>

                {isCollapsed && (
                  <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 hidden group-hover:flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white shadow-xl z-50 whitespace-nowrap">
                    <span>Panduan Cara Pesan</span>
                    <ExternalLink size={12} className="text-stone-400" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* =====================================================
          MOBILE DRAWER SIDEBAR
      ====================================================== */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-stone-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />

          {/* Drawer Content - Floating & Curved */}
          <aside
            className={`fixed top-3 bottom-3 left-3 w-[calc(100vw-2rem)] max-w-xs flex-col border rounded-3xl shadow-2xl flex z-10 overflow-hidden ${isDark ? 'bg-[#240E0C] border-[#60241E] text-stone-100' : 'bg-white border-stone-200 text-stone-900'
              }`}
          >
            <div
              className={`flex h-20 items-center justify-between border-b px-6 rounded-t-3xl ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'
                }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center rounded-xl  shadow-md ring-[#F59E0B]/30">
                  {/* <span className="font-dhaksinarga text-base font-bold tracking-wider">PsH</span */}
                  <img src={LogoProfile} className='w-10 h-10' alt="" />
                </div>
                <div className="flex flex-col">
                  <span
                    className={`font-dhaksinarga tracking-wide text-xl font-bold leading-none ${isDark ? 'text-white' : 'text-stone-900'
                      }`}
                  >
                    Pawon Hara
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500 mt-0.5">
                    Admin Panel
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className={`rounded-lg p-2 transition ${isDark
                  ? 'text-stone-400 hover:bg-[#2D120F] hover:text-stone-200'
                  : 'text-stone-400 hover:bg-stone-100 hover:text-stone-700'
                  }`}
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-6 space-y-5">
              <p
                className={`px-3 text-[10px] font-bold uppercase tracking-[0.18em] ${isDark ? 'text-amber-200/50' : 'text-stone-400'
                  }`}
              >
                Menu Utama
              </p>
              <nav className="space-y-1">
                {mainMenus
                  .filter((menu) => !menu.superAdminOnly || user?.role === 'super_admin')
                  .map((menu) => {
                    const Icon = menu.icon
                    const isPendingBadge = menu.badgeKey === 'pending_orders' && pendingOrdersCount > 0

                    return (
                      <NavLink
                        key={menu.to}
                        to={menu.to}
                        end={menu.end ?? menu.to === '/admin'}
                        onClick={() => setMobileSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition ${isActive
                            ? isDark
                              ? 'bg-gradient-to-r from-[#95271D] to-[#60241E] text-white shadow-md border border-[#F59E0B]/30'
                              : 'bg-stone-900 text-white shadow-xs'
                            : isDark
                              ? 'text-stone-300 hover:bg-[#2D120F] hover:text-white'
                              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'
                          }`
                        }
                      >
                        <div className="flex items-center gap-3">
                          <Icon size={18} />
                          <span>{menu.label}</span>
                        </div>

                        {isPendingBadge && (
                          <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            {pendingOrdersCount}
                          </span>
                        )}
                      </NavLink>
                    )
                  })}
              </nav>

              <div
                className={`pt-4 border-t space-y-2 ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'
                  }`}
              >
                {/* Mobile Theme Toggle Button */}
                <button
                  type="button"
                  onClick={(e) => toggleAdminThemeWithTransition(e)}
                  className={`flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition ${isDark
                    ? 'border-[#60241E] bg-[#1C0B09] text-amber-300 hover:bg-[#2D120F]'
                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                >
                  <div className="flex items-center gap-2.5">
                    {isDark ? <Sun size={15} className="text-[#F59E0B]" /> : <Moon size={15} className="text-[#D97706]" />}
                    <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
                    {isDark ? 'Gelap' : 'Terang'}
                  </span>
                </button>

                <Link
                  to="/menu"
                  target="_blank"
                  className={`flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-xl ${isDark ? 'text-stone-300 hover:bg-[#2D120F]' : 'text-stone-600 hover:bg-stone-50'
                    }`}
                >
                  <span>Buka Menu Publik</span>
                  <ExternalLink size={14} />
                </Link>
                <Link
                  to="/cara-pesan"
                  target="_blank"
                  className={`flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-xl ${isDark ? 'text-stone-300 hover:bg-[#2D120F]' : 'text-stone-600 hover:bg-stone-50'
                    }`}
                >
                  <span>Panduan Cara Pesan</span>
                  <ExternalLink size={14} />
                </Link>
              </div>
            </div>

            <div
              className={`border-t p-4 rounded-b-3xl ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'
                }`}
            >
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:opacity-50 cursor-pointer ${isDark
                  ? 'bg-[#1C0B09] border border-[#60241E] text-red-400 hover:bg-red-950/30'
                  : 'bg-stone-100 text-red-600 hover:bg-red-50'
                  }`}
              >
                <LogOut size={16} />
                <span>{isLoggingOut ? 'Sedang Logout...' : 'Logout Keluar'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* =====================================================
          MAIN CONTENT AREA (WITH SMOOTH OFFSET FOR FIXED SIDEBAR)
      ====================================================== */}
      <div
        className={`pt-16 sm:pt-20 transition-all duration-300 ease-in-out ${isCollapsed ? 'lg:pl-[108px]' : 'lg:pl-[252px] 2xl:pl-[316px]'
          }`}
      >
        {/* =====================================================
            TOP NAVBAR (FIXED FULL-WIDTH HEADER)
        ====================================================== */}
        <header
          className={`fixed top-0 left-0 right-0 z-40 flex h-16 sm:h-20 items-center justify-between border-b px-3.5 sm:px-8 backdrop-blur-md transition-colors duration-300 ${isDark
            ? 'border-[#60241E]/80 bg-[#1C0B09]/90 text-white'
            : 'border-stone-200/80 bg-white/90 text-stone-900'
            }`}
        >
          {/* Left: Mobile Toggle & Page Title */}
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            {/* Mobile Toggle Button with Pending Orders Indicator */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className={`relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border lg:hidden cursor-pointer shrink-0 transition-colors ${isDark
                ? 'border-[#60241E] bg-[#240E0C]/80 text-stone-200 hover:bg-[#240E0C] hover:text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              aria-label="Buka Menu Sidebar"
            >
              <Menu size={18} />
              {pendingOrdersCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 ring-2 ring-[#1C0B09] dark:ring-[#1C0B09]" />
                </span>
              )}
            </button>

            {/* Brand / Logo (Desktop) */}
            <Link to="/admin" className="hidden lg:flex items-center gap-2.5 shrink-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl">
                <img src={LogoProfile} alt="Pawon Hara" className="h-9 w-9 object-contain" />
              </div>
              <div className="flex flex-col">
                <span
                  className={`font-dhaksinarga tracking-wide text-lg font-bold leading-none ${isDark ? 'text-white' : 'text-stone-900'
                    }`}
                >
                  Pawon Hara
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500 mt-0.5">
                  Admin Panel
                </span>
              </div>
            </Link>

            <div className={`hidden lg:block h-7 w-px shrink-0 ${isDark ? 'bg-[#60241E]/80' : 'bg-stone-200'}`} />

            {/* Breadcrumb (Desktop) & Responsive Page Title */}
            <div className="min-w-0">
              <div
                className={`hidden md:flex items-center gap-1.5 text-[11px] font-medium ${isDark ? 'text-amber-200/50' : 'text-stone-400'
                  }`}
              >
                <span>Pawon Hara</span>
                <span>/</span>
                <span className={isDark ? 'text-amber-200/70' : 'text-stone-600'}>
                  Admin Control
                </span>
              </div>
              <h2
                className={`text-sm sm:text-base font-extrabold tracking-tight truncate ${isDark ? 'text-white' : 'text-stone-950'
                  }`}
              >
                {pageTitle}
              </h2>
            </div>
          </div>

          {/* Right: Essential Action Controls & Profile */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Pending Orders Pill */}
            {pendingOrdersCount > 0 && (
              <Link
                to="/admin/orders"
                className={`hidden md:inline-flex h-10 items-center gap-2 rounded-full pl-2 pr-3.5 text-xs font-semibold transition ${isDark
                  ? 'bg-rose-500/10 text-rose-300 ring-1 ring-rose-500/25 hover:bg-rose-500/15'
                  : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100'
                  }`}
                title="Pesanan baru yang menunggu konfirmasi"
              >
                <span className="relative flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
                  <span className="absolute inset-0 animate-ping rounded-full bg-rose-500/50" />
                  <span className="relative">{pendingOrdersCount}</span>
                </span>
                <span>Pesanan baru</span>
              </Link>
            )}

            {/* Grouped action pill */}
            <div
              className={`flex items-center gap-0.5 rounded-full p-1 ${isDark
                ? 'bg-white/[0.04] ring-1 ring-white/[0.08]'
                : 'bg-stone-100/80 ring-1 ring-stone-200/70'
                }`}
            >
              <button
                type="button"
                onClick={() => setNotificationModalOpen(true)}
                aria-label="Pengaturan Notifikasi Pesanan"
                title="Notifikasi Pesanan (Web Push & Suara Bel)"
                className={`group relative flex h-8 w-8 items-center justify-center rounded-full transition-all cursor-pointer ${isDark
                  ? 'text-stone-300 hover:bg-white/10 hover:text-amber-300'
                  : 'text-stone-600 hover:bg-white hover:text-amber-600 hover:shadow-sm'
                  }`}
              >
                <Bell size={16} className="transition-transform duration-300 group-hover:rotate-12" />
                <span
                  className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ${isDark ? 'ring-[#1C0B09]' : 'ring-stone-100'} ${isPushActive ? 'bg-emerald-500' : 'bg-amber-500'}`}
                />
              </button>

              <button
                type="button"
                onClick={(e) => toggleAdminThemeWithTransition(e)}
                aria-label={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
                title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                className={`group hidden md:flex h-8 w-8 items-center justify-center rounded-full transition-all cursor-pointer ${isDark
                  ? 'text-stone-300 hover:bg-white/10 hover:text-amber-300'
                  : 'text-stone-600 hover:bg-white hover:text-amber-600 hover:shadow-sm'
                  }`}
              >
                <span className="transition-transform duration-500 group-hover:rotate-90">
                  {isDark ? <Sun size={16} /> : <Moon size={16} />}
                </span>
              </button>

              <span className={`mx-1 hidden h-4 w-px md:block ${isDark ? 'bg-white/10' : 'bg-stone-300'}`} />

              <Link
                to="/menu"
                target="_blank"
                rel="noopener noreferrer"
                className={`hidden md:inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition ${isDark
                  ? 'text-stone-300 hover:bg-white/10 hover:text-white'
                  : 'text-stone-600 hover:bg-white hover:text-stone-900 hover:shadow-sm'
                  }`}
              >
                Website
                <ExternalLink size={12} className="opacity-60" />
              </Link>
            </div>

            {/* Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className={`flex items-center gap-2.5 rounded-full transition cursor-pointer sm:py-1 sm:pl-1 sm:pr-3 ${isDark
                  ? 'sm:hover:bg-white/[0.06]'
                  : 'sm:hover:bg-stone-100'
                  } ${profileOpen ? (isDark ? 'sm:bg-white/[0.06]' : 'sm:bg-stone-100') : ''}`}
                aria-label="Menu Profil Admin"
              >
                <span className="relative">
                  <span
                    className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-full ring-2 ${isDark ? 'bg-[#2D120F] ring-amber-500/30' : 'bg-amber-50 ring-amber-200'}`}
                  >
                    <img src={LogoProfile} className="h-full w-full object-cover" alt="Profile" />
                  </span>
                  <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ${isDark ? 'ring-[#1C0B09]' : 'ring-white'}`} />
                </span>

                <span className="hidden text-left leading-tight sm:block">
                  <span className={`block max-w-[130px] truncate text-[13px] font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                    {user?.name || 'Admin'}
                  </span>
                  <span className={`block text-[11px] ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                    {user?.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                  </span>
                </span>

                <ChevronDown
                  size={14}
                  className={`hidden sm:block text-stone-400 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {/* Profile Menu Dropdown */}
              {profileOpen && (() => {
                const item = `group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-[13px] font-medium transition cursor-pointer ${isDark
                  ? 'text-stone-200 hover:bg-white/[0.05] hover:text-white'
                  : 'text-stone-700 hover:bg-stone-100/80 hover:text-stone-950'
                  }`
                const tile = `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${isDark
                  ? 'bg-white/[0.05] text-stone-400 group-hover:bg-amber-500/15 group-hover:text-amber-300'
                  : 'bg-stone-100 text-stone-500 group-hover:bg-amber-100 group-hover:text-amber-700'
                  }`
                const isSuper = user?.role === 'super_admin'
                return (
                <div
                  className={`absolute right-0 top-full z-50 mt-2.5 w-72 origin-top-right overflow-hidden rounded-2xl p-1.5 shadow-2xl animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150 ${isDark
                    ? 'bg-[#1F0C0A]/95 ring-1 ring-white/[0.08] shadow-black/60 backdrop-blur-xl'
                    : 'bg-white/95 ring-1 ring-stone-200/80 shadow-stone-900/10 backdrop-blur-xl'
                    }`}
                >
                  {/* Header card */}
                  <div
                    className={`relative overflow-hidden rounded-xl p-3.5 ${isDark
                      ? 'bg-gradient-to-br from-amber-500/15 via-amber-500/[0.04] to-transparent'
                      : 'bg-gradient-to-br from-amber-100 via-amber-50 to-white'
                      }`}
                  >
                    <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-amber-400/20 blur-2xl" />
                    <div className="relative flex items-center gap-3">
                      <span className="relative shrink-0">
                        <span className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-full ring-2 ${isDark ? 'bg-[#2D120F] ring-amber-500/40' : 'bg-white ring-amber-300'}`}>
                          <img src={LogoProfile} className="h-full w-full object-cover" alt="" />
                        </span>
                        <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ${isDark ? 'ring-[#1F0C0A]' : 'ring-white'}`} />
                      </span>
                      <div className="min-w-0">
                        <p className={`truncate text-sm font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                          {user?.name || 'Administrator'}
                        </p>
                        <p className={`truncate text-xs ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                          {user?.email || 'admin@pawonhara.com'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`relative mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${isSuper
                        ? isDark ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-500/15 text-amber-800'
                        : isDark ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-500/15 text-emerald-800'
                        }`}
                    >
                      <ShieldCheck size={12} />
                      {isSuper ? 'Super Admin' : 'Admin Staf'}
                    </span>
                  </div>

                  {/* Menu */}
                  <div className="mt-1.5 space-y-0.5">
                    {isSuper && (
                      <Link to="/admin/users" onClick={() => setProfileOpen(false)} className={item}>
                        <span className={tile}><Users size={15} /></span>
                        <span className="flex-1">Kelola Akun Admin</span>
                      </Link>
                    )}
                    <Link to="/admin" onClick={() => setProfileOpen(false)} className={item}>
                      <span className={tile}><LayoutDashboard size={15} /></span>
                      <span className="flex-1">Dashboard Utama</span>
                    </Link>
                    <Link to="/menu" target="_blank" onClick={() => setProfileOpen(false)} className={item}>
                      <span className={tile}><ExternalLink size={15} /></span>
                      <span className="flex-1">Lihat Menu Publik</span>
                    </Link>

                    {/* Theme switch */}
                    <button type="button" onClick={(e) => toggleAdminThemeWithTransition(e)} className={item} role="switch" aria-checked={isDark}>
                      <span className={tile}>{isDark ? <Moon size={15} /> : <Sun size={15} />}</span>
                      <span className="flex-1 text-left">Mode Gelap</span>
                      <span className={`relative h-5 w-9 rounded-full transition-colors ${isDark ? 'bg-amber-500' : 'bg-stone-300'}`}>
                        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all duration-300 ${isDark ? 'left-[18px]' : 'left-0.5'}`} />
                      </span>
                    </button>
                  </div>

                  <div className={`mx-2 my-1.5 h-px ${isDark ? 'bg-white/[0.06]' : 'bg-stone-100'}`} />

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className={`group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-[13px] font-medium text-rose-500 transition cursor-pointer disabled:opacity-50 ${isDark ? 'hover:bg-rose-500/10' : 'hover:bg-rose-50'}`}
                  >
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${isDark ? 'bg-rose-500/10' : 'bg-rose-50'} group-hover:bg-rose-500 group-hover:text-white`}>
                      <LogOut size={15} className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                    {isLoggingOut ? 'Sedang keluar…' : 'Keluar'}
                  </button>
                </div>
                )
              })()}
            </div>
          </div>
        </header>

        {/* Page Content Outlet */}
        <main ref={setMainEl} className="w-full max-w-full overflow-x-clip">
          <Outlet />
        </main>
      </div>

      {/* Notification Settings Modal */}
      <NotificationSettingsModal
        isOpen={notificationModalOpen}
        onClose={() => {
          setNotificationModalOpen(false)
          getCurrentPushSubscription().then((sub) => setIsPushActive(Boolean(sub)))
        }}
        isDark={isDark}
      />
    </div>
  )
}
