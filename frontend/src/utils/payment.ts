import type { PaymentStatus } from '../types/orders'

export const DP_PERCENTAGES = [50, 70] as const

export type DpPercentage = (typeof DP_PERCENTAGES)[number]

// 'dp' = DP dengan nominal di luar persentase baku (mis. data lama atau input manual)
export type PaymentOption = PaymentStatus | `dp-${DpPercentage}`

export const calculateDpAmount = (total: string | number, percentage: DpPercentage): number =>
  Math.round((Number(total) * percentage) / 100)

/** Menentukan opsi dropdown yang sesuai dengan status dan nominal terbayar. */
export const getPaymentOption = (
  status: PaymentStatus,
  paidAmount: string | number,
  total: string | number,
): PaymentOption => {
  if (status !== 'dp' || Number(total) <= 0) return status

  const match = DP_PERCENTAGES.find(
    (percentage) => calculateDpAmount(total, percentage) === Math.round(Number(paidAmount)),
  )
  return match ? `dp-${match}` : 'dp'
}

/** Mengubah opsi dropdown menjadi status dan nominal yang disimpan ke pesanan. */
export const resolvePaymentOption = (
  option: PaymentOption,
  total: string | number,
  currentPaidAmount: string | number,
): { status: PaymentStatus; paidAmount: number } => {
  if (option === 'paid') return { status: 'paid', paidAmount: Number(total) }
  if (option === 'unpaid') return { status: 'unpaid', paidAmount: 0 }

  const percentage = DP_PERCENTAGES.find((value) => option === `dp-${value}`)
  return {
    status: 'dp',
    paidAmount: percentage ? calculateDpAmount(total, percentage) : Number(currentPaidAmount) || 0,
  }
}

/** Peringatan bila nominal terbayar tidak lagi cocok dengan status dan total pesanan. */
export const getPaymentWarning = (
  status: PaymentStatus,
  paidAmount: number,
  total: number,
  originalTotal: number = total,
): string | null => {
  const formatRupiah = (value: number) => `Rp ${Math.round(value).toLocaleString('id-ID')}`
  const difference = Math.round(total - paidAmount)

  if (status === 'paid' && difference !== 0) {
    return difference > 0
      ? `Status Lunas, tetapi nominal dibayar masih kurang ${formatRupiah(difference)} dari total.`
      : `Status Lunas, tetapi nominal dibayar lebih ${formatRupiah(-difference)} dari total.`
  }
  if (status === 'dp' && Math.round(total) !== Math.round(originalTotal) && getPaymentOption(status, paidAmount, total) === 'dp') {
    return 'Total pesanan berubah, tetapi nominal DP tetap. Pilih ulang persentase DP bila perlu disesuaikan.'
  }
  return null
}
