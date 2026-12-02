import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import MascotPawonImg from '../../assets/mascot-pawon.png'
import { useThemeStore } from '../../stores/theme.store'

const GREETINGS = [
  'Halo Kak! Lagi cari nasi box enak untuk acara?',
  'Ada acara kantor atau keluarga? Yuk intip menunya!',
  'Dimasak fresh tiap hari, hangat & dijamin bikin nagih!',
  'Pesan praktis mulai 10 box, siap antar tepat waktu!',
  'Bisa pilih lauk & sambal favoritmu sendiri, Kak!',
  'Acara lancar tanpa ribet? Pawon Hara siap bantu!',
]

const DISMISS_KEY = 'pawon_mascot_dismissed'

function getRandomGreetingIndex(exclude?: number): number {
  if (GREETINGS.length <= 1) return 0
  let next = Math.floor(Math.random() * GREETINGS.length)
  while (next === exclude) {
    next = Math.floor(Math.random() * GREETINGS.length)
  }
  return next
}

export default function MascotGreeting() {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return sessionStorage.getItem(DISMISS_KEY) === '1'
  })
  const [isVisible, setIsVisible] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [greetingIndex, setGreetingIndex] = useState(() => getRandomGreetingIndex())
  const [smokeKey, setSmokeKey] = useState(0)
  const [smokeMode, setSmokeMode] = useState<'in' | 'out'>('in')
  const [displayedText, setDisplayedText] = useState('')
  const [isTyping, setIsTyping] = useState(true)

  // Peek-in on initial load (after 2s) and every 30s thereafter
  useEffect(() => {
    if (isDismissed) return

    let inEffectTimer: ReturnType<typeof setTimeout> | null = null

    const triggerAppear = () => {
      setSmokeMode('in')
      setSmokeKey((k) => k + 1)
      inEffectTimer = setTimeout(() => {
        setIsVisible(true)
      }, 180)
    }

    const initialTimer = setTimeout(triggerAppear, 2000)

    const cycleInterval = setInterval(() => {
      setGreetingIndex((prev) => getRandomGreetingIndex(prev))
      triggerAppear()
    }, 30000)

    return () => {
      clearTimeout(initialTimer)
      clearInterval(cycleInterval)
      if (inEffectTimer) clearTimeout(inEffectTimer)
    }
  }, [isDismissed])

  // Auto-hide after ~5 seconds (paused while hovered)
  useEffect(() => {
    if (!isVisible || isDismissed || isHovered) return

    const hideTimer = setTimeout(() => {
      setSmokeMode('out')
      setSmokeKey((k) => k + 1)
      setIsVisible(false)
    }, 5000)

    return () => clearTimeout(hideTimer)
  }, [isVisible, isDismissed, isHovered, greetingIndex])

  // Typewriter effect whenever the mascot peeks in
  useEffect(() => {
    if (!isVisible || isDismissed) return

    const fullText = GREETINGS[greetingIndex]
    let charIndex = 0
    setDisplayedText('')
    setIsTyping(true)

    const typeInterval = setInterval(() => {
      charIndex += 1
      setDisplayedText(fullText.slice(0, charIndex))
      if (charIndex >= fullText.length) {
        clearInterval(typeInterval)
        setIsTyping(false)
      }
    }, 32)

    return () => {
      clearInterval(typeInterval)
    }
  }, [isVisible, isDismissed, greetingIndex])

  const handleDismiss = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsVisible(false)
    setTimeout(() => {
      setIsDismissed(true)
      sessionStorage.setItem(DISMISS_KEY, '1')
    }, 350)
  }

  if (isDismissed) return null

  return (
    <>
      <style>{`
        @keyframes pawon-mascot-wave {
          0%, 100% {
            transform: translateY(0px) rotate(-1.5deg);
          }
          50% {
            transform: translateY(-3px) rotate(1.5deg);
          }
        }
        .animate-pawon-wave {
          animation: pawon-mascot-wave 5.5s ease-in-out infinite;
          transform-origin: bottom center;
        }
        @keyframes pawon-bubble-timer {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
        .animate-pawon-timer {
          animation: pawon-bubble-timer 5s linear forwards;
        }
        @keyframes pawon-whoosh-in {
          0% {
            transform: scale(0.35);
            opacity: 0.98;
          }
          100% {
            transform: scale(1.45) translateY(-10px);
            opacity: 0;
          }
        }
        @keyframes pawon-smoke-out {
          0% {
            transform: scale(0.6) translate(0, 0);
            opacity: 0.9;
          }
          100% {
            transform: scale(1.55) translate(16px, -12px);
            opacity: 0;
          }
        }
        .animate-pawon-whoosh-in {
          animation: pawon-whoosh-in 0.65s ease-out forwards;
          transform-origin: center center;
          will-change: transform, opacity;
        }
        .animate-pawon-smoke-out {
          animation: pawon-smoke-out 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* Entrance Naruto-style Smoke Cloud Puff (POOF on arrival) */}
      {smokeKey > 0 && smokeMode === 'in' && (
        <div
          key={`in-${smokeKey}`}
          className="fixed bottom-3 left-2 sm:bottom-5 sm:left-4 z-30 pointer-events-none"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 220 200"
            className="w-28 h-24 sm:w-32 sm:h-28 lg:w-40 lg:h-36 2xl:w-56 2xl:h-52 animate-pawon-whoosh-in"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Outer warm-shaded cloud shadow base */}
            <g fill={isDark ? '#D6D3D1' : '#E7E5E4'} fillOpacity="0.88">
              <circle cx="72" cy="118" r="34" />
              <circle cx="144" cy="120" r="32" />
              <circle cx="108" cy="134" r="36" />
              <circle cx="54" cy="88" r="28" />
              <circle cx="158" cy="86" r="28" />
              <circle cx="108" cy="64" r="34" />
            </g>

            {/* Main fluffy anime smoke cloud lobes */}
            <g fill="#FAF7F2" fillOpacity="0.96">
              <circle cx="74" cy="108" r="32" />
              <circle cx="142" cy="108" r="30" />
              <circle cx="108" cy="120" r="34" />
              <circle cx="62" cy="80" r="26" />
              <circle cx="152" cy="80" r="26" />
              <circle cx="108" cy="58" r="32" />
              <circle cx="108" cy="94" r="38" />
            </g>

            {/* Inner crisp white highlight & subtle wind swirls */}
            <g fill="#FFFFFF" fillOpacity="0.85">
              <circle cx="94" cy="76" r="20" />
              <circle cx="126" cy="82" r="18" />
              <circle cx="106" cy="104" r="22" />
            </g>

            {/* Outer dispersing small smoke wisps */}
            <circle cx="26" cy="106" r="10" fill="#F5F5F4" fillOpacity="0.85" />
            <circle cx="192" cy="104" r="11" fill="#F5F5F4" fillOpacity="0.85" />
            <circle cx="48" cy="40" r="9" fill="#FAF7F2" fillOpacity="0.8" />
            <circle cx="174" cy="44" r="8" fill="#FAF7F2" fillOpacity="0.8" />
            <circle cx="110" cy="16" r="7" fill="#FFFFFF" fillOpacity="0.8" />

            {/* Anime puff swirl accents */}
            <path
              d="M52 108 C42 96, 48 80, 62 78"
              stroke={isDark ? '#A8A29E' : '#D6D3D1'}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M164 110 C174 98, 168 82, 154 80"
              stroke={isDark ? '#A8A29E' : '#D6D3D1'}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}

      {/* Exit Whoosh Effect */}
      {smokeKey > 0 && smokeMode === 'out' && (
        <div
          key={`out-${smokeKey}`}
          className="fixed bottom-4 left-2 sm:left-4 z-40 pointer-events-none"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 180 140"
            className="w-28 h-24 sm:w-36 sm:h-28 lg:w-44 lg:h-36 drop-shadow-md animate-pawon-smoke-out"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Soft cartoon cloud puffs */}
            <g opacity="0.9">
              <circle cx="54" cy="92" r="22" fill={isDark ? '#FDE68A' : '#FEF3C7'} fillOpacity="0.65" />
              <circle cx="80" cy="86" r="26" fill={isDark ? '#F59E0B' : '#FDE68A'} fillOpacity="0.45" />
              <circle cx="38" cy="72" r="16" fill="#FFFFFF" fillOpacity="0.55" />
              <circle cx="96" cy="102" r="15" fill="#FFFFFF" fillOpacity="0.5" />
            </g>

            {/* Stylized wind swirl lines */}
            <path
              d="M16 64 C42 46, 86 44, 118 58 C134 65, 132 82, 116 82 C104 82, 102 70, 112 67"
              stroke={isDark ? '#FBBF24' : '#D97706'}
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M24 98 C56 96, 98 98, 134 86 C150 80, 154 64, 140 60"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.8"
            />
            <path
              d="M12 80 C38 74, 70 76, 96 72"
              stroke={isDark ? '#FDE68A' : '#F59E0B'}
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.7"
            />

            {/* Drifting leaves */}
            <path
              d="M132 36 C142 30, 152 34, 148 44 C142 46, 134 42, 132 36 Z"
              fill="#22C55E"
              opacity="0.9"
            />
            <path
              d="M150 96 C158 90, 168 94, 164 103 C158 105, 151 101, 150 96 Z"
              fill="#4ADE80"
              opacity="0.85"
            />
            <path
              d="M72 34 C79 26, 89 28, 86 38 C80 40, 74 38, 72 34 Z"
              fill="#F59E0B"
              opacity="0.85"
            />
          </svg>
        </div>
      )}

      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-40 flex flex-col items-start gap-2 pointer-events-none transition-all duration-500 ease-out ${isVisible
          ? 'translate-x-0 opacity-100 blur-none'
          : smokeMode === 'out'
            ? '-translate-x-16 opacity-0 blur-md'
            : 'translate-x-0 opacity-0'
          }`}
      >
        {/* Speech Bubble (staggered smooth blur-to-clear pop-in after mascot slides in) */}
        <div
          className={`pointer-events-auto relative max-w-[185px] sm:max-w-[210px] rounded-2xl border px-3 py-2.5 shadow-xl backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isVisible ? 'delay-150 translate-y-0 opacity-100 blur-none' : 'translate-y-2 opacity-0 blur-sm'} ${isDark
            ? 'bg-[#240E0C]/95 border-[#60241E] text-stone-100 shadow-black/50'
            : 'bg-white/95 border-amber-200 text-stone-800 shadow-stone-900/10'
            }`}
        >
          {/* Top Countdown Bar (Gold -> Red gradient) */}
          <div className="absolute top-0 left-3 right-3 h-[2.5px] overflow-hidden rounded-full">
            {isVisible && (
              <div
                key={greetingIndex}
                className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#D93832] animate-pawon-timer"
              />
            )}
          </div>
          {/* Close button */}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup sapaan maskot"
            className={`absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border shadow-xs transition cursor-pointer ${isDark
              ? 'bg-[#2D120F] border-[#60241E] text-stone-300 hover:text-white hover:bg-[#3B1814]'
              : 'bg-white border-stone-200 text-stone-500 hover:text-stone-900 hover:bg-stone-100'
              }`}
          >
            <X size={11} />
          </button>

          {/* Bubble Tail pointing down toward mascot */}
          <span
            className={`absolute left-7 -bottom-1.5 h-3 w-3 rotate-45 border-r border-b ${isDark
              ? 'bg-[#240E0C] border-[#60241E]'
              : 'bg-white border-amber-200'
              }`}
            aria-hidden="true"
          />

          <Link to="/menu" className="block group">
            <p className="text-xs font-semibold leading-snug min-h-[2rem]">
              {displayedText}
              <span
                className={`inline-block w-[2px] h-3 ml-0.5 align-middle ${isDark ? 'bg-amber-400' : 'bg-[#9E1B16]'
                  } ${isTyping ? 'animate-pulse' : 'opacity-0'}`}
                aria-hidden="true"
              />
            </p>
            <span
              className={`mt-1 inline-block text-[10px] font-bold uppercase tracking-wider group-hover:underline ${isDark ? 'text-amber-400' : 'text-[#9E1B16]'
                }`}
            >
              Lihat Menu &rarr;
            </span>
          </Link>
        </div>

        {/* Mascot Image */}
        <Link
          to="/menu"
          aria-label="Lihat Menu Pawon Hara"
          className="pointer-events-auto shrink-0 block group focus:outline-none"
        >
          <img
            src={MascotPawonImg}
            alt="Maskot Pawon Hara"
            className="w-32 h-32 sm:w-36 sm:h-36 lg:w-44 lg:h-44 2xl:w-56 2xl:h-56 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.28)] animate-pawon-wave transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
      </div>
    </>
  )
}

