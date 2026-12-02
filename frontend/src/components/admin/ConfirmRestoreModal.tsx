import React, { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Info, Loader2, RotateCcw, X } from 'lucide-react'
import { useThemeStore } from '../../stores/theme.store'
import type { Order } from '../../types/orders'

interface ConfirmRestoreModalProps {
  isOpen: boolean
  order: Order | null
  onClose: () => void
  onConfirm: () => Promise<void> | void
  isLoading?: boolean
}

function formatRupiah(value: string | number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

export default function ConfirmRestoreModal({
  isOpen,
  order,
  onClose,
  onConfirm,
  isLoading = false,
}: ConfirmRestoreModalProps) {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const expectedKeyword = 'PULIHKAN'
  const isMatched = inputValue.trim() === expectedKeyword
  const isCaseMismatch =
    !isMatched &&
    inputValue.trim().toLowerCase() === expectedKeyword.toLowerCase()

  useEffect(() => {
    if (isOpen) {
      setInputValue('')
      const timer = setTimeout(() => {
        inputRef.current?.focus()
      }, 60)
      return () => clearTimeout(timer)
    }
    setInputValue('')
  }, [isOpen, order?.id])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isLoading, onClose])

  if (!isOpen || !order) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isMatched || isLoading) return
    onConfirm()
  }

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose()
    }
  }

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-5 sm:p-6 overflow-hidden transition-all duration-300 ${
          isDark
            ? 'bg-[#180A08] border-[#5E221C] text-stone-100 shadow-black/80'
            : 'bg-white border-stone-200 text-stone-900 shadow-stone-900/15'
        }`}
      >
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div
          className={`flex items-start justify-between gap-3 pb-4 border-b ${
            isDark ? 'border-white/10' : 'border-stone-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/25 shadow-xs">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">Pulihkan Pesanan</h3>
              <p className={`text-xs ${isDark ? 'text-emerald-400/90' : 'text-emerald-700'}`}>
                Konfirmasi rollback ke daftar pesanan aktif
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className={`rounded-full p-2 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isDark
                ? 'text-stone-400 hover:text-white hover:bg-white/10'
                : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100'
            }`}
            title="Tutup dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="mt-4 space-y-3.5">
          <div className={`text-xs sm:text-sm ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
            Apakah Anda yakin ingin memulihkan pesanan{' '}
            <strong className="font-mono text-amber-500">{order.order_code}</strong> atas nama{' '}
            <strong className={isDark ? 'text-white' : 'text-stone-900'}>
              {order.customers_name}
            </strong>{' '}
            ({formatRupiah(order.total)})?
          </div>

          <div
            className={`p-3 rounded-xl border text-xs ${
              isDark
                ? 'bg-emerald-950/25 border-emerald-800/40 text-emerald-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <div className="flex items-start gap-2">
              <Info size={15} className="shrink-0 mt-0.5 text-emerald-500" />
              <div>
                Pesanan akan kembali tampil di <strong>Pesanan Masuk</strong> dan otomatis dihitung
                ulang pada omset dashboard, rekapitulasi, serta kapasitas dapur.
              </div>
            </div>
          </div>

          {/* Validation input */}
          <form onSubmit={handleSubmit} className="space-y-2.5 pt-1">
            <div
              className={`rounded-2xl border p-3.5 space-y-2 ${
                isDark ? 'bg-[#220E0B] border-[#441814]' : 'bg-stone-50 border-stone-200'
              }`}
            >
              <span
                className={`block text-xs font-medium ${
                  isDark ? 'text-stone-300' : 'text-stone-600'
                }`}
              >
                Untuk validasi rollback, ketik teks berikut:
              </span>

              <div
                className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                  isDark ? 'bg-[#180A08] border-[#5E221C]' : 'bg-white border-stone-200'
                }`}
              >
                <code className="text-xs sm:text-sm font-mono font-bold text-emerald-500 select-all tracking-wide">
                  {expectedKeyword}
                </code>
              </div>

              <div className="pt-1 space-y-1.5">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={`Ketik "${expectedKeyword}"`}
                  disabled={isLoading}
                  autoComplete="off"
                  spellCheck="false"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm outline-none transition disabled:opacity-50 ${
                    isMatched
                      ? isDark
                        ? 'border-emerald-500/70 bg-emerald-950/20 text-white ring-1 ring-emerald-500/50'
                        : 'border-emerald-500 bg-emerald-50/50 text-stone-900 ring-1 ring-emerald-500/50'
                      : isDark
                        ? 'border-[#5E221C] bg-[#180A08] text-white placeholder-stone-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30'
                        : 'border-stone-300 bg-white text-stone-900 placeholder-stone-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30'
                  }`}
                />

                <div className="flex items-center gap-1.5 text-[11px] min-h-[18px]">
                  {isMatched ? (
                    <span className="inline-flex items-center gap-1 text-emerald-500 font-medium">
                      <CheckCircle2 size={13} />
                      Validasi sesuai. Tombol pulihkan telah aktif.
                    </span>
                  ) : isCaseMismatch ? (
                    <span className="text-amber-500 font-medium">
                      Perhatikan huruf besar/kecil (gunakan huruf kapital).
                    </span>
                  ) : inputValue.length > 0 ? (
                    <span className={isDark ? 'text-stone-400' : 'text-stone-500'}>
                      Ketik teks persis sama seperti di atas untuk melanjutkan.
                    </span>
                  ) : (
                    <span className={isDark ? 'text-stone-500' : 'text-stone-400'}>
                      Ketik "{expectedKeyword}" untuk mengaktifkan tombol pulihkan.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold transition disabled:opacity-50 cursor-pointer ${
                  isDark
                    ? 'border-[#5E221C] bg-[#180A08] text-stone-300 hover:bg-[#25100D] hover:text-white'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                }`}
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={!isMatched || isLoading}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition ${
                  isMatched && !isLoading
                    ? 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer active:scale-[0.98]'
                    : 'bg-emerald-900/40 text-stone-400 border border-emerald-900/40 cursor-not-allowed opacity-50'
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Memulihkan...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw size={15} />
                    <span>Ya, Pulihkan Pesanan</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

