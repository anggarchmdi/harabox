import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Save,
  UploadCloud,
  X,
  ImageIcon,
  Sparkles,
  Package,
  Check,
  Plus,
  Trash2,
  Truck,
  Info,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { productService } from '../../../services/products.service'
import { categoryService } from '../../../services/category.services'
import { PageLoader } from '../../../components/ui/PageLoader'
import { useThemeStore } from '../../../stores/theme.store'
import TypingText from '../../../components/ui/TypingText'

interface PackageAddonItem {
  id?: number
  name: string
  price: string
}


const NASI_PRESETS = [
  { label: '+ Nasi Putih (+Rp 0)', name: 'Nasi Putih', price: '0' },
  { label: '+ Nasi Kuning (+Rp 0)', name: 'Nasi Kuning', price: '0' },
  { label: '+ Nasi Daun Jeruk (+Rp 0)', name: 'Nasi Daun Jeruk', price: '0' },]

const SAYUR_PRESETS = [
  { label: '+ Sayur Capcay (+Rp 0)', name: 'Sayur Capcay', price: '0' },
  { label: '+ Sayur Janggel (+Rp 0)', name: 'Sayur Janggel', price: '0' },
  { label: '+ Buncis Telur (+Rp 0)', name: 'Buncis Telur', price: '0' },
  { label: '+ Kacang Panjang + Tempe (+Rp 0)', name: 'Kacang Panjang + Tempe', price: '0' },
]

const ADDON_PRESETS = [
  { label: '+ Telur Balado (+Rp 4.000)', name: 'Telur Balado', price: '4000' },
  { label: '+ Tahu Tempe Bacem (+Rp 2.500)', name: 'Tahu & Tempe Bacem', price: '2500' },
  { label: '+ Sambal Bawang Extra (+Rp 1.500)', name: 'Sambal Bawang Extra', price: '1500' },
  { label: '+ Sambal Matah (+Rp 2.000)', name: 'Sambal Matah', price: '2000' },
  { label: '+ Kerupuk Udang (+Rp 1.000)', name: 'Kerupuk Udang', price: '1000' },
  { label: '+ Es Teh Manis (+Rp 3.000)', name: 'Es Teh Manis', price: '3000' },
  { label: '+ Air Mineral (+Rp 3.000)', name: 'Air Mineral Kemasan', price: '3000' },
]

const PACKAGE_ITEM_PRESETS = [
  'Nasi',
  'Buah',
  'Air Minum',
  'Sambal Bawang Khas Pawon Hara',
  'Sambal Terasi Segar',
  'Lalapan Segar (Timun & Kemangi)',
  'Tahu & Tempe Bacem',
  'Kerupuk Udang Renyah',
  'Sendok, Garpu & Tisu Steril',
]

export default function CreateProduct() {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [loading, setLoading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const { data: categoryResponse, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryService.getAdminAll(1),
  })

  const categories = categoryResponse?.data ?? []

  const [form, setForm] = useState({
    category_id: '',
    name: '',
    description: '',
    price: '',
    minimum_order: '10',
    lead_time_days: '3',
    has_delivery_fee: false,
    delivery_fee: '0',
    addons_enabled: false,
    image: null as File | null,
    is_active: true,
  })

  // 1. Custom Nasi
  const [customNasi, setCustomNasi] = useState<PackageAddonItem[]>([
    { name: 'Nasi Putih', price: '0' },
    { name: 'Nasi Kuning', price: '0' },
  ])

  // 2. Custom Sayur
  const [customSayur, setCustomSayur] = useState<PackageAddonItem[]>([
    { name: 'Sayur Capcay', price: '0' },
    { name: 'Sayur Janggel', price: '0' },
  ])

  // 3. Add-on Tambahan Lainnya
  const [addonExtraEnabled, setAddonExtraEnabled] = useState(false)
  const [packageAddons, setPackageAddons] = useState<PackageAddonItem[]>([])

  // 4. Daftar Isi Paket Bawaan (Termasuk dalam Paket)
  const [packageItems, setPackageItems] = useState<string[]>([
    'Nasi',
    'Sambal Khas Pawon Hara',
    'Lalapan Segar',
    'Kerupuk Udang',
    'Sendok, Garpu & Tisu',
  ])

  const handleAddPackageItem = (itemText = '') => {
    setPackageItems((prev) => [...prev, itemText])
  }

  const handleUpdatePackageItem = (index: number, val: string) => {
    setPackageItems((prev) => {
      const copy = [...prev]
      copy[index] = val
      return copy
    })
  }

  const handleRemovePackageItem = (index: number) => {
    setPackageItems((prev) => prev.filter((_, i) => i !== index))
  }

  // Handlers Nasi
  const handleAddNasiRow = (presetName = '', presetPrice = '0') => {
    setCustomNasi((prev) => [...prev, { name: presetName, price: presetPrice }])
  }
  const handleRemoveNasiRow = (index: number) => {
    setCustomNasi((prev) => prev.filter((_, i) => i !== index))
  }
  const handleNasiFieldChange = (index: number, field: 'name' | 'price', value: string) => {
    setCustomNasi((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  // Handlers Sayur
  const handleAddSayurRow = (presetName = '', presetPrice = '0') => {
    setCustomSayur((prev) => [...prev, { name: presetName, price: presetPrice }])
  }
  const handleRemoveSayurRow = (index: number) => {
    setCustomSayur((prev) => prev.filter((_, i) => i !== index))
  }
  const handleSayurFieldChange = (index: number, field: 'name' | 'price', value: string) => {
    setCustomSayur((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  // Handlers Addon
  const handleAddAddonRow = (presetName = '', presetPrice = '0') => {
    setAddonExtraEnabled(true)
    setPackageAddons((prev) => [...prev, { name: presetName, price: presetPrice }])
  }
  const handleRemoveAddonRow = (index: number) => {
    setPackageAddons((prev) => prev.filter((_, i) => i !== index))
  }
  const handleAddonFieldChange = (index: number, field: 'name' | 'price', value: string) => {
    setPackageAddons((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Format gambar harus JPG, PNG, atau WEBP')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran gambar maksimal 2 MB')
      return
    }

    setForm((prev) => ({ ...prev, image: file }))
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleRemoveImage = () => {
    setForm((prev) => ({ ...prev, image: null }))
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!form.name.trim()) {
      toast.error('Nama produk wajib diisi')
      return
    }

    if (!form.category_id) {
      toast.error('Kategori produk wajib dipilih')
      return
    }

    if (!form.price || Number(form.price) <= 0) {
      toast.error('Harga produk harus lebih dari 0')
      return
    }

    if (form.image) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
      if (!allowedTypes.includes(form.image.type)) {
        toast.error('Format gambar harus JPG, PNG, atau WEBP')
        return
      }

      if (form.image.size > 2 * 1024 * 1024) {
        toast.error('Ukuran gambar maksimal 2 MB')
        return
      }
    }

    try {
      setLoading(true)

      const validNasi = form.addons_enabled
        ? customNasi
          .filter((a) => a.name.trim().length > 0)
          .map((a) => ({
            id: a.id,
            name: a.name.trim(),
            price: Math.max(0, Number(a.price) || 0),
            is_active: true,
          }))
        : []

      const validSayur = form.addons_enabled
        ? customSayur
          .filter((a) => a.name.trim().length > 0)
          .map((a) => ({
            id: a.id,
            name: a.name.trim(),
            price: Math.max(0, Number(a.price) || 0),
            is_active: true,
          }))
        : []

      const validAddons = (form.addons_enabled && addonExtraEnabled)
        ? packageAddons
          .filter((a) => a.name.trim().length > 0)
          .map((a) => ({
            id: a.id,
            name: a.name.trim(),
            price: Math.max(0, Number(a.price) || 0),
            is_active: true,
          }))
        : []

      const validPackageItems = packageItems
        .map((item) => item.trim())
        .filter((item) => item.length > 0)

      await productService.create({
        category_id: Number(form.category_id),
        name: form.name.trim(),
        description: form.description.trim(),
        package_items: validPackageItems,
        price: Number(form.price),
        minimum_order: Math.max(1, Number(form.minimum_order) || 1),
        lead_time_days: Math.max(0, Number(form.lead_time_days) || 0),
        has_delivery_fee: form.has_delivery_fee,
        delivery_fee: form.has_delivery_fee ? Math.max(0, Number(form.delivery_fee) || 0) : 0,
        addons_enabled: form.addons_enabled,
        custom_nasi: validNasi,
        custom_sayur: validSayur,
        addons: validAddons,
        image: form.image,
        is_active: form.is_active,
      })

      toast.success('Produk berhasil ditambahkan')

      await queryClient.invalidateQueries({
        queryKey: ['products'],
      })
      await queryClient.invalidateQueries({
        queryKey: ['product'],
      })

      await queryClient.refetchQueries({
        queryKey: ['products'],
      })

      navigate('/admin/products')
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Gagal menambahkan produk',
      )
    } finally {
      setLoading(false)
    }
  }

  const formattedPrice = form.price && !isNaN(Number(form.price))
    ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(form.price))
    : null

  return (
    <div className={`mx-auto max-w-5xl space-y-6 py-8 ${isDark ? 'text-stone-100' : 'text-stone-900'}`}>
      <PageLoader
        isLoading={categoriesLoading}
        text="Menyiapkan Formulir Menu..."
        subtext="Memuat opsi kategori paket katering"
        minDuration={400}
      />
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="arbora-reveal flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs transition active:scale-95 ${
              isDark
                ? 'border-[#60241E] bg-[#240E0C] text-stone-300 hover:bg-[#2D120F] hover:text-white'
                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 hover:text-stone-900'
            }`}
            title="Kembali ke Katalog Produk"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className={`flex items-center gap-2 text-xs font-semibold ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
              <span className={`cursor-pointer ${isDark ? 'hover:text-amber-100' : 'hover:text-stone-600'}`} onClick={() => navigate('/admin/products')}>Katalog Produk</span>
              <span>/</span>
              <span className={isDark ? 'text-red-400' : 'text-red-700'}>Tambah Produk</span>
            </div>
            <h1 className={`text-xl sm:text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
              <TypingText text="Tambah Produk Baru" speedMs={24} />
            </h1>
          </div>
        </div>

        <div className="arbora-reveal [--r:200ms] flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            disabled={loading}
            className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-2xs transition disabled:opacity-50 ${
              isDark
                ? 'border-[#60241E] bg-[#240E0C] text-stone-300 hover:bg-[#2D120F] hover:text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 hover:text-stone-900'
            }`}
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading || categoriesLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-red-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <Save size={16} />
            )}
            <span>{loading ? 'Menyimpan...' : 'Simpan Produk'}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Product Info & Details (2 Cols) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Main Info Card */}
          <div className={`animate-arbora-card stagger-2 rounded-2xl border p-5 sm:p-7 shadow-2xs ${
            isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'
          }`}>
            <div className={`mb-5 flex items-center gap-2.5 border-b pb-4 ${
              isDark ? 'border-[#60241E]/60' : 'border-stone-100'
            }`}>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                isDark ? 'bg-red-950/60 text-red-400' : 'bg-red-50 text-red-700'
              }`}>
                <Package size={16} />
              </div>
              <div>
                <h2 className={`text-sm sm:text-base font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>Informasi Utama</h2>
                <p className={`text-xs ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>Nama menu, kategori produk, dan harga satuan</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Product Name */}
              <div>
                <label htmlFor="name" className={`mb-1.5 block text-xs font-bold uppercase tracking-wider ${isDark ? 'text-amber-100/70' : 'text-stone-600'}`}>
                  Nama Produk <span className="text-red-600">*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  disabled={loading}
                  placeholder="Contoh: Paket Nasi Ayam Bakar Madu"
                  className={`w-full rounded-xl border px-4 py-2.5 sm:py-3 text-sm outline-none transition ${
                    isDark
                      ? 'border-[#60241E] bg-[#1C0B09] text-white placeholder:text-stone-500 focus:border-[#F59E0B] focus:bg-[#1C0B09] focus:ring-1 focus:ring-[#F59E0B]'
                      : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:text-stone-400 focus:border-red-600 focus:bg-white focus:ring-1 focus:ring-red-600'
                  }`}
                />
              </div>

              {/* Category, Price, Minimum Order, Lead Time */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Category */}
                <div>
                  <label htmlFor="category_id" className={`mb-1.5 block text-xs font-bold uppercase tracking-wider ${isDark ? 'text-amber-100/70' : 'text-stone-600'}`}>
                    Kategori Menu <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="category_id"
                    name="category_id"
                    value={form.category_id}
                    onChange={handleChange}
                    disabled={categoriesLoading || loading}
                    className={`w-full rounded-xl border px-3.5 py-2.5 sm:py-3 text-sm outline-none transition ${
                      isDark
                        ? 'border-[#60241E] bg-[#1C0B09] text-white focus:border-[#F59E0B] focus:bg-[#1C0B09] focus:ring-1 focus:ring-[#F59E0B]'
                        : 'border-stone-200 bg-stone-50/50 text-stone-900 focus:border-red-600 focus:bg-white focus:ring-1 focus:ring-red-600'
                    }`}
                  >
                    <option value="">
                      {categoriesLoading ? 'Memuat kategori...' : '-- Pilih Kategori --'}
                    </option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Price */}
                <div>
                  <label htmlFor="price" className={`mb-1.5 block text-xs font-bold uppercase tracking-wider ${isDark ? 'text-amber-100/70' : 'text-stone-600'}`}>
                    Harga Satuan <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <span className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold ${
                      isDark ? 'text-amber-100/60' : 'text-stone-500'
                    }`}>
                      Rp
                    </span>
                    <input
                      id="price"
                      name="price"
                      type="number"
                      min="0"
                      step="500"
                      value={form.price}
                      onChange={handleChange}
                      disabled={loading}
                      placeholder="35000"
                      className={`w-full rounded-xl border pl-10 pr-4 py-2.5 sm:py-3 text-sm font-semibold outline-none transition ${
                        isDark
                          ? 'border-[#60241E] bg-[#1C0B09] text-white placeholder:font-normal placeholder:text-stone-500 focus:border-[#F59E0B] focus:bg-[#1C0B09] focus:ring-1 focus:ring-[#F59E0B]'
                          : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-red-600 focus:bg-white focus:ring-1 focus:ring-red-600'
                      }`}
                    />
                  </div>
                  {formattedPrice && (
                    <p className={`mt-1 text-[11px] font-semibold ${isDark ? 'text-amber-400' : 'text-red-600'}`}>
                      Preview: {formattedPrice} / porsi
                    </p>
                  )}
                </div>

                {/* Minimum Order */}
                <div>
                  <label htmlFor="minimum_order" className={`mb-1.5 block text-xs font-bold uppercase tracking-wider ${isDark ? 'text-amber-100/70' : 'text-stone-600'}`}>
                    Minimal Pesanan (Porsi) <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="minimum_order"
                    name="minimum_order"
                    type="number"
                    min="1"
                    step="1"
                    value={form.minimum_order}
                    onChange={handleChange}
                    disabled={loading}
                    placeholder="10"
                    className={`w-full rounded-xl border px-3.5 py-2.5 sm:py-3 text-sm font-semibold outline-none transition ${
                      isDark
                        ? 'border-[#60241E] bg-[#1C0B09] text-white placeholder:font-normal placeholder:text-stone-500 focus:border-[#F59E0B] focus:bg-[#1C0B09] focus:ring-1 focus:ring-[#F59E0B]'
                        : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-red-600 focus:bg-white focus:ring-1 focus:ring-red-600'
                    }`}
                  />
                  <p className={`mt-1 text-[11px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                    Gunakan 1 untuk satuan, atau 10 untuk paket
                  </p>
                </div>

                {/* Lead Time Days */}
                <div>
                  <label htmlFor="lead_time_days" className={`mb-1.5 block text-xs font-bold uppercase tracking-wider ${isDark ? 'text-amber-100/70' : 'text-stone-600'}`}>
                    Batas Order (H- Hari) <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="lead_time_days"
                    name="lead_time_days"
                    type="number"
                    min="0"
                    max="60"
                    step="1"
                    value={form.lead_time_days}
                    onChange={handleChange}
                    disabled={loading}
                    placeholder="3"
                    className={`w-full rounded-xl border px-3.5 py-2.5 sm:py-3 text-sm font-semibold outline-none transition ${
                      isDark
                        ? 'border-[#60241E] bg-[#1C0B09] text-white placeholder:font-normal placeholder:text-stone-500 focus:border-[#F59E0B] focus:bg-[#1C0B09] focus:ring-1 focus:ring-[#F59E0B]'
                        : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-red-600 focus:bg-white focus:ring-1 focus:ring-red-600'
                    }`}
                  />
                  <p className={`mt-1 text-[11px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                    Minimal H-X hari sebelum acara (0 = bisa hari H)
                  </p>
                </div>
              </div>

              {/* Shipping & Delivery Fee Settings (Shopee Style Toggle) */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 transition-all ${
                  isDark
                    ? 'border-[#60241E] bg-[#1C0B09]/80'
                    : 'border-stone-200 bg-stone-50/60'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        form.has_delivery_fee
                          ? isDark
                            ? 'bg-amber-950/60 text-amber-400 border border-amber-500/30'
                            : 'bg-amber-100 text-amber-700 border border-amber-200'
                          : isDark
                            ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                            : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      <Truck size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                          Pengaturan Ongkir Menu
                        </h4>
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            form.has_delivery_fee
                              ? isDark
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                              : isDark
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {form.has_delivery_fee ? 'Dikenakan Ongkir' : 'Gratis Ongkir'}
                        </span>
                      </div>
                      <p className={`mt-0.5 text-xs ${isDark ? 'text-amber-100/60' : 'text-stone-500'}`}>
                        {form.has_delivery_fee
                          ? 'Menu ini akan menambahkan biaya pengiriman khusus saat dipesan.'
                          : 'Default gratis ongkir (bebas biaya pengiriman untuk menu ini).'}
                      </p>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                    <span className={`text-xs font-bold ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                      {form.has_delivery_fee ? 'Biaya Tambahan' : 'Gratis Ongkir'}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.has_delivery_fee}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          has_delivery_fee: !prev.has_delivery_fee,
                          delivery_fee: !prev.has_delivery_fee && (prev.delivery_fee === '0' || !prev.delivery_fee) ? '10000' : prev.delivery_fee,
                        }))
                      }
                      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        form.has_delivery_fee
                          ? 'bg-amber-500'
                          : isDark
                            ? 'bg-[#381612]'
                            : 'bg-stone-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          form.has_delivery_fee ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Nominal Input if toggle is ON */}
                {form.has_delivery_fee && (
                  <div className="mt-4 pt-3.5 border-t border-inherit animate-in fade-in duration-200">
                    <label
                      htmlFor="delivery_fee"
                      className={`mb-1.5 block text-xs font-bold uppercase tracking-wider ${
                        isDark ? 'text-amber-100/70' : 'text-stone-600'
                      }`}
                    >
                      Nominal Ongkos Kirim Tambahan (Rp) <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold ${
                        isDark ? 'text-stone-500' : 'text-stone-400'
                      }`}>
                        Rp
                      </span>
                      <input
                        id="delivery_fee"
                        name="delivery_fee"
                        type="number"
                        min="0"
                        step="1000"
                        value={form.delivery_fee}
                        onChange={handleChange}
                        disabled={loading}
                        placeholder="10000"
                        className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm font-semibold outline-none transition ${
                          isDark
                            ? 'border-[#60241E] bg-[#1C0B09] text-white focus:border-[#F59E0B] focus:ring-1 focus:ring-[#F59E0B]'
                            : 'border-stone-200 bg-white text-stone-900 focus:border-red-600 focus:ring-1 focus:ring-red-600'
                        }`}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className={`text-[11px] mr-1 ${isDark ? 'text-stone-500' : 'text-stone-400'}`}>
                        Preset cepat:
                      </span>
                      {['10000', '15000', '20000', '25000'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, delivery_fee: preset }))}
                          className={`text-[11px] px-2.5 py-1 rounded-lg border font-semibold transition cursor-pointer ${
                            form.delivery_fee === preset
                              ? isDark
                                ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                                : 'border-amber-500 bg-amber-50 text-amber-800'
                              : isDark
                                ? 'border-[#60241E] bg-[#240E0C] text-stone-300 hover:border-stone-500'
                                : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                          }`}
                        >
                          Rp {Number(preset).toLocaleString('id-ID')}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label htmlFor="description" className={`mb-1.5 block text-xs font-bold uppercase tracking-wider ${isDark ? 'text-amber-100/70' : 'text-stone-600'}`}>
                  Deskripsi Menu
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  disabled={loading}
                  rows={3}
                  placeholder="Jelaskan isi paket, lauk pelengkap, rasa khas, atau catatan saji..."
                  className={`w-full resize-none rounded-xl border px-4 py-3 text-sm outline-none transition ${
                    isDark
                      ? 'border-[#60241E] bg-[#1C0B09] text-white placeholder:text-stone-500 focus:border-[#F59E0B] focus:bg-[#1C0B09] focus:ring-1 focus:ring-[#F59E0B]'
                      : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:text-stone-400 focus:border-red-600 focus:bg-white focus:ring-1 focus:ring-red-600'
                  }`}
                />
              </div>

              {/* Package Items (Isi Paket Bawaan) */}
              <div className="pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider ${isDark ? 'text-amber-100/70' : 'text-stone-600'}`}>
                      Daftar Isi Paket (Termasuk dalam Harga Dasar)
                    </label>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                      Rincian lauk, sayur, sambal, dan pelengkap yang didapatkan customer dalam 1 porsi boks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddPackageItem('')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                      isDark
                        ? 'bg-[#3B1814] text-amber-300 hover:bg-[#4D1F1A] border border-[#60241E]'
                        : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
                    }`}
                  >
                    <Plus size={13} />
                    Tambah Item
                  </button>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 mb-3">
                  <span className={`text-[11px] font-medium mr-1 ${isDark ? 'text-stone-500' : 'text-stone-400'}`}>
                    Contoh cepat:
                  </span>
                  {PACKAGE_ITEM_PRESETS.map((preset) => {
                    const isAdded = packageItems.includes(preset)
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          if (!isAdded) handleAddPackageItem(preset)
                        }}
                        disabled={isAdded}
                        className={`text-[11px] px-2 py-0.5 rounded-full border transition cursor-pointer ${
                          isAdded
                            ? isDark
                              ? 'border-emerald-800/50 bg-emerald-950/20 text-emerald-400/60'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-600 opacity-60 cursor-not-allowed'
                            : isDark
                              ? 'border-[#60241E] bg-[#1C0B09] text-amber-200 hover:border-amber-400'
                              : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-amber-400 hover:bg-amber-50/50'
                        }`}
                      >
                        {isAdded ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    )
                  })}
                </div>

                {/* Items Input List */}
                <div className="space-y-2">
                  {packageItems.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isDark ? 'bg-[#3B1814] text-amber-300' : 'bg-amber-100 text-amber-900'
                      }`}>
                        {index + 1}
                      </div>
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => handleUpdatePackageItem(index, e.target.value)}
                        placeholder={`Contoh: Ayam Bakar Madu, Kerupuk Udang...`}
                        className={`flex-1 rounded-xl border px-3 py-2 text-xs sm:text-sm outline-none transition ${
                          isDark
                            ? 'border-[#60241E] bg-[#1C0B09] text-white placeholder:text-stone-600 focus:border-[#F59E0B]'
                            : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:text-stone-400 focus:border-red-600 focus:bg-white'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePackageItem(index)}
                        className={`rounded-xl p-2 transition cursor-pointer ${
                          isDark
                            ? 'text-red-400 hover:bg-red-950/50'
                            : 'text-stone-400 hover:bg-red-50 hover:text-red-600'
                        }`}
                        title="Hapus Item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}

                  {packageItems.length === 0 && (
                    <div className={`rounded-xl border border-dashed p-4 text-center text-xs ${
                      isDark ? 'border-[#60241E] text-stone-500' : 'border-stone-200 text-stone-400'
                    }`}>
                      Belum ada rincian isi paket. Klik <strong>+ Tambah Item</strong> atau pilih contoh cepat di atas.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Add-on & Customization Card (1 Paket Menu) */}
          <div className={`animate-arbora-card stagger-3 rounded-2xl border p-5 sm:p-7 shadow-2xs ${
            isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'
          }`}>
            <div className={`flex items-center justify-between border-b pb-5 ${
              isDark ? 'border-[#60241E]/60' : 'border-stone-100'
            }`}>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>Kustomisasi & Pilihan Tambahan Paket</h3>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    form.addons_enabled
                      ? isDark ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-emerald-100 text-emerald-700'
                      : isDark ? 'bg-stone-800 text-stone-400 border border-stone-700' : 'bg-stone-100 text-stone-500'
                  }`}>
                    {form.addons_enabled ? 'ON (Aktif)' : 'OFF (Nonaktif)'}
                  </span>
                </div>
                <p className={`mt-1 text-xs max-w-xl ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
                  Add-on ini menjadi satu kesatuan paket dengan menu produk. Pilihan seperti tambah nasi, variasi nasi kuning, atau aneka lauk akan dikalikan sesuai jumlah porsi pesanan.
                </p>
              </div>

              {/* On/Off Switch Button */}
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, addons_enabled: !prev.addons_enabled }))}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  form.addons_enabled ? 'bg-emerald-600' : isDark ? 'bg-[#381612]' : 'bg-stone-300'
                }`}
                role="switch"
                aria-checked={form.addons_enabled}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${form.addons_enabled ? 'translate-x-5' : 'translate-x-0'}`}
                />
              </button>
            </div>

            {form.addons_enabled ? (
              <div className="mt-5 space-y-6">
                {/* Info alert */}
                <div className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                  isDark ? 'border-blue-900/60 bg-blue-950/40 text-blue-200' : 'border-blue-100 bg-blue-50/70 text-blue-900'
                }`}>
                  <Info size={16} className={`${isDark ? 'text-blue-400' : 'text-blue-600'} shrink-0 mt-0.5`} />
                  <div>
                    <span className="font-bold">Sistem Kustomisasi Terpisah:</span> Pilihan kustomisasi di bawah dipisah menjadi <strong>Kolom Pilihan Nasi</strong>, <strong>Kolom Pilihan Sayur</strong>, dan <strong>Pilihan Add-on Tambahan</strong>. Harga tambahan di bawah adalah penambahan per porsi box.
                  </div>
                </div>

                {/* ======================================================== */}
                {/* 1. KOLOM KUSTOMISASI NASI */}
                {/* ======================================================== */}
                <div className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition ${
                  isDark ? 'border-amber-900/60 bg-[#1C0B09]/90' : 'border-amber-200 bg-amber-50/30'
                }`}>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-amber-500/20 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className={`text-xs sm:text-sm font-bold ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>
                          1. Kolom Pilihan Nasi (Custom Nasi)
                        </h4>
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-amber-700 text-white dark:text-white border border-amber-500/30">
                          Wajib Pilih 1
                        </span>
                      </div>
                      <p className={`text-[11px] mt-0.5 ${isDark ? 'text-amber-100/70' : 'text-amber-800/80'}`}>
                        Pelanggan akan memilih 1 jenis nasi untuk menu ini (misal: Nasi Putih Rp 0, Nasi Kuning +Rp 2.000).
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddNasiRow('', '0')}
                      className="inline-flex items-center gap-1 text-xs font-bold p-2 bg-yellow-500  text-amber-600 dark:text-white rounded-xl hover:cursor-pointer transition transform hover:scale-95 duration-300 shrink-0"
                    >
                      <Plus size={14} />
                      Tambah Pilihan Nasi
                    </button>
                  </div>

                  {/* Preset Chips Nasi */}
                  <div>
                    <label className={`text-[11px] font-semibold block mb-1.5 ${isDark ? 'text-amber-100/80' : 'text-stone-700'}`}>
                      Klik Cepat Pilihan Nasi Populer:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {NASI_PRESETS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleAddNasiRow(preset.name, preset.price)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-95 ${
                            isDark
                              ? 'border-[#60241E] bg-[#240E0C] text-amber-100 hover:border-amber-500 hover:bg-[#2D120F]'
                              : 'border-stone-200 bg-white text-stone-700 hover:border-amber-500 hover:bg-amber-50 hover:text-amber-900'
                          }`}
                        >
                          <Plus size={12} className={isDark ? 'text-amber-300' : 'text-stone-400'} />
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* List Nasi */}
                  <div className="space-y-2 pt-1">
                    {customNasi.length === 0 ? (
                      <div className={`rounded-xl border border-dashed p-4 text-center text-xs ${
                        isDark ? 'border-[#60241E] text-amber-100/60' : 'border-amber-200 bg-white/60 text-stone-500'
                      }`}>
                        Belum ada pilihan nasi. Silakan klik pilihan populer di atas atau tombol "Tambah Pilihan Nasi".
                      </div>
                    ) : (
                      customNasi.map((nasi, index) => (
                        <div
                          key={index}
                          className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl border p-2.5 transition ${
                            isDark
                              ? 'border-[#60241E] bg-[#240E0C] focus-within:border-amber-500'
                              : 'border-stone-200 bg-white focus-within:border-amber-500'
                          }`}
                        >
                          <div className="flex items-center gap-2 flex-1">
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                              isDark ? 'bg-[#2D120F] text-amber-200' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {index + 1}
                            </span>
                            <input
                              type="text"
                              value={nasi.name}
                              onChange={(e) => handleNasiFieldChange(index, 'name', e.target.value)}
                              placeholder="Nama Pilihan Nasi (misal: Nasi Putih / Nasi Kuning)"
                              className={`w-full rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold outline-none transition ${
                                isDark
                                  ? 'border-[#60241E] bg-[#1C0B09] text-white placeholder:font-normal placeholder:text-stone-500 focus:border-amber-500'
                                  : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-amber-500 focus:bg-white'
                              }`}
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="relative w-36 sm:w-40">
                              <span className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold ${
                                isDark ? 'text-amber-100/60' : 'text-stone-500'
                              }`}>
                                +Rp
                              </span>
                              <input
                                type="number"
                                min="0"
                                step="500"
                                value={nasi.price}
                                onChange={(e) => handleNasiFieldChange(index, 'price', e.target.value)}
                                placeholder="0"
                                className={`w-full rounded-lg border pl-10 pr-3 py-2 text-xs sm:text-sm font-semibold outline-none transition ${
                                  isDark
                                    ? 'border-[#60241E] bg-[#1C0B09] text-white focus:border-amber-500'
                                    : 'border-stone-200 bg-stone-50/50 text-stone-900 focus:border-amber-500 focus:bg-white'
                                }`}
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveNasiRow(index)}
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                                isDark
                                  ? 'border-[#60241E] bg-[#1C0B09] text-stone-400 hover:border-red-800 hover:text-red-400'
                                  : 'border-stone-200 bg-white text-stone-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                              }`}
                              title="Hapus baris pilihan nasi ini"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* ======================================================== */}
                {/* 2. KOLOM KUSTOMISASI SAYUR */}
                {/* ======================================================== */}
                <div className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition ${
                  isDark ? 'border-emerald-900/60 bg-[#0E1C15]/70' : 'border-emerald-200 bg-emerald-50/30'
                }`}>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-emerald-500/20 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className={`text-xs sm:text-sm font-bold ${isDark ? 'text-emerald-300' : 'text-emerald-900'}`}>
                          2. Kolom Pilihan Sayur (Custom Sayur)
                        </h4>
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-emerald-700 text-white dark:text-white border border-emerald-500/30">
                          Wajib Pilih 1
                        </span>
                      </div>
                      <p className={`text-[11px] mt-0.5 ${isDark ? 'text-emerald-100/70' : 'text-emerald-800/80'}`}>
                        Pelanggan akan memilih 1 jenis olahan sayur untuk menu ini (misal: Sayur Capcay Rp 0, Sayur Asem Rp 0).
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddSayurRow('', '0')}
                      className="inline-flex items-center gap-1 text-xs p-2 bg-emerald-500  font-bold text-white  dark:text-white rounded-xl transition transform hover:scale-95 duration-300 hover:cursor-pointer shrink-0"
                    >
                      <Plus size={14} />
                      Tambah Pilihan Sayur
                    </button>
                  </div>

                  {/* Preset Chips Sayur */}
                  <div>
                    <label className={`text-[11px] font-semibold block mb-1.5 ${isDark ? 'text-emerald-100/80' : 'text-stone-700'}`}>
                      Klik Cepat Pilihan Sayur Populer:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SAYUR_PRESETS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleAddSayurRow(preset.name, preset.price)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-95 ${
                            isDark
                              ? 'border-emerald-900/60 bg-[#14261D] text-emerald-100 hover:border-emerald-500 hover:bg-[#1C362A]'
                              : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-900'
                          }`}
                        >
                          <Plus size={12} className={isDark ? 'text-emerald-300' : 'text-stone-400'} />
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* List Sayur */}
                  <div className="space-y-2 pt-1">
                    {customSayur.length === 0 ? (
                      <div className={`rounded-xl border border-dashed p-4 text-center text-xs ${
                        isDark ? 'border-emerald-900/60 text-emerald-100/60' : 'border-emerald-200 bg-white/60 text-stone-500'
                      }`}>
                        Belum ada pilihan sayur. Silakan klik pilihan populer di atas atau tombol "Tambah Pilihan Sayur".
                      </div>
                    ) : (
                      customSayur.map((sayur, index) => (
                        <div
                          key={index}
                          className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl border p-2.5 transition ${
                            isDark
                              ? 'border-[#60241E] bg-[#1C0B09] focus-within:border-emerald-500'
                              : 'border-stone-200 bg-white focus-within:border-emerald-500'
                          }`}
                        >
                          <div className="flex items-center gap-2 flex-1">
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                              isDark ? 'bg-emerald-950/60 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {index + 1}
                            </span>
                            <input
                              type="text"
                              value={sayur.name}
                              onChange={(e) => handleSayurFieldChange(index, 'name', e.target.value)}
                              placeholder="Nama Pilihan Sayur (misal: Sayur Capcay / Sayur Asem)"
                              className={`w-full rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold outline-none transition ${
                                isDark
                                  ? 'border-[#60241E] bg-[#240E0C] text-white placeholder:font-normal placeholder:text-stone-500 focus:border-emerald-500'
                                  : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-emerald-500 focus:bg-white'
                              }`}
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="relative w-36 sm:w-40">
                              <span className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold ${
                                isDark ? 'text-amber-100/60' : 'text-stone-500'
                              }`}>
                                +Rp
                              </span>
                              <input
                                type="number"
                                min="0"
                                step="500"
                                value={sayur.price}
                                onChange={(e) => handleSayurFieldChange(index, 'price', e.target.value)}
                                placeholder="0"
                                className={`w-full rounded-lg border pl-10 pr-3 py-2 text-xs sm:text-sm font-semibold outline-none transition ${
                                  isDark
                                    ? 'border-[#60241E] bg-[#240E0C] text-white focus:border-emerald-500'
                                    : 'border-stone-200 bg-stone-50/50 text-stone-900 focus:border-emerald-500 focus:bg-white'
                                }`}
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveSayurRow(index)}
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                                isDark
                                  ? 'border-[#60241E] bg-[#240E0C] text-stone-400 hover:border-red-800 hover:text-red-400'
                                  : 'border-stone-200 bg-white text-stone-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                              }`}
                              title="Hapus baris pilihan sayur ini"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* ======================================================== */}
                {/* 3. KOLOM ADDON / TAMBAHAN LAINNYA */}
                {/* ======================================================== */}
                <div className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition ${
                  isDark ? 'border-rose-900/60 bg-[#240E0C]/90' : 'border-stone-200 bg-stone-50/60'
                }`}>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-3 border-stone-200 dark:border-[#60241E]/60">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className={`text-xs sm:text-sm font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                          3. Pilihan Tambahan / Add-on Lainnya
                        </h4>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border transition-colors ${
                          addonExtraEnabled
                            ? isDark ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800' : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : isDark ? 'bg-stone-800 text-stone-400 border-stone-700' : 'bg-stone-200/80 text-stone-600 border-stone-300'
                        }`}>
                          {addonExtraEnabled ? 'ON (Aktif)' : 'OFF (Nonaktif)'}
                        </span>
                      </div>
                      <p className={`text-[11px] mt-0.5 ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
                        Menu pelengkap opsional (lauk ekstra, sambal, kerupuk, minuman, dll.) yang dapat dipilih bebas oleh pelanggan.
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {addonExtraEnabled && (
                        <button
                          type="button"
                          onClick={() => handleAddAddonRow('', '0')}
                          className={`inline-flex p-2 bg-red-600 rounded-xl hover:cursor-pointer transition transform hover:scale-95 duration-300 items-center gap-1 text-xs font-bold ${
                            isDark ? 'text-white' : 'text-white'
                          }`}
                        >
                          <Plus size={14} />
                          Tambah Baris
                        </button>
                      )}

                      {/* Toggle Switch Khusus Addon Nomor 3 */}
                      <button
                        type="button"
                        onClick={() => {
                          setAddonExtraEnabled((prev) => {
                            const next = !prev
                            if (next && packageAddons.length === 0) {
                              setPackageAddons([
                                { name: 'Buah', price: '4000' },
                                { name: 'Air Minum', price: '3000' },
                              ])
                            }
                            return next
                          })
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          addonExtraEnabled
                            ? 'bg-emerald-600'
                            : isDark ? 'bg-[#381612]' : 'bg-stone-300'
                        }`}
                        role="switch"
                        aria-checked={addonExtraEnabled}
                        title={addonExtraEnabled ? 'Nonaktifkan Add-on Nomor 3' : 'Aktifkan Add-on Nomor 3'}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            addonExtraEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {addonExtraEnabled ? (
                    <>
                      {/* Preset Chips Addons */}
                      <div>
                        <label className={`text-[11px] font-semibold block mb-1.5 ${isDark ? 'text-amber-100/80' : 'text-stone-700'}`}>
                          Klik Cepat Add-on Populer:
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {ADDON_PRESETS.map((preset, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleAddAddonRow(preset.name, preset.price)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-95 ${
                                isDark
                                  ? 'border-[#60241E] bg-[#1C0B09] text-amber-100 hover:border-red-500 hover:bg-[#2D120F]'
                                  : 'border-stone-200 bg-white text-stone-700 hover:border-red-500 hover:bg-red-50 hover:text-red-700'
                              }`}
                            >
                              <Plus size={12} className={isDark ? 'text-amber-200/60' : 'text-stone-400'} />
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* List Addons */}
                      <div className="space-y-2 pt-1">
                        {packageAddons.length === 0 ? (
                          <div className={`rounded-xl border border-dashed p-4 text-center text-xs ${
                            isDark ? 'border-[#60241E] bg-[#1C0B09] text-amber-100/60' : 'border-stone-200 bg-white text-stone-500'
                          }`}>
                            Belum ada add-on tambahan di daftar ini. Silakan klik pilihan populer di atas atau tombol "Tambah Baris". Jika disimpan dalam keadaan kosong, produk ini tidak akan memiliki add-on tambahan.
                          </div>
                        ) : (
                          packageAddons.map((addon, index) => (
                            <div
                              key={index}
                              className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl border p-2.5 transition ${
                                isDark
                                  ? 'border-[#60241E] bg-[#1C0B09]/80 focus-within:border-red-500 focus-within:bg-[#1C0B09]'
                                  : 'border-stone-200 bg-white focus-within:border-red-500'
                              }`}
                            >
                              <div className="flex items-center gap-2 flex-1">
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                                  isDark ? 'bg-[#2D120F] text-amber-200' : 'bg-stone-200 text-stone-600'
                                }`}>
                                  {index + 1}
                                </span>
                                <input
                                  type="text"
                                  value={addon.name}
                                  onChange={(e) => handleAddonFieldChange(index, 'name', e.target.value)}
                                  placeholder="Nama Tambahan (misal: Telur Balado / Sambal Matah)"
                                  className={`w-full rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold outline-none transition ${
                                    isDark
                                      ? 'border-[#60241E] bg-[#240E0C] text-white placeholder:font-normal placeholder:text-stone-500 focus:border-red-600'
                                      : 'border-stone-200 bg-stone-50/50 text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-red-600 focus:bg-white'
                                  }`}
                                />
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="relative w-36 sm:w-40">
                                  <span className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold ${
                                    isDark ? 'text-amber-100/60' : 'text-stone-500'
                                  }`}>
                                    +Rp
                                  </span>
                                  <input
                                    type="number"
                                    min="0"
                                    step="500"
                                    value={addon.price}
                                    onChange={(e) => handleAddonFieldChange(index, 'price', e.target.value)}
                                    placeholder="0"
                                    className={`w-full rounded-lg border pl-10 pr-3 py-2 text-xs sm:text-sm font-semibold outline-none transition ${
                                      isDark
                                        ? 'border-[#60241E] bg-[#240E0C] text-white focus:border-red-600'
                                        : 'border-stone-200 bg-stone-50/50 text-stone-900 focus:border-red-600 focus:bg-white'
                                    }`}
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveAddonRow(index)}
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                                    isDark
                                      ? 'border-[#60241E] bg-[#240E0C] text-stone-400 hover:border-red-800 hover:text-red-400'
                                      : 'border-stone-200 bg-white text-stone-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                                  }`}
                                  title="Hapus baris add-on ini"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  ) : (
                    <div className={`rounded-xl border border-dashed p-4 text-center text-xs ${
                      isDark ? 'border-[#60241E]/80 bg-[#1C0B09]/50 text-stone-400' : 'border-stone-200 bg-white/70 text-stone-500'
                    }`}>
                      <p className="font-medium">Pilihan Add-on Tambahan (Nomor 3) dinonaktifkan.</p>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        Menu ini tidak akan menampilkan pilihan tambahan. Klik tombol toggle switch di atas untuk mengaktifkannya.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className={`mt-4 rounded-xl p-3.5 text-xs ${
                isDark ? 'bg-[#1C0B09] text-amber-100/70 border border-[#60241E]' : 'bg-stone-50 text-stone-500'
              }`}>
                Fitur Add-on sedang <strong className={isDark ? 'text-white' : 'text-stone-700'}>Nonaktif</strong>. Menu ini akan dijual sebagai paket standar tanpa pilihan variasi kustomisasi.
              </div>
            )}
          </div>

          {/* Visibility / Status Card */}
          <div className={`animate-arbora-card stagger-4 rounded-2xl border p-5 sm:p-7 shadow-2xs ${
            isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                  form.is_active
                    ? isDark ? 'bg-emerald-950/60 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                    : isDark ? 'bg-[#2D120F] text-stone-500' : 'bg-stone-100 text-stone-400'
                }`}>
                  <Check size={18} />
                </div>
                <div>
                  <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>Status Ketersediaan Produk</h3>
                  <p className={`text-xs ${isDark ? 'text-amber-100/70' : 'text-stone-500'}`}>
                    {form.is_active
                      ? 'Produk aktif dan dapat langsung dipesan oleh pelanggan'
                      : 'Produk nonaktif / disembunyikan sementara dari katalog'}
                  </p>
                </div>
              </div>

              {/* Modern Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={form.is_active}
                disabled={loading}
                onClick={() => setForm((prev) => ({ ...prev, is_active: !prev.is_active }))}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  form.is_active ? 'bg-emerald-600' : isDark ? 'bg-[#381612]' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    form.is_active ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Image Upload & Tips (1 Col) */}
        <div className="space-y-6">
          {/* Photo Upload Card */}
          <div className={`animate-arbora-card stagger-3 rounded-2xl border p-5 sm:p-6 shadow-2xs ${
            isDark ? 'border-[#60241E]/80 bg-[#240E0C]' : 'border-stone-200/90 bg-white'
          }`}>
            <div className={`mb-4 flex items-center justify-between border-b pb-3 ${
              isDark ? 'border-[#60241E]/60' : 'border-stone-100'
            }`}>
              <div className="flex items-center gap-2">
                <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                  isDark ? 'bg-amber-950/60 text-amber-400' : 'bg-amber-50 text-amber-600'
                }`}>
                  <ImageIcon size={15} />
                </div>
                <h3 className={`text-xs sm:text-sm font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>Foto Menu Produk</h3>
              </div>
              {previewUrl && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className={`flex items-center gap-1 text-[11px] font-semibold transition ${
                    isDark ? 'text-red-400 hover:text-red-300' : 'text-red-600 hover:text-red-700'
                  }`}
                >
                  <X size={13} />
                  <span>Hapus</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              id="image"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              disabled={loading}
              className="hidden"
            />

            {previewUrl ? (
              <div className={`group relative overflow-hidden rounded-xl border ${
                isDark ? 'border-[#60241E] bg-[#1C0B09]' : 'border-stone-200 bg-stone-50'
              }`}>
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="h-48 w-full object-cover transition group-hover:scale-105"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-stone-900/40 opacity-0 backdrop-blur-xs transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-stone-900 shadow-sm transition hover:bg-white active:scale-95"
                  >
                    Ganti Foto
                  </button>
                </div>
                {form.image && (
                  <div className={`border-t p-2.5 text-center ${
                    isDark ? 'border-[#60241E]/60 bg-[#1C0B09]' : 'border-stone-100 bg-white'
                  }`}>
                    <p className={`truncate text-xs font-medium ${isDark ? 'text-stone-200' : 'text-stone-700'}`}>{form.image.name}</p>
                    <p className={`text-[10px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                      {(form.image.size / 1024).toFixed(0)} KB • Siap diunggah
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
                  isDark
                    ? 'border-[#60241E] bg-[#1C0B09] hover:border-red-500 hover:bg-[#2D120F]'
                    : 'border-stone-200 bg-stone-50/70 hover:border-red-400 hover:bg-red-50/30'
                }`}
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-2xs transition group-hover:scale-110 ${
                  isDark ? 'bg-[#240E0C] text-stone-400 group-hover:text-red-400' : 'bg-white text-stone-400 group-hover:text-red-600'
                }`}>
                  <UploadCloud size={24} />
                </div>
                <p className={`mt-3 text-xs font-bold ${isDark ? 'text-stone-200' : 'text-stone-800'}`}>
                  Klik untuk unggah foto menu
                </p>
                <p className={`mt-1 text-[11px] ${isDark ? 'text-amber-100/60' : 'text-stone-400'}`}>
                  JPG, PNG, atau WEBP (Maksimal 2 MB)
                </p>
              </div>
            )}
          </div>

          {/* Quick Guidelines Card */}
          <div className={`animate-arbora-card stagger-4 rounded-2xl border p-5 shadow-2xs ${
            isDark
              ? 'border-amber-900/60 bg-gradient-to-br from-amber-950/30 to-orange-950/20 text-stone-200'
              : 'border-amber-200/60 bg-linear-to-br from-amber-50/50 to-orange-50/30 text-stone-700'
          }`}>
            <div className={`flex items-center gap-2 ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
              <Sparkles size={16} />
              <h4 className="text-xs font-bold uppercase tracking-wider">Tips Foto Menarik</h4>
            </div>
            <ul className={`mt-3 space-y-2 text-xs ${isDark ? 'text-amber-100/80' : 'text-stone-600'}`}>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>Gunakan foto berpencahayaan alami dan beresolusi tinggi rasio 1:1 atau 4:3.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>Perlihatkan porsi makanan secara jelas agar pelanggan tahu isi paket.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>Minimum order catering default otomatis terset 10 porsi.</span>
              </li>
            </ul>
          </div>
        </div>
      </form>
    </div>
  )
}
