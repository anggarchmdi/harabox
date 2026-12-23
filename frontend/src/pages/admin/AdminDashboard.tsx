import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AutoRefreshBar from '../../components/admin/AutoRefreshBar'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Boxes,
  Calendar,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  CircleAlert,
  Clock,
  Edit,
  Eye,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  TrendingUp,
  User,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { dashboardService } from '../../services/dashboard.service'
import { productService } from '../../services/products.service'
import { ordersService } from '../../services/orders.service'
import { settingsService } from '../../services/settings.service'
import { getImageUrl } from '../../utils/image'
import type { DashboardRecentOrder } from '../../types/dashboard'
import type { OrderStatus } from '../../types/orders'
import type { Product } from '../../types/products'
import PageLoader from '../../components/ui/PageLoader'
import Pagination from '../../components/ui/Pagination'
import AnimatedNumber from '../../components/ui/AnimatedNumber'
import TypingText from '../../components/ui/TypingText'
import { useThemeStore } from '../../stores/theme.store'
import useDebounce from '../../hooks/useDebounce'
import useCardPointerFx from '../../hooks/useCardPointerFx'
import { getWhatsAppInvoiceUrl } from '../../utils/whatsappInvoice'

// Aset lokal untuk smart fallback produk
import BentoKatsuImg from '../../assets/nasibox/bento-katsu-b.webp'
import BentoTelurImg from '../../assets/nasibox/bento-telur-mata-sapi-b.webp'
import EkonomisBaladoImg from '../../assets/nasibox/ekonomis-balado-b.webp'
import KrisbarDadaImg from '../../assets/nasibox/krisbar-dada-b.webp'
import KrisbarPahaImg from '../../assets/nasibox/krisbar-paha-bawah-b.webp'
import NasiKuningBaladoImg from '../../assets/nasibox/nasi-kuning-balado-b.webp'
import NasiKuningPahaImg from '../../assets/nasibox/nasi-kuning-paha-krispi-b.webp'
import RamesBaladoImg from '../../assets/nasibox/rames-balado-b.webp'
import RamesPahaImg from '../../assets/nasibox/rames-paha-b.webp'

const fallbackImages = [
  BentoKatsuImg,
  KrisbarPahaImg,
  RamesBaladoImg,
  NasiKuningBaladoImg,
  BentoTelurImg,
  KrisbarDadaImg,
  NasiKuningPahaImg,
  RamesPahaImg,
  EkonomisBaladoImg,
]

function getProductDisplayImage(item: Product): string {
  const uploadedUrl = getImageUrl(item.image)
  if (uploadedUrl) return uploadedUrl

  const name = item.name.toLowerCase()
  if (name.includes('katsu') || name.includes('bento')) return BentoKatsuImg
  if (name.includes('telur') || name.includes('mata sapi')) return BentoTelurImg
  if (name.includes('krisbar') || name.includes('geprek') || name.includes('krispi')) {
    return name.includes('dada') ? KrisbarDadaImg : KrisbarPahaImg
  }
  if (name.includes('kuning') || name.includes('tumpeng')) {
    return name.includes('paha') ? NasiKuningPahaImg : NasiKuningBaladoImg
  }
  if (name.includes('rames') || name.includes('rendang') || name.includes('balado')) {
    return name.includes('paha') ? RamesPahaImg : RamesBaladoImg
  }
  if (name.includes('ekonomis') || name.includes('putih') || name.includes('bakar') || name.includes('goreng')) {
    return EkonomisBaladoImg
  }

  const hash = Math.abs(item.id) % fallbackImages.length
  return fallbackImages[hash]
}

function formatRupiah(value: number | string) {
  return `Rp ${Number(value).toLocaleString('id-ID')}`
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatStatus(status: string) {
  const map: Record<string, string> = {
    pending: 'Menunggu',
    confirmed: 'Dikonfirmasi',
    processing: 'Diproses Dapur',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
  }
  return map[status.toLowerCase()] ?? status
}

export function generateDashboardWhatsAppInvoice(order: DashboardRecentOrder): string {
  return getWhatsAppInvoiceUrl(order)
}

export default function AdminDashboard() {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  const [dashboardEl, setDashboardEl] = useState<HTMLDivElement | null>(null)
  useCardPointerFx(dashboardEl)
  const queryClient = useQueryClient()

  // Recent order state & filters
  const now = useMemo(() => new Date(), [])
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  const [selectedYear, setSelectedYear] = useState<number>(currentYear)
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>(currentMonth)

  const [orderFilterStatus, setOrderFilterStatus] = useState<string>('')
  const [orderSearch, setOrderSearch] = useState<string>('')
  const debouncedOrderSearch = useDebounce(orderSearch, 350)
  const [selectedOrder, setSelectedOrder] = useState<DashboardRecentOrder | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false)

  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ]

  const availableYears = useMemo(() => {
    return [currentYear - 1, currentYear, currentYear + 1]
  }, [currentYear])

  const isCurrentMonthSelected = selectedYear === currentYear && selectedMonth === currentMonth
  const isFullYearSelected = selectedMonth === 'all'
  const periodLabel = isFullYearSelected
    ? `Tahun ${selectedYear}`
    : isCurrentMonthSelected
      ? 'Bulan Ini'
      : `${monthNames[selectedMonth - 1]} ${selectedYear}`

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['dashboard', selectedYear, selectedMonth],
    queryFn: () =>
      dashboardService.get({
        year: selectedYear,
        month: selectedMonth,
      }),
    refetchInterval: 30_000,
  })

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], [])
  const { data: todayCapacity } = useQuery({
    queryKey: ['admin-today-capacity', todayStr],
    queryFn: () => settingsService.checkCapacity(todayStr),
    refetchInterval: 30_000,
  })

  const summary = data?.summary

  // Quick inline status updater
  const handleStatusChange = async (id: number, status: OrderStatus, force?: boolean) => {
    try {
      setIsUpdatingStatus(true)
      await ordersService.updateStatus(id, status, force)
      toast.success(`Status pesanan berhasil diubah menjadi "${status}".`)

      // Update selected order in modal if open
      if (selectedOrder && selectedOrder.id === id) {
        setSelectedOrder({
          ...selectedOrder,
          status,
        })
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-today-capacity'] }),
      ])
    } catch (err: any) {
      if (err.response?.data?.requires_confirmation) {
        const confirmForce = window.confirm(
          `${err.response.data.message}\n\nApakah Anda ingin tetap memproses pesanan ini (melebihi kuota dapur)?`
        )
        if (confirmForce) {
          await handleStatusChange(id, status, true)
          return
        }
      } else {
        toast.error(err.response?.data?.message || 'Gagal memperbarui status pesanan.')
      }
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  // Recent orders pagination state (maksimal 10 baris per halaman)
  const [orderPage, setOrderPage] = useState<number>(1)
  const recentOrdersPerPage = 10

  // Filtered recent orders
  const filteredRecentOrders = useMemo(() => {
    if (!data?.recent_orders) return []

    const query = debouncedOrderSearch.trim().toLowerCase()

    return data.recent_orders.filter((order) => {
      const matchesStatus = !orderFilterStatus || order.status === orderFilterStatus
      const matchesSearch =
        !query ||
        order.order_code.toLowerCase().includes(query) ||
        order.customers_name.toLowerCase().includes(query) ||
        order.customers_phone.toLowerCase().includes(query)

      return matchesStatus && matchesSearch
    })
  }, [data?.recent_orders, orderFilterStatus, debouncedOrderSearch])

  // Reset page saat filter berubah
  useEffect(() => {
    setOrderPage(1)
  }, [orderFilterStatus, debouncedOrderSearch])

  const recentOrdersTotal = filteredRecentOrders.length
  const recentOrdersLastPage = Math.ceil(recentOrdersTotal / recentOrdersPerPage) || 1
  const paginatedRecentOrders = useMemo(() => {
    const start = (orderPage - 1) * recentOrdersPerPage
    return filteredRecentOrders.slice(start, start + recentOrdersPerPage)
  }, [filteredRecentOrders, orderPage])

  // 7-day Revenue Chart calculations
  const revenueChart = useMemo(() => {
    const values = data?.last_seven_days.map((item) => item.revenue) ?? []
    const max = Math.max(...values, 1)

    return values.map((value) => Math.max(8, (value / max) * 100))
  }, [data])

  const totalSevenDaysRevenue = useMemo(() => {
    return data?.last_seven_days.reduce((acc, item) => acc + item.revenue, 0) ?? 0
  }, [data])

  if (isError || (!data && !isLoading)) {
    return (
      <div className="mx-auto max-w-7xl p-6">
        <div className={`rounded-3xl border p-12 text-center shadow-xs ${isDark ? 'border-[#60241E] bg-[#240E0C]' : 'border-red-200 bg-white'}`}>
          <CircleAlert size={48} className="mx-auto text-red-500" />
          <h2 className={`mt-4 text-xl font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>
            Gagal Memuat Data Dashboard
          </h2>
          <p className={`mt-2 text-sm max-w-md mx-auto ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
            Terjadi masalah saat menghubungkan ke database server HaraBox.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800"
          >
            <RefreshCw size={14} />
            Coba Muat Ulang
          </button>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <>
        <PageLoader
          isLoading={isLoading}
          text="Menyiapkan Dashboard Monitoring..."
          subtext="Memuat analitik penjualan, omset, dan antrean pesanan"
          minDuration={400}
        />
        <DashboardSkeleton />
      </>
    )
  }

  const queueTotal = (summary?.pending_orders ?? 0) + (summary?.processing_orders ?? 0)

  return (
    <>
      <PageLoader
        isLoading={isLoading}
        text="Menyiapkan Dashboard Monitoring..."
        subtext="Memuat analitik penjualan, omset, dan antrean pesanan"
        minDuration={400}
      />
      <AutoRefreshBar
        onRefresh={async () => {
          await refetch()
        }}
        intervalMs={60000}
        paused={Boolean(selectedOrder)}
        isDark={isDark}
      />
      <div ref={setDashboardEl} className={`mx-auto max-w-7xl space-y-6 sm:space-y-8 p-4 sm:p-6 lg:p-8 pb-24 ${isDark ? 'text-stone-100' : 'text-stone-900'}`}>
        {/* =====================================================
          HEADER & REAL-TIME CONTROLS
      ====================================================== */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="arbora-reveal flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <p className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                Live Monitoring System
              </p>
            </div>

            <h1 className={`animate-arbora-text mt-1 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-stone-950'}`}>
              <TypingText text="Monitoring Operasional Katering" speedMs={24} />
            </h1>

            <p className={`arbora-reveal [--r:180ms] mt-1 text-xs sm:text-sm max-w-2xl ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
              Pantau arus pesanan masuk, antrean dapur, pengiriman invoice WhatsApp, serta katalog menu aktif dalam satu kendali.
            </p>
          </div>

          <div className="arbora-reveal [--r:260ms] flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-2xs transition disabled:opacity-50 ${isDark
                ? 'border-[#60241E] bg-[#240E0C] text-stone-200 hover:bg-[#2D120F]'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              title="Refresh data dashboard"
            >
              <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
              <span>Segarkan</span>
            </button>

            <Link
              to="/admin/orders"
              className={`inline-flex items-center gap-1.5  transform hover:scale-95 duration-300 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-2xs transition ${isDark
                ? 'border-[#60241E] bg-[#240E0C] text-stone-200 hover:bg-[#2D120F]'
                : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50'
                }`}
            >
              <span>Kelola Pesanan</span>
            </Link>

            <Link
              to="/admin/products/create"
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-500 transform hover:scale-95 duration-300 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-red-700"
            >
              <Plus size={14} />
              <span>Tambah Menu</span>
            </Link>
          </div>
        </div>

        {/* =====================================================
          KITCHEN CAPACITY TODAY WIDGET
      ====================================================== */}
        {todayCapacity && (
          <div
            className={`animate-arbora-card arbora-card-hover stagger-1 relative overflow-hidden rounded-2xl border p-5 sm:p-6 shadow-2xs transition-all duration-300 ${isDark
              ? 'border-[#60241E]/90 bg-gradient-to-br from-[#240E0C] via-[#27100D] to-[#1C0B09]'
              : 'border-orange-200/80 bg-gradient-to-br from-orange-50/80 via-white to-amber-50/50'
              }`}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-emerald-500 opacity-85" />
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="arbora-icon-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-md shadow-orange-950/30">
                  <UtensilsCrossed size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className={`font-extrabold text-base sm:text-lg ${isDark ? 'text-white' : 'text-stone-900'}`}>
                      Kapasitas Dapur Hari Ini
                    </h3>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${todayCapacity.is_closed
                        ? isDark ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-200 text-zinc-700'
                        : todayCapacity.is_full
                          ? isDark ? 'bg-red-950/80 text-red-300 border border-red-800/60' : 'bg-red-100 text-red-800'
                          : todayCapacity.percentage_booked >= 80
                            ? isDark ? 'bg-amber-950/80 text-amber-300 border border-amber-800/60' : 'bg-amber-100 text-amber-900'
                            : isDark ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60' : 'bg-emerald-100 text-emerald-800'
                        }`}
                    >
                      {todayCapacity.is_closed
                        ? 'Dapur Libur'
                        : todayCapacity.is_full
                          ? 'Kapasitas Penuh (100%)'
                          : `${todayCapacity.remaining_portions} Box Tersisa`}
                    </span>
                  </div>
                  {todayCapacity.has_override && todayCapacity.override_note && (
                    <p className={`text-xs mt-1 font-medium ${isDark ? 'text-orange-400' : 'text-orange-700'}`}>
                      {todayCapacity.override_note}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 self-stretch lg:self-auto justify-between lg:justify-end">
                <div className="w-full sm:w-56">
                  <div className={`flex items-center justify-between text-[11px] font-bold mb-1.5 ${isDark ? 'text-amber-100/75' : 'text-stone-600'}`}>
                    <span className="font-mono">{todayCapacity.booked_portions} / {todayCapacity.max_capacity} Box</span>
                    <span className="font-mono">{todayCapacity.percentage_booked}%</span>
                  </div>
                  <div className={`relative w-full h-3 rounded-full overflow-hidden p-[1.5px] ${isDark ? 'bg-[#180A08] ring-1 ring-[#3D1B17]' : 'bg-stone-100 ring-1 ring-stone-200/80'}`}>
                    <div
                      className={`arbora-fill-x relative h-full rounded-full transition-all duration-500 ${todayCapacity.is_full
                        ? 'bg-gradient-to-r from-red-600 to-rose-400'
                        : todayCapacity.percentage_booked >= 80
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                          : 'bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-400'
                        }`}
                      style={{ width: `${Math.max(todayCapacity.percentage_booked, todayCapacity.booked_portions > 0 ? 4 : 0)}%` }}
                    >
                      <div className="absolute inset-x-1 top-[1px] h-[35%] rounded-full bg-white/35 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <Link
                  to="/admin/settings"
                  className={`inline-flex items-center gap-1.5 transform hover:scale-95 duration-300 px-3.5 py-2 rounded-xl border text-xs font-bold shadow-2xs transition active:scale-98 ${isDark
                    ? 'border-[#60241E] bg-[#240E0C] hover:bg-[#2D120F] text-stone-200'
                    : 'border-stone-300 hover:border-stone-400 bg-white hover:bg-stone-50 text-stone-800'
                    }`}
                >
                  <SlidersHorizontal size={14} />
                  <span>Atur Kuota</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================
          PERIOD FILTER BAR
      ====================================================== */}
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-2xs ${isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'
            }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[11px] font-bold uppercase tracking-wider mr-1 ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
              Periode:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedYear(currentYear)
                setSelectedMonth(currentMonth)
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${isCurrentMonthSelected
                ? isDark
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'bg-stone-900 text-white shadow-xs'
                : isDark
                  ? 'bg-[#2D120F] text-stone-300 hover:text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
            >
              Bulan Ini
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedYear(currentYear)
                setSelectedMonth('all')
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${selectedYear === currentYear && isFullYearSelected
                ? isDark
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'bg-stone-900 text-white shadow-xs'
                : isDark
                  ? 'bg-[#2D120F] text-stone-300 hover:text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
            >
              Tahun Ini
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => {
                const val = e.target.value
                setSelectedMonth(val === 'all' ? 'all' : Number(val))
              }}
              aria-label="Filter Bulan Dashboard"
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none transition cursor-pointer ${isDark
                ? 'border-[#60241E] bg-[#1C0B09] text-stone-200 focus:border-amber-500'
                : 'border-stone-200 bg-stone-50 text-stone-800 focus:border-stone-900'
                }`}
            >
              <option value="all">Semua Bulan (1 Tahun)</option>
              {monthNames.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>

            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="Filter Tahun Dashboard"
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none transition cursor-pointer ${isDark
                ? 'border-[#60241E] bg-[#1C0B09] text-stone-200 focus:border-amber-500'
                : 'border-stone-200 bg-stone-50 text-stone-800 focus:border-stone-900'
                }`}
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* =====================================================
          TOP KPI METRIC CARDS
      ====================================================== */}
        <div className="grid gap-3.5 sm:gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Revenue Period & Today */}
          <div
            className={`animate-arbora-card arbora-sheen arbora-card-hover stagger-1 group relative overflow-hidden rounded-2xl border p-5 sm:p-6 shadow-2xs transition-all duration-300 hover:shadow-md ${isDark
              ? 'border-[#60241E]/80 bg-gradient-to-br from-[#240E0C] to-[#1C0B09] hover:border-emerald-500/40'
              : 'border-stone-200/90 bg-white hover:border-emerald-300'
              }`}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600 opacity-85" />
            <div className="flex items-center justify-between gap-2">
              <span className={`arbora-reveal [--r:120ms] text-[11px] font-bold tracking-wider uppercase truncate ${isDark ? 'text-amber-100/65' : 'text-stone-400'}`}>
                {isFullYearSelected ? `Pendapatan ${selectedYear}` : isCurrentMonthSelected ? 'Pendapatan Bulan Ini' : `Pendapatan ${periodLabel}`}
              </span>
              <div className={`arbora-icon-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${isDark ? 'bg-emerald-950/70 text-emerald-400 ring-1 ring-emerald-500/20' : 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70'}`}>
                <TrendingUp size={18} />
              </div>
            </div>

            <div className="mt-3 sm:mt-4">
              <h3 className={`arbora-reveal [--r:180ms] text-xl sm:text-2xl 2xl:text-3xl font-extrabold tracking-tight font-mono ${isDark ? 'text-white' : 'text-stone-950'}`}>
                <AnimatedNumber delay={260} value={summary?.revenue_this_month ?? 0} formatter={(v) => formatRupiah(Math.round(v))} />
              </h3>

              <div className={`arbora-reveal [--r:320ms] mt-3 flex items-center justify-between text-xs pt-3 border-t ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'}`}>
                <span className={`font-medium ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>Hari ini:</span>
                <span className={`font-bold font-mono ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  <AnimatedNumber delay={400} value={summary?.revenue_today ?? 0} formatter={(v) => formatRupiah(Math.round(v))} />
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Orders Period & Today */}
          <div
            className={`animate-arbora-card arbora-sheen arbora-card-hover stagger-2 group relative overflow-hidden rounded-2xl border p-5 sm:p-6 shadow-2xs transition-all duration-300 hover:shadow-md ${isDark
              ? 'border-[#60241E]/80 bg-gradient-to-br from-[#240E0C] to-[#1C0B09] hover:border-sky-500/40'
              : 'border-stone-200/90 bg-white hover:border-sky-300'
              }`}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 opacity-85" />
            <div className="flex items-center justify-between gap-2">
              <span className={`arbora-reveal [--r:120ms] text-[11px] font-bold tracking-wider uppercase truncate ${isDark ? 'text-amber-100/65' : 'text-stone-400'}`}>
                Volume Pesanan
              </span>
              <div className={`arbora-icon-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${isDark ? 'bg-blue-950/70 text-blue-400 ring-1 ring-blue-500/20' : 'bg-blue-50 text-blue-600 ring-1 ring-blue-200/70'}`}>
                <ShoppingCart size={18} />
              </div>
            </div>

            <div className="mt-3 sm:mt-4">
              <h3 className={`arbora-reveal [--r:180ms] text-xl sm:text-2xl 2xl:text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-stone-950'}`}>
                <AnimatedNumber delay={340} value={summary?.orders_this_month ?? 0} />{' '}
                <span className={`text-sm font-normal ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>Pesanan</span>
              </h3>

              <div className={`arbora-reveal [--r:320ms] mt-3 flex items-center justify-between text-xs pt-3 border-t ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'}`}>
                <span className={`font-medium ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>Masuk hari ini:</span>
                <span className={`font-bold ${isDark ? 'text-blue-400' : 'text-blue-700'}`}>
                  <AnimatedNumber delay={480} value={summary?.orders_today ?? 0} /> Pesanan
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Antrean Dapur & Konfirmasi (Action Required) */}
          <div
            className={`animate-arbora-card arbora-sheen arbora-card-hover stagger-3 group relative overflow-hidden rounded-2xl border p-5 sm:p-6 shadow-2xs transition-all duration-300 hover:shadow-md ${isDark
              ? 'border-[#60241E]/80 bg-gradient-to-br from-[#240E0C] to-[#1C0B09] hover:border-amber-500/40'
              : 'border-stone-200/90 bg-white hover:border-amber-300'
              }`}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 opacity-85" />
            <div className="flex items-center justify-between gap-2">
              <span className={`arbora-reveal [--r:120ms] text-[11px] font-bold tracking-wider uppercase truncate ${isDark ? 'text-amber-100/65' : 'text-stone-400'}`}>
                Antrean & Konfirmasi
              </span>
              <div className={`arbora-icon-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${isDark ? 'bg-amber-950/70 text-amber-400 ring-1 ring-amber-500/20' : 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70'}`}>
                <Clock size={18} />
              </div>
            </div>

            <div className="mt-3 sm:mt-4">
              <h3 className={`arbora-reveal [--r:180ms] text-xl sm:text-2xl 2xl:text-3xl font-extrabold tracking-tight flex items-center flex-wrap gap-2 ${isDark ? 'text-white' : 'text-stone-950'}`}>
                {queueTotal}
                <span className={`text-sm font-normal ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>Pesanan</span>
                {summary?.pending_orders ? (
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${isDark
                    ? 'bg-red-950/80 border border-red-800 text-red-300'
                    : 'bg-red-50 border border-red-200 text-red-700'
                    }`}>
                    Perlu Tindakan
                  </span>
                ) : null}
              </h3>

              <div className={`arbora-reveal [--r:320ms] mt-3 flex items-center justify-between text-xs pt-3 border-t ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'}`}>
                <span className={`flex items-center gap-1 font-medium ${isDark ? 'text-amber-100/80' : 'text-stone-600'}`}>
                  <Clock size={12} className="text-amber-500" />
                  <span>{summary?.pending_orders ?? 0} Menunggu</span>
                </span>
                <span className={`flex items-center gap-1 font-medium ${isDark ? 'text-amber-100/80' : 'text-stone-600'}`}>
                  <ChefHat size={12} className="text-blue-500" />
                  <span>{summary?.processing_orders ?? 0} Diproses</span>
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Active Products Monitoring */}
          <div
            className={`animate-arbora-card arbora-sheen arbora-card-hover stagger-4 group relative overflow-hidden rounded-2xl border p-5 sm:p-6 shadow-2xs transition-all duration-300 hover:shadow-md ${isDark
              ? 'border-[#60241E]/80 bg-gradient-to-br from-[#240E0C] to-[#1C0B09] hover:border-amber-400/40'
              : 'border-stone-200/90 bg-white hover:border-stone-300'
              }`}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#9E1B16] via-[#D93832] to-[#F59E0B] opacity-85" />
            <div className="flex items-center justify-between gap-2">
              <span className={`arbora-reveal [--r:120ms] text-[11px] font-bold tracking-wider uppercase truncate ${isDark ? 'text-amber-100/65' : 'text-stone-400'}`}>
                Menu Siap Saji
              </span>
              <div className={`arbora-icon-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${isDark ? 'bg-[#381612] text-amber-200 ring-1 ring-amber-500/20' : 'bg-stone-100 text-stone-900 ring-1 ring-stone-200'}`}>
                <Boxes size={18} />
              </div>
            </div>

            <div className="mt-3 sm:mt-4">
              <h3 className={`arbora-reveal [--r:180ms] text-xl sm:text-2xl 2xl:text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-stone-950'}`}>
                {summary?.active_products ?? 0}{' '}
                <span className={`text-sm font-normal ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                  / {summary?.total_products ?? 0} Menu
                </span>
              </h3>

              <div className={`arbora-reveal [--r:320ms] mt-3 flex items-center justify-between text-xs pt-3 border-t ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'}`}>
                <span className={`font-semibold flex items-center gap-1.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Aktif di Web
                </span>
                <Link
                  to="/admin/products"
                  className={`font-semibold transition-colors ${isDark ? 'text-amber-200/80 hover:text-amber-200' : 'text-stone-500 hover:text-stone-900'}`}
                >
                  Kelola &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================
          CHARTS & ORDER STATUS BREAKDOWN
      ====================================================== */}
        <div className="grid gap-6 xl:grid-cols-3">
          {/* Left: 7 Days Revenue Trend */}
          <div className={`animate-arbora-card stagger-5 rounded-2xl border p-5 sm:p-6 shadow-2xs xl:col-span-2 space-y-6 ${isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'}`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  {/* <span className={`flex h-2 w-2 rounded-full ${isDark ? 'bg-amber-500' : 'bg-stone-900'}`} /> */}
                  <h2 className={`font-bold text-base sm:text-lg ${isDark ? 'text-white' : 'text-stone-900'}`}>
                    {isFullYearSelected
                      ? `Tren Pendapatan Tahun ${selectedYear}`
                      : isCurrentMonthSelected
                        ? 'Tren Pendapatan 7 Hari Terakhir'
                        : `Tren Pendapatan ${periodLabel}`}
                  </h2>
                </div>
                <p className={`mt-0.5 text-xs ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
                  {isFullYearSelected
                    ? `Akumulasi omset katering per bulan sepanjang tahun ${selectedYear}.`
                    : isCurrentMonthSelected
                      ? 'Aktivitas omset katering yang masuk dalam sepekan terakhir.'
                      : `Ringkasan omset mingguan untuk periode ${periodLabel}.`}
                </p>
              </div>

              <div className="sm:text-right">
                <p className={`text-[11px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                  {isFullYearSelected ? `Total ${selectedYear}:` : isCurrentMonthSelected ? 'Total 7 Hari:' : `Total ${periodLabel}:`}
                </p>
                <p className={`text-base sm:text-lg font-extrabold font-mono ${isDark ? 'text-white' : 'text-stone-950'}`}>
                  {formatRupiah(totalSevenDaysRevenue)}
                </p>
              </div>
            </div>

            {/* Bar Chart Visualization */}
            <div className="pt-4 relative animate-arbora-chart stagger-6">
              {/* Subtle horizontal reference gridlines */}
              <div className="pointer-events-none absolute inset-x-0 top-4 bottom-10 flex flex-col justify-between" aria-hidden="true">
                {[0, 1, 2, 3].map((line) => (
                  <div
                    key={line}
                    style={{ ['--i' as string]: line }}
                    className={`arbora-line-draw w-full border-b border-dashed ${isDark ? 'border-[#3D1B17]' : 'border-stone-200/70'}`}
                  />
                ))}
              </div>

              <div
                className={`arbora-chart-grid relative z-10 grid items-end h-52 sm:h-56 border-b pb-3 ${isFullYearSelected
                  ? 'grid-cols-12 gap-1 sm:gap-2.5'
                  : data.last_seven_days.length === 4
                    ? 'grid-cols-4 gap-3 sm:gap-8'
                    : 'grid-cols-7 gap-2 sm:gap-5'
                  } ${isDark ? 'border-[#60241E]' : 'border-stone-200'}`}
              >
                {data.last_seven_days.map((day, index) => {
                  const heightPercentage = revenueChart[index] ?? 8
                  const hasRevenue = day.revenue > 0
                  const maxRevenue = Math.max(...data.last_seven_days.map((d) => d.revenue), 0)
                  const isPeak = hasRevenue && day.revenue === maxRevenue

                  return (
                    <div key={day.date} style={{ ['--i' as string]: index }} className="arbora-bar-col group relative flex flex-col items-center h-full justify-end">
                      {/* Peak indicator */}
                      {isPeak && (
                        <span
                          className={`arbora-pop-in mb-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${isDark
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                        >
                          Peak
                        </span>
                      )}

                      {/* Tooltip on hover */}
                      <div className="arbora-tooltip absolute -top-14 z-30 rounded-xl bg-stone-950/95 border border-white/10 px-3 py-1.5 text-center text-white shadow-xl backdrop-blur-sm pointer-events-none whitespace-nowrap">
                        <p className="text-[10px] font-medium text-stone-400">{day.date}</p>
                        <p className={`text-xs font-bold font-mono ${isPeak ? 'text-emerald-300' : 'text-amber-300'}`}>{formatRupiah(day.revenue)}</p>
                        <p className="text-[10px] text-emerald-400 font-medium">{day.orders} Pesanan</p>
                      </div>

                      {/* Bar */}
                      <div
                        style={{ height: `${heightPercentage}%` }}
                        className={`arbora-bar w-full max-w-[44px] rounded-t-xl rounded-b-md relative overflow-hidden ${isPeak
                          ? 'bg-gradient-to-t from-emerald-600 via-emerald-400 to-teal-300 shadow-[0_0_20px_rgba(16,185,129,0.35)]'
                          : hasRevenue
                            ? isDark
                              ? 'bg-gradient-to-t from-[#9E1B16] via-[#D93832] to-[#F59E0B] shadow-[0_0_16px_rgba(245,158,11,0.22)]'
                              : 'bg-gradient-to-t from-[#9E1B16] via-[#D93832] to-[#F59E0B] shadow-sm'
                            : isDark
                              ? 'bg-[#381612]/80'
                              : 'bg-stone-200/80'
                          }`}
                      >
                        <div className="absolute inset-x-0 top-0 h-1.5 bg-white/30" />
                        {isPeak && <div className="arbora-bar-shine" aria-hidden="true" />}
                      </div>

                      {/* Day/Period label */}
                      <span className={`mt-2 text-[10px] sm:text-[11px] font-semibold transition-colors ${isDark ? 'text-amber-100/70 group-hover:text-amber-300' : 'text-stone-500 group-hover:text-stone-950'
                        }`}>
                        {day.label}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div className={`mt-3 flex items-center justify-between text-xs ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                <span className="text-[11px]">Data diperbarui real-time per transaksi.</span>
                <span className={`flex items-center gap-1.5 font-medium text-[11px] ${isDark ? 'text-amber-100/80' : 'text-stone-600'}`}>
                  <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#D93832] to-[#F59E0B]" /> Omset Periode
                </span>
              </div>
            </div>
          </div>

          {/* Right: Order Status Distribution */}
          <div className={`animate-arbora-card arbora-card-hover stagger-6 rounded-2xl border p-5 sm:p-6 shadow-2xs flex flex-col justify-between ${isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'}`}>
            <div>
              <h2 className={`font-bold text-base sm:text-lg ${isDark ? 'text-white' : 'text-stone-900'}`}>
                Distribusi Status Pesanan
              </h2>
              <p className={`mt-0.5 text-xs ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
                Proporsi seluruh pesanan yang tercatat di sistem.
              </p>

              <div className="mt-5 space-y-2.5">
                <style>{`
                @keyframes pawon-bubbles-drift {
                  0% {
                    background-position: 0px 0px;
                  }
                  100% {
                    background-position: 64px 0px;
                  }
                }
                .animate-liquid-bubbles {
                  background-image:
                    radial-gradient(circle at 4px 4px, rgba(255, 255, 255, 0.75) 1.2px, transparent 1.8px),
                    radial-gradient(circle at 12px 8px, rgba(255, 255, 255, 0.55) 1px, transparent 1.6px),
                    radial-gradient(circle at 20px 3px, rgba(255, 255, 255, 0.65) 1.3px, transparent 1.9px);
                  background-size: 24px 12px;
                  animation: pawon-bubbles-drift 4.5s linear infinite;
                  will-change: background-position;
                }
              `}</style>
                {data.order_statuses && data.order_statuses.length > 0 ? (
                  data.order_statuses.map((item, statusIndex) => {
                    const totalAll = data.order_statuses.reduce((sum, s) => sum + s.total, 0)
                    const percentage = totalAll > 0 ? Math.round((item.total / totalAll) * 100) : 0

                    const statusStyles = {
                      pending: {
                        dot: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]',
                        bar: 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 shadow-[0_0_12px_rgba(251,191,36,0.35)]',
                      },
                      confirmed: {
                        dot: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]',
                        bar: 'bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300 shadow-[0_0_12px_rgba(56,189,248,0.35)]',
                      },
                      processing: {
                        dot: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.7)]',
                        bar: 'bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-400 shadow-[0_0_12px_rgba(99,102,241,0.35)]',
                      },
                      completed: {
                        dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]',
                        bar: 'bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]',
                      },
                      cancelled: {
                        dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]',
                        bar: 'bg-gradient-to-r from-red-600 via-rose-500 to-pink-400 shadow-[0_0_12px_rgba(244,63,94,0.35)]',
                      },
                    }[item.status.toLowerCase()] ?? {
                      dot: 'bg-stone-400',
                      bar: 'bg-gradient-to-r from-stone-500 to-stone-400',
                    }

                    return (
                      <div
                        key={item.status}
                        className={`group rounded-xl p-2 -mx-2 transition-colors duration-200 space-y-2 ${isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-stone-50'
                          }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-semibold flex items-center gap-2 ${isDark ? 'text-stone-200' : 'text-stone-700'}`}>
                            <span className={`h-2 w-2 rounded-full transition-transform duration-300 group-hover:scale-125 ${statusStyles.dot}`} />
                            {formatStatus(item.status)}
                          </span>
                          <span className={`font-mono text-[11px] font-semibold ${isDark ? 'text-amber-100/70' : 'text-stone-600'}`}>
                            {item.total} order ({percentage}%)
                          </span>
                        </div>

                        {/* Liquid Bubble Progress Track */}
                        <div
                          className={`relative h-3 w-full rounded-full overflow-hidden p-[1.5px] ${isDark
                            ? 'bg-[#180A08] ring-1 ring-[#3D1B17]'
                            : 'bg-stone-100 ring-1 ring-stone-200/80'
                            }`}
                        >
                          <div
                            style={{ width: `${Math.max(percentage, item.total > 0 ? 4 : 0)}%`, ['--r' as string]: `${400 + statusIndex * 90}ms` }}
                            className={`arbora-fill-x relative h-full rounded-full ${statusStyles.bar} transition-all duration-700 ease-out overflow-hidden group-hover:brightness-110`}
                          >
                            {/* Glossy liquid top highlight */}
                            <div className="absolute inset-x-1 top-[1px] h-[35%] rounded-full bg-white/35 pointer-events-none" />
                            {/* Dense flowing liquid bubbles (left -> right) */}
                            <div className="absolute inset-0 animate-liquid-bubbles pointer-events-none" />
                          </div>
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className={`py-12 text-center text-xs ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                    Belum ada data status pesanan.
                  </div>
                )}
              </div>
            </div>

            <div className={`mt-6 pt-4 border-t flex items-center justify-between text-xs ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'}`}>
              <span className={isDark ? 'text-amber-100/60' : 'text-stone-400'}>Total Keseluruhan Order:</span>
              <span className={`font-bold font-mono ${isDark ? 'text-white' : 'text-stone-950'}`}>
                {data.order_statuses.reduce((sum, s) => sum + s.total, 0)} Pesanan
              </span>
            </div>
          </div>
        </div>

        {/* =====================================================
          MONITORING PRODUK YANG TAMPIL DI MENU PUBLIK
      ====================================================== */}
        <ProductMonitoringSection />

        {/* =====================================================
          PESANAN MASUK TERBARU (ACTION HUB & INVOICE WA)
      ====================================================== */}
        <div className={`animate-arbora-card stagger-6 rounded-2xl border shadow-2xs overflow-hidden ${isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'}`}>
          {/* Table Header & Search */}
          <div className={`border-b p-4 sm:p-6 ${isDark ? 'border-[#60241E]/60 bg-[#2D120F]/50' : 'border-stone-100 bg-stone-50/60'}`}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  {/* <span className="flex h-2 w-2 rounded-full bg-red-600" /> */}
                  <h2 className={`font-bold text-base sm:text-lg ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    Pesanan Masuk Terbaru
                  </h2>
                </div>
                <p className={`mt-0.5 text-xs ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
                  Kirim invoice resmi ke WhatsApp pemesan dan perbarui status proses dapur langsung dari sini.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                {/* Search Bar */}
                <div className="relative">
                  <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    placeholder="Cari no. order / nama / WA..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className={`h-10 w-full sm:w-64 rounded-xl border pl-9 pr-8 text-xs font-medium outline-none transition ${isDark
                      ? 'border-[#60241E] bg-[#1C0B09] text-white placeholder-stone-500 focus:border-[#F59E0B] focus:ring-1 focus:ring-[#F59E0B]'
                      : 'border-stone-200 bg-white text-stone-900 placeholder-stone-400 focus:border-red-600 focus:ring-1 focus:ring-red-600'
                      }`}
                  />
                  {orderSearch && (
                    <button
                      type="button"
                      onClick={() => setOrderSearch('')}
                      className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-stone-400 hover:text-stone-200' : 'text-stone-400 hover:text-stone-700'}`}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <Link
                  to="/admin/orders"
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-2xs transition shrink-0 ${isDark
                    ? 'border-[#60241E] bg-[#1C0B09] text-stone-200 hover:bg-[#2D120F]'
                    : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50'
                    }`}
                >
                  <span>Lihat Semua ({data.recent_orders?.length ?? 0})</span>
                  <ChevronRight size={14} />
                </Link>
              </div>
            </div>

            {/* Status Tabs Filter */}
            <div className={`mt-4 flex items-center gap-1.5 overflow-x-auto pt-2 border-t scrollbar-none ${isDark ? 'border-[#60241E]/60' : 'border-stone-200/60'}`}>
              {[
                { label: 'Semua Pesanan', value: '', icon: LayoutGrid },
                { label: 'Menunggu', value: 'pending', icon: Clock },
                { label: 'Diproses Dapur', value: 'processing', icon: ChefHat },
                { label: 'Selesai', value: 'completed', icon: CheckCircle2 },
                { label: 'Dibatalkan', value: 'cancelled', icon: XCircle },
              ].map((tab) => {
                const TabIcon = tab.icon
                const isActive = orderFilterStatus === tab.value

                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setOrderFilterStatus(tab.value)}
                    className={`inline-flex items-center gap-1.5 shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${isActive
                      ? isDark
                        ? 'bg-[#95271D] text-white shadow-2xs'
                        : 'bg-stone-900 text-white shadow-2xs'
                      : isDark
                        ? 'bg-[#1C0B09] text-amber-100/80 hover:bg-[#2D120F] hover:text-white border border-[#60241E]'
                        : 'bg-white text-stone-600 hover:bg-stone-100 hover:text-stone-950 border border-stone-200'
                      }`}
                  >
                    <TabIcon size={13} className={isActive ? 'text-white' : 'text-stone-400'} />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left">
              <thead className={`text-[11px] font-bold uppercase tracking-wider border-b ${isDark ? 'bg-[#2D120F] text-amber-100/70 border-[#60241E]' : 'bg-[#FAF7F2] text-stone-600 border-stone-200'
                }`}>
                <tr>
                  <th className="px-5 py-3.5">Kode Order</th>
                  <th className="px-5 py-3.5">Pemesan & WhatsApp</th>
                  <th className="px-5 py-3.5">Rincian Menu & Porsi</th>
                  <th className="px-5 py-3.5">Status Pesanan</th>
                  <th className="px-5 py-3.5 text-right">Total Tagihan</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className={`divide-y text-xs ${isDark ? 'divide-[#60241E]/50' : 'divide-stone-200/80'}`}>
                {paginatedRecentOrders.length > 0 ? (
                  paginatedRecentOrders.map((order, rowIndex) => {
                    const invoiceUrl = generateDashboardWhatsAppInvoice(order)
                    const cleanPhone = order.customers_phone.replace(/[^0-9]/g, '')
                    const waChatUrl = `https://wa.me/${cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone}`

                    return (
                      <tr key={order.id} style={{ ['--i' as string]: rowIndex }} className={`arbora-row-in transition ${isDark ? 'hover:bg-[#2D120F]/60' : 'hover:bg-[#FAF7F2]/90'}`}>
                        {/* Order Code */}
                        <td className="whitespace-nowrap px-5 py-4 align-top">
                          <p className={`font-bold font-mono ${isDark ? 'text-white' : 'text-stone-950'}`}>
                            {order.order_code}
                          </p>
                          <p className={`mt-0.5 text-[11px] ${isDark ? 'text-amber-100/60' : 'text-stone-500'}`}>
                            {formatDate(order.created_at)}
                          </p>
                        </td>

                        {/* Customer & WA */}
                        <td className="whitespace-nowrap px-5 py-4 align-top">
                          <p className={`font-bold flex items-center gap-1.5 ${isDark ? 'text-stone-100' : 'text-stone-900'}`}>
                            <User size={13} className="text-stone-400" />
                            {order.customers_name}
                          </p>
                          <a
                            href={waChatUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                            title="Hubungi pelanggan via WhatsApp"
                          >
                            <MessageCircle size={13} />
                            {order.customers_phone}
                          </a>
                        </td>

                        {/* Menu Items & Portions */}
                        <td className="px-5 py-4 align-top max-w-xs">
                          {order.items && order.items.length > 0 ? (
                            <div className="space-y-1">
                              {order.items.map((it) => (
                                <div key={it.id} className="text-xs">
                                  <span className={`font-semibold ${isDark ? 'text-stone-200' : 'text-stone-900'}`}>{it.item_name}</span>
                                  <span className={`ml-1.5 inline-block rounded px-1.5 py-0.2 text-[10px] font-bold ${isDark ? 'bg-[#381612] text-amber-200' : 'bg-stone-100 text-stone-700'
                                    }`}>
                                    {it.quantity} porsi
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className={`text-xs ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>Menu Katering</p>
                          )}
                          <p className={`mt-1 text-[11px] flex items-center gap-1 ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                            <Calendar size={11} />
                            Acara: {formatDate(order.event_date)} {order.event_time ? `(${order.event_time})` : ''}
                          </p>
                        </td>

                        {/* Status Selector */}
                        <td className="px-5 py-4 align-top">
                          <div className="space-y-1.5 w-36">
                            <StatusBadge status={order.status} />

                            <select
                              value={order.status}
                              disabled={isUpdatingStatus}
                              onChange={(e) =>
                                handleStatusChange(order.id, e.target.value as OrderStatus)
                              }
                              className={`block w-full text-[11px] font-semibold rounded-lg px-2 py-1 outline-none transition disabled:opacity-50 ${isDark
                                ? 'bg-[#1C0B09] border border-[#60241E] text-stone-200 focus:border-[#F59E0B]'
                                : 'bg-white border border-stone-200 text-stone-800 focus:border-red-600'
                                }`}
                            >
                              <option value="pending">Menunggu</option>
                              <option value="processing">Diproses Dapur</option>
                              <option value="completed">Selesai</option>
                              <option value="cancelled">Dibatalkan</option>
                            </select>
                          </div>
                        </td>

                        {/* Total */}
                        <td className="whitespace-nowrap px-5 py-4 text-right align-top">
                          <p className={`font-bold font-mono ${isDark ? 'text-white' : 'text-stone-950'}`}>
                            {formatRupiah(order.total)}
                          </p>
                          {order.subtotal && (
                            <p className={`text-[10px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                              Subtotal: {formatRupiah(order.subtotal)}
                            </p>
                          )}
                        </td>

                        {/* Actions (Horizontal Icon Toolbar) */}
                        <td className="whitespace-nowrap px-5 py-4 text-right align-top">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className={`h-8 w-8 rounded-xl border flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs ${isDark
                                ? 'border-[#60241E] bg-[#1C0B09] text-stone-200 hover:bg-[#2D120F]'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                                }`}
                              title="Lihat Detail Pesanan"
                              aria-label="Detail"
                            >
                              <Eye size={14} />
                            </button>

                            <Link
                              to={`/admin/orders/${order.id}/edit`}
                              className={`h-8 w-8 rounded-xl border flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs ${isDark
                                ? 'border-amber-600/40 bg-amber-950/30 text-amber-300 hover:bg-amber-900/40'
                                : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                }`}
                              title="Edit Rincian Pesanan"
                              aria-label="Edit"
                            >
                              <Edit size={13} />
                            </Link>

                            <a
                              href={invoiceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`h-8 w-8 rounded-xl border flex items-center justify-center transition active:scale-95 shadow-2xs ${isDark
                                ? 'border-emerald-600/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              title="Kirim Invoice WhatsApp"
                              aria-label="Invoice WA"
                            >
                              <Receipt size={13} />
                            </a>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className={`py-12 text-center text-xs ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                      Tidak ada pesanan yang sesuai filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Order Cards (< md) */}
          <div className={`block md:hidden divide-y p-4 space-y-4 ${isDark ? 'divide-[#60241E]/50' : 'divide-stone-100'}`}>
            {paginatedRecentOrders.length > 0 ? (
              paginatedRecentOrders.map((order, rowIndex) => {
                const invoiceUrl = generateDashboardWhatsAppInvoice(order)
                const cleanPhone = order.customers_phone.replace(/[^0-9]/g, '')
                const waChatUrl = `https://wa.me/${cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone}`

                return (
                  <div
                    key={order.id}
                    style={{ ['--i' as string]: rowIndex }}
                    className={`arbora-row-in rounded-xl border p-4 shadow-2xs space-y-3 ${isDark ? 'border-[#60241E] bg-[#1C0B09]' : 'border-stone-200 bg-white'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className={`font-bold font-mono text-sm ${isDark ? 'text-white' : 'text-stone-900'}`}>
                          {order.order_code}
                        </span>
                        <p className={`text-[11px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                          {formatDate(order.created_at)}
                        </p>
                      </div>

                      <StatusBadge status={order.status} />
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className={`font-semibold flex items-center gap-1.5 ${isDark ? 'text-stone-100' : 'text-stone-900'}`}>
                        <User size={13} className="text-stone-400" />
                        {order.customers_name}
                      </p>
                      <a
                        href={waChatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                      >
                        <MessageCircle size={13} />
                        {order.customers_phone}
                      </a>
                    </div>

                    {/* Items preview */}
                    <div className={`rounded-lg p-2 text-xs space-y-0.5 ${isDark ? 'bg-[#2D120F]' : 'bg-stone-50'}`}>
                      {order.items && order.items.length > 0 ? (
                        order.items.map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span className={`font-medium ${isDark ? 'text-stone-200' : 'text-stone-800'}`}>{it.item_name}</span>
                            <span className={`font-bold ${isDark ? 'text-amber-200' : 'text-stone-600'}`}>{it.quantity} porsi</span>
                          </div>
                        ))
                      ) : (
                        <p className={isDark ? 'text-amber-100/70' : 'text-stone-500'}>Menu Katering</p>
                      )}
                    </div>

                    <div className={`flex items-center justify-between pt-1 border-t text-xs ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'}`}>
                      <div>
                        <span className={`text-[10px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>Total Tagihan:</span>
                        <p className={`font-bold font-mono text-sm ${isDark ? 'text-white' : 'text-stone-950'}`}>
                          {formatRupiah(order.total)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className={`h-8 w-8 rounded-xl border flex items-center justify-center transition active:scale-95 cursor-pointer ${isDark
                            ? 'border-[#60241E] bg-[#240E0C] text-stone-200'
                            : 'border-stone-200 bg-white text-stone-700'
                            }`}
                          title="Lihat Detail Pesanan"
                          aria-label="Detail"
                        >
                          <Eye size={14} />
                        </button>

                        <Link
                          to={`/admin/orders/${order.id}/edit`}
                          className={`h-8 w-8 rounded-xl border flex items-center justify-center transition active:scale-95 cursor-pointer ${isDark
                            ? 'border-amber-600/40 bg-amber-950/30 text-amber-300'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                          title="Edit Pesanan"
                          aria-label="Edit"
                        >
                          <Edit size={13} />
                        </Link>

                        <a
                          href={invoiceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`h-8 w-8 rounded-xl border flex items-center justify-center transition active:scale-95 ${isDark
                            ? 'border-emerald-600/40 bg-emerald-950/40 text-emerald-300'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            }`}
                          title="Kirim Invoice WhatsApp"
                          aria-label="Invoice WA"
                        >
                          <Receipt size={13} />
                        </a>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className={`py-8 text-center text-xs ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                Tidak ada pesanan yang sesuai filter.
              </div>
            )}
          </div>

          {/* Pagination Footer Pesanan Masuk Terbaru (Maksimal 10 Baris) */}
          <Pagination
            currentPage={orderPage}
            lastPage={recentOrdersLastPage}
            total={recentOrdersTotal}
            onPageChange={setOrderPage}
            itemName="pesanan masuk"
          />
        </div>

        {/* =====================================================
          ORDER DETAIL MODAL
      ====================================================== */}
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-stone-950/70 backdrop-blur-xs transition-opacity">
            <div className={`w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl sm:rounded-3xl border shadow-2xl overflow-hidden ${isDark ? 'border-[#60241E] bg-[#240E0C] text-stone-100' : 'border-stone-200 bg-white text-stone-900'
              }`}>
              {/* Modal Header */}
              <div className={`border-b px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between shrink-0 ${isDark ? 'border-[#60241E] bg-[#2D120F]' : 'border-stone-100 bg-stone-50'
                }`}>
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 mr-2">
                  <div className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${isDark ? 'bg-[#95271D] text-white' : 'bg-stone-900 text-white'
                    }`}>
                    <Receipt size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className={`font-bold text-sm sm:text-base truncate ${isDark ? 'text-white' : 'text-stone-950'}`}>
                      Detail: {selectedOrder.order_code}
                    </h3>
                    <p className={`text-[11px] sm:text-xs truncate ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                      Masuk pada {formatDate(selectedOrder.created_at)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className={`rounded-lg p-1.5 transition shrink-0 ${isDark ? 'text-stone-400 hover:bg-[#381612] hover:text-stone-200' : 'text-stone-400 hover:bg-stone-200 hover:text-stone-700'
                    }`}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 space-y-4 sm:space-y-5 overscroll-contain">
                {/* Status Switcher Row */}
                <div className={`rounded-xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${isDark ? 'border-[#60241E] bg-[#1C0B09]' : 'border-stone-200 bg-stone-50/70'
                  }`}>
                  <div>
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                      Status Saat Ini
                    </p>
                    <div className="mt-1">
                      <StatusBadge status={selectedOrder.status} />
                    </div>
                  </div>

                  <div>
                    <p className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                      Ubah Status Cepat:
                    </p>
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                      {[
                        { status: 'pending', label: 'Menunggu' },
                        { status: 'processing', label: 'Diproses Dapur' },
                        { status: 'completed', label: 'Selesai' },
                        { status: 'cancelled', label: 'Dibatalkan' },
                      ].map((st) => (
                        <button
                          key={st.status}
                          type="button"
                          disabled={isUpdatingStatus || selectedOrder.status === st.status}
                          onClick={() =>
                            handleStatusChange(selectedOrder.id, st.status as OrderStatus)
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition text-center ${selectedOrder.status === st.status
                            ? isDark
                              ? 'bg-[#95271D] text-white shadow-2xs'
                              : 'bg-stone-900 text-white shadow-2xs'
                            : isDark
                              ? 'bg-[#240E0C] border border-[#60241E] text-stone-200 hover:bg-[#2D120F]'
                              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                            } disabled:opacity-50`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Customer & Event Details */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className={`rounded-xl border p-4 space-y-2 ${isDark ? 'border-[#60241E] bg-[#1C0B09]/60' : 'border-stone-200'}`}>
                    <p className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                      Data Pemesan
                    </p>
                    <p className={`font-bold text-sm flex items-center gap-1.5 ${isDark ? 'text-stone-100' : 'text-stone-900'}`}>
                      <User size={15} className="text-stone-400" />
                      {selectedOrder.customers_name}
                    </p>
                    <a
                      href={`https://wa.me/${selectedOrder.customers_phone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1.5"
                    >
                      <MessageCircle size={14} />
                      {selectedOrder.customers_phone}
                    </a>
                  </div>

                  <div className={`rounded-xl border p-4 space-y-2 ${isDark ? 'border-[#60241E] bg-[#1C0B09]/60' : 'border-stone-200'}`}>
                    <p className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                      Waktu & Alamat Acara
                    </p>
                    <p className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? 'text-stone-100' : 'text-stone-900'}`}>
                      <Calendar size={14} className="text-stone-400" />
                      {formatDate(selectedOrder.event_date)}{' '}
                      {selectedOrder.event_time && `(${selectedOrder.event_time})`}
                    </p>
                    {selectedOrder.delivery_address && (
                      <p className={`text-xs flex items-start gap-1.5 ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
                        <MapPin size={14} className="text-stone-400 shrink-0 mt-0.5" />
                        <span>{selectedOrder.delivery_address}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Notes */}
                {selectedOrder.notes && (
                  <div className={`rounded-xl border p-3.5 text-xs ${isDark ? 'border-amber-800/80 bg-amber-950/40 text-amber-200' : 'border-amber-200 bg-amber-50/60 text-amber-900'
                    }`}>
                    <span className="font-bold">Catatan Pemesan:</span> {selectedOrder.notes}
                  </div>
                )}

                {/* Items Breakdown */}
                <div className={`rounded-xl border overflow-hidden ${isDark ? 'border-[#60241E]' : 'border-stone-200'}`}>
                  <div className={`px-4 py-2 border-b text-xs font-bold uppercase tracking-wider ${isDark ? 'bg-[#2D120F] border-[#60241E] text-amber-100/70' : 'bg-stone-50 border-stone-200 text-stone-500'
                    }`}>
                    Rincian Item Menu
                  </div>
                  <div className={`divide-y p-2 ${isDark ? 'divide-[#60241E]/40' : 'divide-stone-100'}`}>
                    {selectedOrder.items && selectedOrder.items.length > 0 ? (
                      selectedOrder.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between p-2.5 text-xs">
                          <div>
                            <p className={`font-semibold ${isDark ? 'text-stone-200' : 'text-stone-900'}`}>{item.item_name}</p>
                            <p className={`font-mono text-[11px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                              {formatRupiah(item.price)} x {item.quantity} porsi
                            </p>
                          </div>
                          <p className={`font-bold font-mono ${isDark ? 'text-white' : 'text-stone-950'}`}>
                            {formatRupiah(item.subtotal)}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className={`p-4 text-center text-xs ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                        Rincian menu katering standar.
                      </div>
                    )}
                  </div>

                  {/* Total Cost Breakdown */}
                  <div className={`p-4 border-t space-y-1 text-xs ${isDark ? 'bg-[#2D120F]/60 border-[#60241E]' : 'bg-stone-50 border-stone-200'
                    }`}>
                    <div className={`flex justify-between ${isDark ? 'text-amber-100/80' : 'text-stone-600'}`}>
                      <span>Subtotal Menu</span>
                      <span className="font-mono">{formatRupiah(selectedOrder.subtotal || selectedOrder.total)}</span>
                    </div>
                    <div className={`flex justify-between ${isDark ? 'text-amber-100/80' : 'text-stone-600'}`}>
                      <span>Ongkos Kirim</span>
                      <span className="font-mono">{formatRupiah(selectedOrder.delivery_fee || 0)}</span>
                    </div>
                    <div className={`flex justify-between text-sm font-bold pt-2 border-t ${isDark ? 'text-white border-[#60241E]' : 'text-stone-950 border-stone-200'
                      }`}>
                      <span>Total Tagihan</span>
                      <span className="font-poppins">{formatRupiah(selectedOrder.total)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Actions Footer */}
              <div className={`border-t px-4 py-3 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0 ${isDark ? 'border-[#60241E] bg-[#2D120F]' : 'border-stone-100 bg-stone-50'
                }`}>
                <p className={`text-xs hidden sm:block ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                  Kirim invoice resmi langsung ke nomor WhatsApp pemesan.
                </p>

                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className={`px-4 py-2 rounded-xl border text-xs font-semibold transition text-center justify-center ${isDark ? 'border-[#60241E] text-stone-200 hover:bg-[#381612]' : 'border-stone-200 text-stone-700 hover:bg-white'
                      }`}
                  >
                    Tutup
                  </button>

                  <a
                    href={generateDashboardWhatsAppInvoice(selectedOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xs hover:bg-emerald-700 transition text-center"
                  >
                    <Receipt size={14} className="shrink-0" />
                    <span className="truncate">Kirim Invoice WA</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

/* =====================================================
    PRODUCT MONITORING SECTION (LIVE ACTIVE PRODUCTS)
====================================================== */
function ProductMonitoringSection() {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  const [productPage, setProductPage] = useState(1)
  const productPerPage = 10

  const { data: products, isLoading } = useQuery({
    queryKey: ['dashboard-products'],
    queryFn: productService.getAll,
  })

  const productTotal = products?.length ?? 0
  const productLastPage = Math.ceil(productTotal / productPerPage) || 1
  const paginatedProducts = useMemo(() => {
    if (!products) return []
    const start = (productPage - 1) * productPerPage
    return products.slice(start, start + productPerPage)
  }, [products, productPage])

  return (
    <div className={`rounded-2xl border p-5 sm:p-6 shadow-2xs space-y-4 sm:space-y-5 ${isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'
      }`}>
      <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b ${isDark ? 'border-[#60241E]/60' : 'border-stone-100'
        }`}>
        <div>
          <div className="flex items-center gap-2">
            {/* <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> */}
            <h2 className={`font-bold text-base sm:text-lg ${isDark ? 'text-white' : 'text-stone-950'}`}>
              Monitoring Produk Menu Publik
            </h2>
          </div>
          <p className={`mt-0.5 text-xs ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
            Katalog katering aktif yang saat ini tampil dan dapat langsung dipesan oleh pelanggan di website (maks. 10 per halaman).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/products/create"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-2xs transition ${isDark
              ? 'border-[#60241E] bg-[#1C0B09] text-stone-200 hover:bg-[#2D120F]'
              : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50'
              }`}
          >
            <Plus size={13} />
            <span>Tambah Produk</span>
          </Link>

          <Link
            to="/admin/products"
            className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${isDark ? 'text-amber-200/90 hover:text-amber-300' : 'text-stone-900 hover:text-red-600'
              }`}
          >
            <span>Kelola Semua ({products?.length ?? 0})</span>
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-1">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className={`h-20 rounded-xl animate-pulse ${isDark ? 'bg-[#2D120F]' : 'bg-stone-100'}`} />
          ))}
        </div>
      ) : paginatedProducts.length > 0 ? (
        <>
          <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-1">
            {paginatedProducts.map((product) => {
              const displayImage = getProductDisplayImage(product)
              const minOrder = product.minimum_order || 10

              return (
                <div
                  key={product.id}
                  className={`group relative flex items-center gap-3 rounded-2xl border p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${isDark
                    ? 'border-[#60241E] bg-[#1C0B09]/90 hover:bg-[#2D120F] hover:border-amber-500/40'
                    : 'border-stone-200 bg-[#FAF7F2]/80 hover:bg-white hover:border-amber-300'
                    }`}
                >
                  {/* Thumbnail */}
                  <div className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl relative ring-1 ${isDark ? 'bg-[#2D120F] ring-white/10' : 'bg-stone-200 ring-black/5'}`}>
                    <img
                      src={displayImage}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-block rounded-md px-1.5 py-0.5 text-[9px] font-bold border ${isDark
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          }`}
                      >
                        Aktif
                      </span>
                      {product.category && (
                        <span className={`text-[10px] font-medium truncate ${isDark ? 'text-amber-100/65' : 'text-stone-600'}`}>
                          {product.category.name}
                        </span>
                      )}
                    </div>

                    <h4 className={`font-bold text-xs truncate mt-1 ${isDark ? 'text-white' : 'text-stone-950'}`} title={product.name}>
                      {product.name}
                    </h4>

                    <p className={`text-xs font-extrabold font-mono mt-0.5 ${isDark ? 'text-amber-300' : 'text-[#9E1B16]'}`}>
                      {formatRupiah(product.price)}
                    </p>

                    <p className={`text-[10px] font-medium ${isDark ? 'text-amber-100/60' : 'text-stone-500'}`}>
                      Min. {minOrder} porsi
                    </p>
                  </div>

                  {/* Quick Edit Icon Link */}
                  <Link
                    to={`/admin/products/${product.id}/edit`}
                    className={`opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg border shadow-2xs shrink-0 ${isDark
                      ? 'bg-[#240E0C] border-[#60241E] text-stone-300 hover:text-white hover:bg-[#381612]'
                      : 'bg-white border-stone-200 text-stone-600 hover:text-stone-950 hover:bg-stone-50'
                      }`}
                    title="Edit produk ini"
                  >
                    <Edit size={13} />
                  </Link>
                </div>
              )
            })}
          </div>

          {/* Pagination Footer Menu Produk */}
          <Pagination
            currentPage={productPage}
            lastPage={productLastPage}
            total={productTotal}
            onPageChange={setProductPage}
            itemName="produk menu"
            className="rounded-xl border border-dashed mt-2"
          />
        </>
      ) : (
        <div className={`py-8 text-center text-xs ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
          Belum ada produk aktif yang tampil di menu.
        </div>
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  const normalized = status.toLowerCase()
  const styles: Record<string, string> = isDark
    ? {
      pending: 'bg-amber-950/60 text-amber-300 border-amber-800/80',
      confirmed: 'bg-blue-950/60 text-blue-300 border-blue-800/80',
      processing: 'bg-blue-950/60 text-blue-300 border-blue-800/80',
      completed: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/80',
      cancelled: 'bg-red-950/60 text-red-300 border-red-800/80',
    }
    : {
      pending: 'bg-amber-50 text-amber-800 border-amber-200',
      confirmed: 'bg-blue-50 text-blue-800 border-blue-200',
      processing: 'bg-blue-50 text-blue-800 border-blue-200',
      completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      cancelled: 'bg-red-50 text-red-800 border-red-200',
    }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${styles[normalized] ?? (isDark ? 'bg-stone-800 text-stone-300 border-stone-700' : 'bg-stone-100 text-stone-700 border-stone-200')
        }`}
    >
      {formatStatus(status)}
    </span>
  )
}

function DashboardSkeleton() {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  return (
    <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8 p-4 sm:p-6 lg:p-8">
      <div className="space-y-2">
        <div className={`h-4 w-32 animate-pulse rounded-full ${isDark ? 'bg-[#2D120F]' : 'bg-stone-200'}`} />
        <div className={`h-8 w-64 animate-pulse rounded-xl ${isDark ? 'bg-[#2D120F]' : 'bg-stone-200'}`} />
        <div className={`h-4 w-96 animate-pulse rounded-lg ${isDark ? 'bg-[#2D120F]' : 'bg-stone-200'}`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className={`h-32 animate-pulse rounded-2xl ${isDark ? 'bg-[#240E0C] border border-[#60241E]/60' : 'bg-stone-100'}`} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className={`h-72 animate-pulse rounded-2xl xl:col-span-2 ${isDark ? 'bg-[#240E0C] border border-[#60241E]/60' : 'bg-stone-100'}`} />
        <div className={`h-72 animate-pulse rounded-2xl ${isDark ? 'bg-[#240E0C] border border-[#60241E]/60' : 'bg-stone-100'}`} />
      </div>

      <div className={`h-64 animate-pulse rounded-2xl ${isDark ? 'bg-[#240E0C] border border-[#60241E]/60' : 'bg-stone-100'}`} />
    </div>
  )
}
