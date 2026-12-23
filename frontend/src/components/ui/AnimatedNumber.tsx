import { useEffect, useRef, useState } from 'react'
import { usePageMotionReady } from '../../utils/pageMotionGate'

interface AnimatedNumberProps {
  value: number
  duration?: number
  formatter?: (val: number) => string
  className?: string
  /** Kilatan hijau/merah saat nilai berubah setelah render pertama */
  flashOnChange?: boolean
  /** Jeda (ms) sebelum hitungan pertama, disinkronkan dengan animasi masuk kartu */
  delay?: number
}

const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

export default function AnimatedNumber({
  value,
  duration = 1400,
  formatter = (val) => Math.round(val).toLocaleString('id-ID'),
  className = '',
  flashOnChange = true,
  delay = 0,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(0)
  const [flash, setFlash] = useState<{ dir: 'up' | 'down'; key: number } | null>(null)
  // Nilai yang sedang tampil, agar animasi lanjut mulus walau terinterupsi
  const currentRef = useRef(0)
  const hasAnimatedRef = useRef(false)
  const ready = usePageMotionReady()

  useEffect(() => {
    const startValue = currentRef.current
    const endValue = Number.isFinite(value) ? value : 0
    if (startValue === endValue) return
    // Hitungan pertama menunggu loader halaman selesai
    if (!hasAnimatedRef.current && !ready) return

    const isFirstRun = !hasAnimatedRef.current
    if (!isFirstRun && flashOnChange) {
      setFlash({ dir: endValue > startValue ? 'up' : 'down', key: performance.now() })
    }
    hasAnimatedRef.current = true

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      currentRef.current = endValue
      setDisplayValue(endValue)
      return
    }

    let rafId = 0
    const startTime = performance.now() + (isFirstRun ? delay : 0)
    const tick = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - startTime) / duration))
      const current = startValue + (endValue - startValue) * easeOutExpo(progress)
      currentRef.current = current
      setDisplayValue(current)
      if (progress < 1) rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- delay hanya berlaku untuk hitungan pertama
  }, [value, duration, flashOnChange, ready])

  return (
    <span
      key={flash?.key}
      className={`tabular-nums ${flash ? (flash.dir === 'up' ? 'arbora-num-up' : 'arbora-num-down') : ''} ${className}`}
    >
      {formatter(displayValue)}
    </span>
  )
}
