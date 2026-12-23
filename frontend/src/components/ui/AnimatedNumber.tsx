import { useEffect, useRef, useState } from 'react'

interface AnimatedNumberProps {
  value: number
  duration?: number
  formatter?: (val: number) => string
  className?: string
}

export default function AnimatedNumber({
  value,
  duration = 700,
  formatter = (val) => Math.round(val).toLocaleString('id-ID'),
  className = '',
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(0)
  const prevValueRef = useRef(0)

  useEffect(() => {
    const startValue = prevValueRef.current
    const endValue = Number.isFinite(value) ? value : 0
    if (startValue === endValue) {
      setDisplayValue(endValue)
      return
    }

    let rafId = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / duration)
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = startValue + (endValue - startValue) * eased
      setDisplayValue(current)

      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        prevValueRef.current = endValue
        setDisplayValue(endValue)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [value, duration])

  return <span className={className}>{formatter(displayValue)}</span>
}
