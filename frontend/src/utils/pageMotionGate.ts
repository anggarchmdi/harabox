import { useState, useSyncExternalStore } from 'react'

/**
 * Gerbang animasi masuk halaman.
 * Selama PageLoader tampil, <html> diberi class `page-loading` sehingga animasi CSS
 * masuk dijeda (lihat index.css), dan animasi JS (angka, teks mengetik) menunggu.
 * Begitu loader mulai memudar, semua animasi berjalan bersamaan, jadi tidak ada
 * animasi yang "habis" di balik loader.
 */
let holders = 0
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((l) => l())

export function holdPageMotion(): () => void {
  holders += 1
  if (holders === 1) {
    document.documentElement.classList.add('page-loading')
    emit()
  }
  let released = false
  return () => {
    if (released) return
    released = true
    holders = Math.max(0, holders - 1)
    if (holders === 0) {
      document.documentElement.classList.remove('page-loading')
      emit()
    }
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const getSnapshot = () => holders === 0

/** true bila tidak ada loader yang menutupi halaman */
export function usePageMotionReady(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => true)
}

/** Seperti usePageMotionReady, tetapi terkunci true setelah pertama kali siap */
export function usePageMotionStarted(): boolean {
  const ready = usePageMotionReady()
  const [started, setStarted] = useState(ready)
  // Penyesuaian state saat render (pola resmi React), tanpa efek tambahan
  if (ready && !started) setStarted(true)
  return started || ready
}
