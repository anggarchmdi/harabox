import { NavLink, useLocation } from 'react-router-dom'
import {
  ClipboardList,
  House,
  PackageSearch,
  Store,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'

import { useThemeStore } from '../../stores/theme.store'

interface BottomNavItem {
  label: string
  to: string
  icon: LucideIcon
}

const bottomNavItems: BottomNavItem[] = [
  { label: 'Home', to: '/', icon: House },
  { label: 'Menu', to: '/menu', icon: UtensilsCrossed },
  { label: 'Cara Pesan', to: '/cara-pesan', icon: ClipboardList },
  { label: 'Lacak', to: '/cek-pesanan', icon: PackageSearch },
  { label: 'Tentang', to: '/tentang-kami', icon: Store },
]

// Halaman publik yang menampilkan navigasi bawah (keranjang punya bar checkout sendiri)
const VISIBLE_PATHS = ['/', '/menu', '/cara-pesan', '/cek-pesanan', '/tentang-kami', '/testimoni']

const matchesPath = (pathname: string, to: string) =>
  to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)

const shouldShowBottomNav = (pathname: string) =>
  VISIBLE_PATHS.some((path) => matchesPath(pathname, path))

// Ukuran tonjolan bar (px)
// Tonjolan: lebar mengikuti kolom menu (proporsional), tinggi tetap kecil
const BUMP_WIDTH_RATIO = '86%'
const BUMP_HEIGHT = 8

const SLIDE_TRANSITION =
  'transition-[transform,opacity] duration-[600ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none'

/** Ruang kosong di akhir halaman agar konten & footer tidak tertutup navigasi bawah. */
export function BottomNavSpacer() {
  const { pathname } = useLocation()
  if (!shouldShowBottomNav(pathname)) return null
  return <div aria-hidden="true" className="h-[var(--bottom-nav-h)] lg:hidden" />
}

/**
 * Navigasi bawah khusus mobile (< lg), dipasang sekali di App agar tidak di-mount ulang
 * saat berpindah layout, sehingga tonjolan aktif selalu bergeser mulus ke menu mana pun.
 * Tinggi bar tersedia sebagai CSS variable --bottom-nav-h untuk elemen melayang.
 */
export default function BottomNav() {
  const { pathname } = useLocation()
  const isDark = useThemeStore((state) => state.theme) === 'dark'

  if (!shouldShowBottomNav(pathname)) return null

  const activeIndex = bottomNavItems.findIndex((item) => matchesPath(pathname, item.to))
  const hasActive = activeIndex >= 0
  const slideStyle = { transform: `translateX(${Math.max(activeIndex, 0) * 100}%)` }
  const barColor = isDark ? '#2A1512' : '#FFFFFF'

  return (
    <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-[100000] lg:hidden">
      {/* Latar bar + tonjolan sebagai satu bentuk, bayangannya mengikuti lekukan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          filter: isDark
            ? 'drop-shadow(0 -4px 14px rgba(0,0,0,0.45))'
            : 'drop-shadow(0 -3px 12px rgba(43,18,14,0.12))',
        }}
      >
        <div className="absolute inset-0 transition-colors duration-300" style={{ backgroundColor: barColor }} />

        <div className="absolute inset-x-0 top-0 mx-auto max-w-xl">
          <div
            className={`absolute left-0 top-0 w-1/5 ${SLIDE_TRANSITION} ${hasActive ? 'opacity-100' : 'opacity-0'}`}
            style={slideStyle}
          >
            {/* Tonjolan kecil melengkung, satu bentuk SVG */}
            <svg
              viewBox="0 0 100 10"
              preserveAspectRatio="none"
              className="absolute left-1/2 -translate-x-1/2"
              style={{ width: BUMP_WIDTH_RATIO, height: BUMP_HEIGHT, top: -BUMP_HEIGHT + 1 }}
            >
              {/* Kurva lonceng: naik landai dari bar, puncak melengkung tanpa bagian datar */}
              <path
                d="M0 10 C 18 10, 28 0, 50 0 C 72 0, 82 10, 100 10 Z"
                fill={barColor}
                className="transition-[fill] duration-300"
              />
            </svg>
          </div>
        </div>
      </div>

      <div className="relative mx-auto grid h-16 max-w-xl grid-cols-5">
        {bottomNavItems.map((item, index) => {
          const isActive = index === activeIndex
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              aria-current={isActive ? 'page' : undefined}
              className="group relative z-10 flex flex-col items-center justify-center rounded-xl outline-none [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-[#F59E0B]/60"
            >
              {/* Ikon & label ikut naik ke dalam tonjolan saat aktif */}
              <span
                className={`flex flex-col items-center gap-1 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
                  isActive ? '-translate-y-[4px]' : 'translate-y-0 group-active:scale-90'
                }`}
              >
                <span className="flex h-6 w-6 items-center justify-center" style={{ perspective: '400px' }}>
                  {/* key berubah saat aktif agar animasi flip diputar ulang */}
                  <span
                    key={isActive ? 'active' : 'idle'}
                    className={`flex [transform-style:preserve-3d] ${isActive ? 'animate-nav-icon-flip' : ''}`}
                  >
                    <Icon
                      size={22}
                      strokeWidth={isActive ? 2.4 : 1.9}
                      className={`transition-colors duration-300 ${
                        isActive
                          ? 'text-[#F59E0B] drop-shadow-[0_2px_6px_rgba(245,158,11,0.45)]'
                          : isDark
                            ? 'text-stone-400'
                            : 'text-[#8C6B62]'
                      }`}
                    />
                  </span>
                </span>

                <span
                  className={`text-[10.5px] leading-none tracking-wide transition-colors duration-300 ${
                    isActive
                      ? 'font-bold text-[#F59E0B]'
                      : isDark
                        ? 'font-medium text-stone-400'
                        : 'font-medium text-[#8C6B62]'
                  }`}
                >
                  {item.label}
                </span>
              </span>

              {/* Garis penanda aktif */}
              <span
                className={`absolute bottom-1.5 h-1 rounded-full bg-[#F59E0B] transition-all duration-300 ${
                  isActive ? 'w-4 opacity-100' : 'w-1 opacity-0'
                }`}
              />
            </NavLink>
          )
        })}
      </div>

      {/* Area aman iPhone (home indicator), minimal 6px agar label tidak mepet tepi layar */}
      <div aria-hidden="true" className="relative h-[max(env(safe-area-inset-bottom),6px)]" />
    </nav>
  )
}
