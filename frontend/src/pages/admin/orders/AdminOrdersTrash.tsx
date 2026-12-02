import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Calendar,
  Clock,
  Info,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
} from 'lucide-react'
import { toast } from 'sonner'

import { ordersService } from '../../../services/orders.service'
import type { Order } from '../../../types/orders'
import { useThemeStore } from '../../../stores/theme.store'
import { useAuthStore } from '../../../stores/auth.store'
import useDebounce from '../../../hooks/useDebounce'
import PageLoader from '../../../components/ui/PageLoader'
import Pagination from '../../../components/ui/Pagination'
import OrderStatusBadge from '../../../components/admin/orders/OrderStatusBadge'
import PaymentStatusBadge from '../../../components/admin/orders/PaymentStatusBadge'
import ConfirmDeleteModal from '../../../components/admin/ConfirmDeleteModal'
import ConfirmRestoreModal from '../../../components/admin/ConfirmRestoreModal'

function formatRupiah(value: string | number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function formatDate(date: string) {
  if (!date) return '-'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(date))
  } catch {
    return date
  }
}

function formatDateTime(date?: string | null) {
  if (!date) return '-'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date))
  } catch {
    return date
  }
}

function getRetentionInfo(deletedAt?: string | null) {
  if (!deletedAt) {
    return { label: 'Tersisa 7 hari', urgent: false }
  }
  const deletedTime = new Date(deletedAt).getTime()
  const expiresTime = deletedTime + 7 * 24 * 60 * 60 * 1000
  const remainingMs = expiresTime - Date.now()

  if (remainingMs <= 0) {
    return { label: 'Segera dihapus permanen', urgent: true }
  }

  const remainingHours = Math.ceil(remainingMs / (1000 * 60 * 60))
  const remainingDays = Math.ceil(remainingMs / (1000 * 60 * 60 * 24))

  if (remainingHours < 24) {
    return { label: `Tersisa ${remainingHours} jam lagi`, urgent: true }
  }

  return {
    label: `Tersisa ${remainingDays} hari lagi`,
    urgent: remainingDays <= 2,
  }
}

export default function AdminOrdersTrash() {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  const user = useAuthStore((state) => state.user)
  const isSuperAdmin = user?.role === 'super_admin'
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 350)

  const [orderToRestore, setOrderToRestore] = useState<Order | null>(null)
  const [orderToForceDelete, setOrderToForceDelete] = useState<Order | null>(null)
  const [isRestoring, setIsRestoring] = useState(false)
  const [isForceDeleting, setIsForceDeleting] = useState(false)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin-orders-trash', page, debouncedSearch],
    queryFn: () =>
      ordersService.getTrashed({
        page,
        per_page: 10,
        search: debouncedSearch.trim() || undefined,
      }),
  })

  const orders = data?.orders ?? []
  const pagination = data?.pagination

  const invalidateOrderRelatedQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-orders-trash'] })
    queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['admin-today-capacity'] })
    queryClient.invalidateQueries({ queryKey: ['admin-capacity-overview'] })
    queryClient.invalidateQueries({ queryKey: ['admin-order-recap'] })
  }

  const handleRestoreOrder = async () => {
    if (!orderToRestore) return

    try {
      setIsRestoring(true)
      await ordersService.restore(orderToRestore.id)
      toast.success(
        `Pesanan ${orderToRestore.order_code} berhasil dipulihkan ke Pesanan Masuk.`
      )
      setOrderToRestore(null)
      invalidateOrderRelatedQueries()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal memulihkan pesanan.')
    } finally {
      setIsRestoring(false)
    }
  }

  const handleForceDeleteOrder = async () => {
    if (!orderToForceDelete) return

    try {
      setIsForceDeleting(true)
      await ordersService.forceDelete(orderToForceDelete.id)
      toast.success(
        `Pesanan ${orderToForceDelete.order_code} telah dihapus permanen.`
      )
      setOrderToForceDelete(null)
      invalidateOrderRelatedQueries()
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Gagal menghapus pesanan secara permanen.'
      )
    } finally {
      setIsForceDeleting(false)
    }
  }

  return (
    <>
      <PageLoader
        isLoading={isLoading}
        text="Memuat Sampah Pesanan..."
        subtext="Mengambil daftar pesanan terhapus dalam 7 hari terakhir"
        minDuration={300}
      />

      <div
        className={`min-h-screen space-y-5 sm:space-y-6 p-4 sm:p-6 lg:p-8 pb-24 transition-colors duration-300 ${
          isDark ? 'text-stone-100' : 'text-stone-900'
        }`}
      >
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">
              <Trash2 size={11} />
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Retensi Otomatis 7 Hari
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl 2xl:text-3xl font-bold tracking-tight">
                Sampah Pesanan
              </h1>
              {pagination && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isDark
                      ? 'bg-[#2C1A18] text-amber-300 border border-[#462925]'
                      : 'bg-stone-100 text-stone-700 border border-stone-200'
                  }`}
                >
                  {pagination.total} item
                </span>
              )}
            </div>

            <p className={`text-xs sm:text-sm max-w-2xl ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
              Pesanan yang dihapus disimpan sementara di sini selama 7 hari dan tidak dihitung dalam
              omset maupun kuota dapur. Anda dapat memulihkannya kapan saja sebelum batas waktu berakhir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/admin/orders"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition active:scale-95 ${
                isDark
                  ? 'border-[#382321] bg-[#1F1413] text-stone-200 hover:bg-[#2A1B19]'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 shadow-2xs'
              }`}
            >
              <ArrowLeft size={14} />
              <span>Pesanan Masuk</span>
            </Link>

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition active:scale-95 cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'border-[#382321] bg-[#1F1413] text-stone-200 hover:bg-[#2A1B19]'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 shadow-2xs'
              }`}
            >
              <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
              <span>Segarkan</span>
            </button>
          </div>
        </div>

        {/* Retention Info Banner */}
        <div
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs ${
            isDark
              ? 'border-amber-900/40 bg-amber-950/20 text-amber-200/90'
              : 'border-amber-200/80 bg-amber-50/70 text-amber-900'
          }`}
        >
          <Info size={16} className="shrink-0 mt-0.5 text-amber-500" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Info Pemulihan & Hak Akses:
            </p>
            <p className={isDark ? 'text-amber-200/75' : 'text-amber-800/90'}>
              Semua admin dapat memulihkan (rollback) pesanan dalam 7 hari. Penghapusan permanen
              sebelum 7 hari hanya dapat dilakukan oleh Super Admin, atau akan dibersihkan otomatis
              setelah 7 hari.
            </p>
          </div>
        </div>

        {/* Search Toolbar */}
        <div
          className={`rounded-2xl border p-3 sm:p-4 ${
            isDark
              ? 'border-[#382321] bg-[#1A1211]'
              : 'border-stone-200/90 bg-white shadow-2xs'
          }`}
        >
          <div className="relative w-full sm:max-w-md">
            <Search
              size={15}
              className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${
                isDark ? 'text-stone-500' : 'text-stone-400'
              }`}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode order, nama pemesan, no. WA..."
              className={`w-full rounded-xl border pl-10 pr-4 py-2 text-xs sm:text-sm outline-none transition ${
                isDark
                  ? 'border-[#382321] bg-[#140D0C] text-white placeholder-stone-500 focus:border-amber-500/60'
                  : 'border-stone-200 bg-stone-50 text-stone-900 placeholder-stone-400 focus:border-red-600 focus:bg-white'
              }`}
            />
          </div>
        </div>

        {/* Main Content Area */}
        <div
          className={`rounded-2xl border overflow-hidden ${
            isDark
              ? 'border-[#382321] bg-[#1A1211]'
              : 'border-stone-200/90 bg-white shadow-2xs'
          }`}
        >
          {orders.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl mb-3 ${
                  isDark ? 'bg-[#251715] text-stone-500' : 'bg-stone-100 text-stone-400'
                }`}
              >
                <Trash2 size={22} />
              </div>
              <p className="text-sm font-bold">Sampah Pesanan Kosong</p>
              <p className={`text-xs mt-1 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                {debouncedSearch
                  ? 'Tidak ada pesanan terhapus yang cocok dengan pencarian Anda.'
                  : 'Belum ada pesanan yang dihapus dalam 7 hari terakhir.'}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className={`border-b text-[10px] 2xl:text-[11px] font-bold uppercase tracking-wider ${
                        isDark
                          ? 'border-[#382321] bg-[#140D0C] text-stone-400'
                          : 'border-stone-200/90 bg-[#FAF8F5] text-stone-500'
                      }`}
                    >
                      <th className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-3.5 whitespace-nowrap">
                        Kode & Pemesan
                      </th>
                      <th className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-3.5 min-w-[160px] 2xl:min-w-[200px]">
                        Rincian Menu
                      </th>
                      <th className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-3.5 whitespace-nowrap">
                        Jadwal Acara
                      </th>
                      <th className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-3.5 whitespace-nowrap">
                        Total & Status
                      </th>
                      <th className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-3.5 whitespace-nowrap">
                        Dihapus & Sisa Waktu
                      </th>
                      <th className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-3.5 text-right whitespace-nowrap">
                        Aksi
                      </th>
                    </tr>
                  </thead>

                  <tbody
                    className={`divide-y text-[11px] 2xl:text-xs ${
                      isDark ? 'divide-[#2A1816]' : 'divide-stone-100'
                    }`}
                  >
                    {orders.map((order) => {
                      const retention = getRetentionInfo(order.deleted_at)
                      const itemsList = order.items || []
                      const totalPortions = itemsList.reduce(
                        (sum, it) => sum + Number(it.quantity || 0),
                        0
                      )

                      return (
                        <tr
                          key={order.id}
                          className={`transition-colors ${
                            isDark ? 'hover:bg-[#201514]' : 'hover:bg-[#FAF8F5]/90'
                          }`}
                        >
                          {/* Kode & Pemesan */}
                          <td className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-4 align-top whitespace-nowrap">
                            <span
                              className={`font-mono font-bold block ${
                                isDark ? 'text-amber-300' : 'text-stone-900'
                              }`}
                            >
                              {order.order_code}
                            </span>
                            <div className="mt-1 flex items-center gap-1.5 font-semibold">
                              <User size={12} className="text-amber-500 shrink-0" />
                              <span className="truncate max-w-[140px] 2xl:max-w-[180px]">
                                {order.customers_name}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] 2xl:text-[11px] block mt-0.5 ${
                                isDark ? 'text-stone-400' : 'text-stone-500'
                              }`}
                            >
                              {order.customers_phone}
                            </span>
                          </td>

                          {/* Rincian Menu */}
                          <td className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-4 align-top">
                            <div className="space-y-1">
                              {itemsList.slice(0, 2).map((item, idx) => (
                                <div key={idx} className="flex items-center gap-1.5">
                                  <span className="font-semibold line-clamp-1">
                                    {item.item_name}
                                  </span>
                                  <span
                                    className={`shrink-0 rounded px-1.5 py-0.2 text-[10px] font-bold ${
                                      isDark
                                        ? 'bg-[#2C1A18] text-amber-300'
                                        : 'bg-stone-100 text-stone-700'
                                    }`}
                                  >
                                    {item.quantity}x
                                  </span>
                                </div>
                              ))}
                              {itemsList.length > 2 && (
                                <span
                                  className={`text-[10px] font-medium ${
                                    isDark ? 'text-stone-400' : 'text-stone-500'
                                  }`}
                                >
                                  +{itemsList.length - 2} menu lainnya
                                </span>
                              )}
                              <div
                                className={`text-[10px] ${
                                  isDark ? 'text-stone-400' : 'text-stone-500'
                                }`}
                              >
                                Total: {totalPortions} porsi
                              </div>
                            </div>
                          </td>

                          {/* Jadwal Acara */}
                          <td className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-4 align-top whitespace-nowrap">
                            <div className="flex items-center gap-1.5 font-semibold">
                              <Calendar size={12} className="text-amber-500 shrink-0" />
                              <span>{formatDate(order.event_date)}</span>
                            </div>
                            {order.event_time && (
                              <span
                                className={`text-[10px] 2xl:text-[11px] block mt-0.5 ${
                                  isDark ? 'text-stone-400' : 'text-stone-500'
                                }`}
                              >
                                Jam {order.event_time}
                              </span>
                            )}
                          </td>

                          {/* Total & Status */}
                          <td className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-4 align-top whitespace-nowrap space-y-1.5">
                            <div className="font-bold font-mono">
                              {formatRupiah(order.total)}
                            </div>
                            <div className="flex flex-wrap items-center gap-1">
                              <OrderStatusBadge status={order.status} />
                              <PaymentStatusBadge status={order.payment_status} />
                            </div>
                          </td>

                          {/* Dihapus Pada & Sisa Waktu */}
                          <td className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-4 align-top whitespace-nowrap space-y-1.5">
                            <div
                              className={`flex items-center gap-1 text-[10px] 2xl:text-[11px] ${
                                isDark ? 'text-stone-300' : 'text-stone-600'
                              }`}
                            >
                              <Clock size={11} className="shrink-0 text-stone-400" />
                              <span>{formatDateTime(order.deleted_at)}</span>
                            </div>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                                retention.urgent
                                  ? isDark
                                    ? 'bg-rose-950/60 text-rose-300 border-rose-800/60'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                  : isDark
                                    ? 'bg-amber-950/40 text-amber-300 border-amber-800/50'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {retention.label}
                            </span>
                          </td>

                          {/* Aksi */}
                          <td className="px-2.5 py-3 xl:px-3.5 2xl:px-5 2xl:py-4 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setOrderToRestore(order)}
                                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                                  isDark
                                    ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                                title="Pulihkan pesanan ke daftar aktif"
                              >
                                <RotateCcw size={12} />
                                <span>Pulihkan</span>
                              </button>

                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setOrderToForceDelete(order)}
                                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                                    isDark
                                      ? 'border-rose-800/60 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50'
                                      : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                  }`}
                                  title="Hapus permanen (Khusus Super Admin)"
                                >
                                  <Trash2 size={12} />
                                  <span className="hidden xl:inline">Hapus Permanen</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View (< md) */}
              <div className={`md:hidden divide-y ${isDark ? 'divide-[#2A1816]' : 'divide-stone-100'}`}>
                {orders.map((order) => {
                  const retention = getRetentionInfo(order.deleted_at)
                  const itemsList = order.items || []

                  return (
                    <div key={order.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className={`font-mono font-bold text-xs block ${
                              isDark ? 'text-amber-300' : 'text-stone-900'
                            }`}
                          >
                            {order.order_code}
                          </span>
                          <p className="text-sm font-bold mt-0.5">{order.customers_name}</p>
                          <p className={`text-xs ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                            {order.customers_phone}
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border shrink-0 ${
                            retention.urgent
                              ? isDark
                                ? 'bg-rose-950/60 text-rose-300 border-rose-800/60'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                              : isDark
                                ? 'bg-amber-950/40 text-amber-300 border-amber-800/50'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {retention.label}
                        </span>
                      </div>

                      <div
                        className={`rounded-xl border p-2.5 text-xs space-y-1 ${
                          isDark
                            ? 'border-[#2E1B19] bg-[#140D0C]'
                            : 'border-stone-200/80 bg-stone-50/70'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className={isDark ? 'text-stone-400' : 'text-stone-500'}>
                            Acara: {formatDate(order.event_date)}
                          </span>
                          <span className="font-mono font-bold">{formatRupiah(order.total)}</span>
                        </div>
                        <div className={isDark ? 'text-stone-300' : 'text-stone-700'}>
                          {itemsList.slice(0, 2).map((it) => `${it.item_name} (${it.quantity}x)`).join(', ')}
                          {itemsList.length > 2 ? ` +${itemsList.length - 2} lainnya` : ''}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <OrderStatusBadge status={order.status} />
                          <PaymentStatusBadge status={order.payment_status} />
                        </div>
                      </div>

                      <div className={`text-[11px] flex items-center gap-1 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                        <Clock size={12} />
                        <span>Dihapus pada: {formatDateTime(order.deleted_at)}</span>
                      </div>

                      <div className={`grid gap-2 ${isSuperAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        <button
                          type="button"
                          onClick={() => setOrderToRestore(order)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 cursor-pointer ${
                            isDark
                              ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <RotateCcw size={14} />
                          <span>Pulihkan</span>
                        </button>

                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => setOrderToForceDelete(order)}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 cursor-pointer ${
                              isDark
                                ? 'border-rose-800/60 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50'
                                : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                          >
                            <Trash2 size={14} />
                            <span>Hapus Permanen</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Pagination */}
        {pagination && pagination.last_page > 1 && (
          <Pagination
            currentPage={pagination.current_page}
            lastPage={pagination.last_page}
            total={pagination.total}
            onPageChange={setPage}
            itemName="pesanan di sampah"
            className="rounded-2xl"
          />
        )}

        {/* Restore Confirmation Modal */}
        <ConfirmRestoreModal
          isOpen={!!orderToRestore}
          order={orderToRestore}
          onClose={() => setOrderToRestore(null)}
          onConfirm={handleRestoreOrder}
          isLoading={isRestoring}
        />

        {/* Force Delete Confirmation Modal (Super Admin Only) */}
        <ConfirmDeleteModal
          isOpen={!!orderToForceDelete}
          onClose={() => setOrderToForceDelete(null)}
          onConfirm={handleForceDeleteOrder}
          title="Hapus Pesanan Permanen"
          itemName={orderToForceDelete?.order_code || ''}
          itemType="pesanan"
          expectedConfirmation="HAPUS PERMANEN"
          description={
            orderToForceDelete ? (
              <>
                Apakah Anda yakin ingin menghapus permanen pesanan{' '}
                <strong className="text-amber-500 font-mono">
                  {orderToForceDelete.order_code}
                </strong>{' '}
                atas nama <strong>{orderToForceDelete.customers_name}</strong>? Data dan file bukti
                transfer tidak akan bisa dikembalikan lagi.
              </>
            ) : undefined
          }
          warningDetails="Tindakan ini menghapus data secara permanen dari database serta membersihkan file bukti transfer di server dan Google Drive."
          isLoading={isForceDeleting}
          confirmButtonText="Hapus Permanen"
        />
      </div>
    </>
  )
}

