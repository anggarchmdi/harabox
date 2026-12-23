import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AxiosError } from 'axios'
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,
  ChevronLeft,
  Sparkles,
  X,
} from 'lucide-react'

import { authService } from '../../services/auth.service'
import { useAuthStore } from '../../stores/auth.store'
import type { ApiErrorResponse } from '../../types/api'
import BatikParang from '../../assets/batik-parang-gold.webp'
import PawonHaraImg from '../../assets/PawonHara.webp'
import { useSEO } from '../../hooks/useSEO'
import './login.css'

const REMEMBERED_EMAIL_KEY = 'harabox_remember_email'

type SubmitState = 'idle' | 'loading' | 'success' | 'error'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const LOADING_STEPS = [
  'Memverifikasi kredensial…',
  'Mengamankan sesi…',
  'Menyiapkan dapur admin…',
]

export default function LoginPage() {
  useSEO({
    title: 'Login Admin | Pawon Hara',
    noindex: true,
  })

  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)

  const [savedEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [email, setEmail] = useState(savedEmail)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(!!savedEmail)
  const [isSavedEmail, setIsSavedEmail] = useState(!!savedEmail)
  const [state, setState] = useState<SubmitState>('idle')
  const [stepIndex, setStepIndex] = useState(0)
  const [errorText, setErrorText] = useState('')
  const [reveal, setReveal] = useState<{ x: number; y: number } | null>(null)
  const [showForgotModal, setShowForgotModal] = useState(false)

  const buttonRef = useRef<HTMLButtonElement>(null)
  const busy = state !== 'idle'

  // Teks status berganti selama loading
  useEffect(() => {
    if (state !== 'loading') return
    const id = setInterval(
      () => setStepIndex((i) => Math.min(i + 1, LOADING_STEPS.length - 1)),
      900,
    )
    return () => clearInterval(id)
  }, [state])

  const handleClearSavedEmail = () => {
    try {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY)
    } catch {
      // no-op
    }
    setEmail('')
    setRememberMe(false)
    setIsSavedEmail(false)
    toast.info('Email tersimpan telah dibersihkan.')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return

    const cleanEmail = email.trim()
    if (!cleanEmail || !password) {
      toast.error('Email dan password wajib diisi.')
      return
    }

    setErrorText('')
    setStepIndex(0)
    setState('loading')

    // Jeda minimum agar animasi morph terasa utuh
    const minDelay = sleep(1600)

    try {
      const response = await authService.login({ email: cleanEmail, password })
      await minDelay

      try {
        if (rememberMe) localStorage.setItem(REMEMBERED_EMAIL_KEY, cleanEmail)
        else localStorage.removeItem(REMEMBERED_EMAIL_KEY)
      } catch {
        // no-op
      }

      setState('success')
      await sleep(950)

      // Lingkaran hijau mengembang memenuhi layar dari posisi tombol
      const rect = buttonRef.current?.getBoundingClientRect()
      setReveal({
        x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
        y: rect ? rect.top + rect.height / 2 : window.innerHeight / 2,
      })
      await sleep(750)

      login(response.data.user, response.data.token, rememberMe)
      toast.success('Login berhasil. Selamat datang!')
      navigate('/admin', { replace: true })
    } catch (error) {
      await minDelay
      const axiosError = error as AxiosError<ApiErrorResponse>
      const message =
        axiosError.response?.data?.message ??
        'Login gagal. Periksa kembali email dan password Anda.'

      setErrorText(message)
      setState('error')
      toast.error(message)
      await sleep(1500)
      setState('idle')
    }
  }

  const statusText =
    state === 'loading'
      ? LOADING_STEPS[stepIndex]
      : state === 'success'
        ? 'Berhasil! Mengalihkan ke dashboard…'
        : state === 'error'
          ? errorText
          : ''

  const inputClass =
    'peer h-14 w-full rounded-2xl border border-transparent bg-[#FBF3E6] pl-11 pt-4 text-[15px] text-stone-900 outline-none transition-all duration-200 placeholder:text-transparent hover:border-amber-200 focus:border-[#F59E0B] focus:bg-white focus:shadow-[0_0_0_4px_rgba(245,158,11,0.15)] lg:border-stone-200 lg:bg-white disabled:cursor-not-allowed disabled:opacity-60'

  const floatLabelClass =
    'pointer-events-none absolute left-11 top-1/2 -translate-y-1/2 text-sm text-stone-500 transition-all duration-200 peer-focus:top-[15px] peer-focus:text-[11px] peer-focus:font-semibold peer-focus:tracking-wide peer-focus:text-[#D97706] peer-[:not(:placeholder-shown)]:top-[15px] peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-semibold peer-[:not(:placeholder-shown)]:tracking-wide'

  return (
    <div className="relative z-10 grid min-h-[100dvh] w-full bg-white text-stone-900 lg:grid-cols-2">
      {/* Full-screen success reveal */}
      {reveal && (
        <div
          className="login-reveal fixed inset-0 z-[100]"
          style={
            {
              '--rx': `${reveal.x}px`,
              '--ry': `${reveal.y}px`,
              background: `radial-gradient(circle at ${reveal.x}px ${reveal.y}px, #10B981 0%, #065F46 40%, #150705 100%)`,
            } as CSSProperties
          }
        />
      )}

      {/* ===== Desktop brand panel ===== */}
      <aside className="relative hidden overflow-hidden bg-[#FBF5EC] p-12 lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.45] mix-blend-multiply"
          style={{ backgroundImage: `url(${BatikParang})`, backgroundRepeat: 'repeat', backgroundSize: '760px auto', filter: 'sepia(0.6) saturate(1.2) contrast(1.1)' }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_45%,transparent_0%,#FBF5EC_85%)]" />

        <div className="login-rise relative flex items-center justify-between">
          <Link
            to="/"
            title="Kembali ke Beranda Pawon Hara"
            className="group flex items-center gap-3 rounded-full bg-white/80 py-1.5 pl-1.5 pr-5 shadow-[0_8px_24px_-12px_rgba(120,53,15,0.35)] ring-1 ring-amber-900/5 backdrop-blur-md transition hover:bg-white"
          >
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#FBBF24] to-[#E77B49] p-[2px]">
              <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
                <img
                  src={PawonHaraImg}
                  alt="Maskot Pawon Hara"
                  className="h-8 w-8 object-contain transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                />
              </span>
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight text-stone-900">Pawon Hara</span>
              <span className="block text-[11px] font-medium text-stone-500">Admin Console</span>
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-stone-600 ring-1 ring-amber-900/5 backdrop-blur-md">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            Sistem online
          </span>
        </div>

        <div className="login-rise relative flex justify-end pr-8" style={{ animationDelay: '120ms' }}>
          <div className="relative flex h-64 w-64 items-center justify-center xl:h-72 xl:w-72">
            <span className="login-breathe absolute -inset-16 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.25),transparent_65%)]" />
            <span className="login-spin absolute -inset-10 rounded-full border-2 border-dashed border-amber-400/40">
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#E77B49] shadow-[0_0_12px_#E77B49]" />
            </span>
            <span className="login-spin--rev absolute -inset-5 rounded-full border border-amber-300/70">
              <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-amber-500" />
              <span className="absolute left-0 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FBBF24]" />
            </span>
            <span className="absolute inset-0 rounded-full bg-gradient-to-br from-[#FBBF24] via-[#F59E0B] to-[#E77B49] shadow-[0_30px_60px_-20px_rgba(231,123,73,0.7)]" />
            <img src={PawonHaraImg} alt="" aria-hidden="true" className="login-float relative w-[82%] drop-shadow-[0_18px_24px_rgba(60,15,10,0.4)]" />

            {/* floating badges */}
            <span className="login-bob absolute -left-24 top-6 flex items-center gap-2 rounded-2xl bg-white/90 px-3 py-2 text-xs font-semibold text-stone-700 shadow-lg shadow-amber-900/10 backdrop-blur">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">✓</span>
              Pesanan dikonfirmasi
            </span>
            <span className="login-bob absolute -right-6 -bottom-2 flex items-center gap-2 rounded-2xl bg-white/90 px-3 py-2 text-xs font-semibold text-stone-700 shadow-lg shadow-amber-900/10 backdrop-blur" style={{ animationDelay: '1.2s' }}>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-100">🍱</span>
              +24 bento hari ini
            </span>
          </div>
        </div>

        <div className="relative">
          <h2 className="login-rise text-5xl font-bold leading-[1.05] tracking-tight text-stone-900 xl:text-[56px]" style={{ animationDelay: '180ms' }}>
            Dapur rapi,
            <br />
            <span className="login-shimmer-text">pesanan lancar.</span>
          </h2>
          <p className="login-rise mt-3 max-w-sm text-base leading-relaxed text-stone-500" style={{ animationDelay: '220ms' }}>
            Kelola menu, pesanan, dan pelanggan Pawon Hara dari satu tempat.
          </p>
          <div className="login-rise mt-6 flex flex-wrap gap-2" style={{ animationDelay: '260ms' }}>
            {['Pesanan real-time', 'Manajemen menu', 'Laporan harian'].map((t) => (
              <span key={t} className="rounded-full bg-[#F1E6D6] px-3 py-1.5 text-xs font-medium text-stone-700">
                {t}
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* ===== Form side ===== */}
      <section className="relative flex flex-col bg-white">
        {/* Mobile hero with wave */}
        <div className="relative h-[290px] shrink-0 overflow-hidden bg-gradient-to-br from-[#FBBF24] via-[#F59E0B] to-[#E77B49] lg:hidden">
          <div
            className="pointer-events-none absolute inset-0 opacity-45 mix-blend-soft-light"
            style={{ backgroundImage: `url(${BatikParang})`, backgroundRepeat: 'repeat', backgroundSize: '620px auto' }}
          />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-5">
            <Link
              to="/"
              aria-label="Kembali ke beranda"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/30 text-[#1C0B09] backdrop-blur-sm transition hover:bg-white/50"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <span className="rounded-full bg-[#1C0B09]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
              Admin
            </span>
          </div>
          <div className="login-rise absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2">
            <div className="relative flex h-36 w-36 items-center justify-center">
              <span className="login-spin absolute -inset-4 rounded-full border-2 border-dashed border-white/50">
                <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_white]" />
              </span>
              <span className="login-breathe absolute inset-0 rounded-full bg-white/25 backdrop-blur-sm" />
              <img src={PawonHaraImg} alt="Maskot Pawon Hara" className="login-float relative w-[86%] drop-shadow-[0_10px_16px_rgba(60,15,10,0.35)]" />
            </div>
          </div>
          {/* wave */}
          <svg className="absolute -bottom-px left-0 h-20 w-full" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,50 C90,95 170,0 260,28 C320,46 360,70 400,40 L400,80 L0,80 Z" fill="white" />
          </svg>
        </div>

        <div className="relative mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center px-6 pb-8 pt-4 lg:px-0 lg:py-12">
          <div className="text-center">
            <span
              className="login-rise hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-200/60 lg:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Welcome
            </span>
            <h1
              className="login-rise text-[28px] font-bold tracking-tight text-[#B45309] lg:mt-3 lg:text-[32px] lg:text-stone-900"
              style={{ animationDelay: '120ms' }}
            >
              Selamat datang kembali
            </h1>
            <p className="login-rise mt-1.5 text-sm text-stone-500" style={{ animationDelay: '180ms' }}>
              Masuk dengan akun administrator Anda.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="relative mt-7 space-y-4" noValidate>
            {/* Email */}
            <div className="login-rise" style={{ animationDelay: '240ms' }}>
              <div className="group relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-stone-500 transition-colors group-focus-within:text-[#F59E0B]" />
                <input
                  id="email"
                  type="email"
                  placeholder="Alamat Email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (isSavedEmail) setIsSavedEmail(false)
                  }}
                  className={`${inputClass} ${isSavedEmail ? 'pr-24' : 'pr-4'}`}
                  autoComplete="email"
                  disabled={busy}
                  required
                />
                <label htmlFor="email" className={floatLabelClass}>
                  Alamat Email
                </label>

                {isSavedEmail && (
                  <span className="absolute right-3 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-50 py-0.5 pl-2 pr-1 text-[10px] font-medium text-emerald-700">
                    Tersimpan
                    <button
                      type="button"
                      onClick={handleClearSavedEmail}
                      className="rounded-full p-0.5 text-emerald-600/70 transition-colors hover:bg-emerald-100 hover:text-emerald-800"
                      title="Hapus email tersimpan"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                )}
              </div>
            </div>

            {/* Password */}
            <div className="login-rise" style={{ animationDelay: '300ms' }}>
              <div className="group relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-stone-500 transition-colors group-focus-within:text-[#F59E0B]" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Kata Sandi"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={`${inputClass} pr-12`}
                  autoComplete="current-password"
                  disabled={busy}
                  required
                />
                <label htmlFor="password" className={floatLabelClass}>
                  Kata Sandi
                </label>

                <button
                  type="button"
                  onClick={() => setShowPassword((val) => !val)}
                  disabled={busy}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-stone-500 transition-all hover:bg-amber-50 hover:text-amber-600 focus:outline-none"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                >
                  <span key={String(showPassword)} className="login-status">
                    {showPassword ? (
                      <EyeOff className="h-[18px] w-[18px]" />
                    ) : (
                      <Eye className="h-[18px] w-[18px]" />
                    )}
                  </span>
                </button>
              </div>
            </div>

            {/* Options */}
            <div
              className="login-rise flex items-center justify-between pt-1"
              style={{ animationDelay: '360ms' }}
            >
              <label className="group flex cursor-pointer select-none items-center gap-2.5">
                <span className="relative flex">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={busy}
                    className="peer h-[18px] w-[18px] cursor-pointer appearance-none rounded-md border border-stone-300 bg-white transition-all checked:border-[#F59E0B] checked:bg-[#F59E0B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]/40"
                  />
                  <Check
                    strokeWidth={3.5}
                    className="pointer-events-none absolute left-[3px] top-[3px] h-3 w-3 scale-50 text-white opacity-0 transition-all duration-200 peer-checked:scale-100 peer-checked:opacity-100"
                  />
                </span>
                <span className="text-sm text-stone-600 transition-colors group-hover:text-stone-900">
                  Ingat saya
                </span>
              </label>

              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="relative text-sm font-medium text-amber-600 transition-colors after:absolute after:-bottom-0.5 after:left-0 after:h-px after:w-full after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:text-amber-700 hover:after:origin-left hover:after:scale-x-100"
              >
                Lupa kata sandi?
              </button>
            </div>

            {/* Morphing submit button */}
            <div className="login-rise pt-3" style={{ animationDelay: '420ms' }}>
              <div className="relative flex justify-center">
                {state === 'loading' && (
                  <>
                    <span className="morph-ring" />
                    <span className="morph-ring morph-ring--late" />
                  </>
                )}

                <button
                  ref={buttonRef}
                  type="submit"
                  data-state={state}
                  disabled={busy}
                  aria-busy={state === 'loading'}
                  className="morph-btn group cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]/30"
                >
                  <span className="morph-label flex h-full items-center justify-center gap-2 whitespace-nowrap text-[15px] font-bold tracking-wide text-white">
                    Masuk ke Dashboard
                    <ArrowRight className="h-[18px] w-[18px] transition-transform duration-300 group-hover:translate-x-1" />
                  </span>

                  {/* Spinner */}
                  <span className="morph-icon morph-icon--spinner">
                    <svg className="morph-spinner h-8 w-8" viewBox="0 0 50 50" fill="none">
                      <circle cx="25" cy="25" r="20" stroke="rgba(245,158,11,0.15)" strokeWidth="4" />
                      <circle
                        className="arc"
                        cx="25"
                        cy="25"
                        r="20"
                        stroke="url(#morphGrad)"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      <defs>
                        <linearGradient id="morphGrad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FBBF24" />
                          <stop offset="100%" stopColor="#E77B49" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="morph-dot h-2 w-2 rounded-full bg-[#F59E0B] shadow-[0_0_10px_#F59E0B]" />
                    </span>
                  </span>

                  {/* Success */}
                  <span className="morph-icon morph-icon--success">
                    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none">
                      <path
                        className="morph-draw"
                        d="M5 12.5l4.5 4.5L19 7.5"
                        stroke="white"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>

                  {/* Error */}
                  <span className="morph-icon morph-icon--error">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <path
                        className="morph-draw"
                        d="M6 6l12 12M18 6L6 18"
                        stroke="white"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </button>
              </div>

              {/* Status text */}
              <div className="mt-3 h-5 text-center" aria-live="polite">
                {statusText && (
                  <p
                    key={statusText}
                    className={`login-status text-xs font-medium ${
                      state === 'error'
                        ? 'text-rose-600'
                        : state === 'success'
                          ? 'text-emerald-600'
                          : 'text-amber-700/80'
                    }`}
                  >
                    {statusText}
                  </p>
                )}
              </div>
            </div>
          </form>

          <p className="login-rise mt-2 text-center text-xs text-stone-400" style={{ animationDelay: '480ms' }}>
            Butuh bantuan?{' '}
            <button type="button" onClick={() => setShowForgotModal(true)} className="font-semibold text-amber-700 hover:underline">
              Hubungi Tim IT Pawon Hara
            </button>
          </p>
        </div>

        <footer className="flex items-center justify-center gap-1.5 pb-6 text-[11px] text-stone-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          © {new Date().getFullYear()} Pawon Hara · Koneksi terenkripsi
        </footer>
      </section>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-sm"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            className="login-rise w-full max-w-sm rounded-3xl border border-stone-100 bg-white p-6 text-stone-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600">
                <HelpCircle className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="rounded-xl p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-900"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3 className="mt-4 text-lg font-bold text-stone-900">Pemulihan Kata Sandi</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-stone-500">
              Demi keamanan, reset kata sandi dikonfirmasi langsung oleh Super Administrator
              Pawon Hara. Kirim nama lengkap & email admin Anda melalui WhatsApp resmi.
            </p>

            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="flex-1 rounded-2xl border border-stone-200 bg-white py-3 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
              >
                Tutup
              </button>
              <a
                href="https://wa.me/6285181758271?text=Halo%20Admin%20Pawon%20Hara,%20saya%20membutuhkan%20bantuan%20reset%20kata%20sandi%20portal%20admin."
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#F59E0B] to-[#E77B49] py-3 text-sm font-bold text-white shadow-lg shadow-[#F59E0B]/20 transition-all hover:brightness-110"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp IT
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
