import { useEffect } from 'react'

/**
 * Pass elemen container (pakai callback ref + useState agar efek terpasang
 * saat konten asli mount, misalnya setelah skeleton loading).
 *
 * Tilt 3D untuk semua `.arbora-card-hover` di dalam container.
 * - Satu listener terdelegasi (bukan per kartu)
 * - Update dibatch via requestAnimationFrame, tanpa re-render React
 * - Nonaktif di perangkat sentuh & saat prefers-reduced-motion
 */
export default function useCardPointerFx(root: HTMLElement | null, maxTilt = 5) {
  useEffect(() => {
    if (!root) return
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!finePointer.matches || reduced.matches) return

    let frame = 0
    let active: HTMLElement | null = null
    let lastEvent: PointerEvent | null = null

    const reset = (card: HTMLElement) => {
      card.classList.remove('is-tracking')
      card.style.setProperty('--rx', '0deg')
      card.style.setProperty('--ry', '0deg')
    }

    const apply = () => {
      frame = 0
      if (!active || !lastEvent) return
      const rect = active.getBoundingClientRect()
      const x = lastEvent.clientX - rect.left
      const y = lastEvent.clientY - rect.top
      const px = x / rect.width - 0.5
      const py = y / rect.height - 0.5
      // Kartu lebar dimiringkan lebih sedikit agar tidak terasa berlebihan
      const tilt = maxTilt * Math.min(1, 360 / rect.width)
      active.style.setProperty('--rx', `${(-py * tilt).toFixed(2)}deg`)
      active.style.setProperty('--ry', `${(px * tilt).toFixed(2)}deg`)
    }

    const onMove = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>('.arbora-card-hover')
      if (card !== active) {
        if (active) reset(active)
        active = card
        active?.classList.add('is-tracking')
      }
      if (!active) return
      lastEvent = e
      if (!frame) frame = requestAnimationFrame(apply)
    }

    const onLeave = () => {
      if (active) reset(active)
      active = null
    }

    root.addEventListener('pointermove', onMove, { passive: true })
    root.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      if (active) reset(active)
    }
  }, [root, maxTilt])
}
