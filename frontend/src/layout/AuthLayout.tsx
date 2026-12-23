import { Outlet } from 'react-router-dom'
import '../pages/auth/login.css'

export default function AuthLayout() {
  return (
    <div className="min-h-[100dvh] w-full bg-white font-sans text-stone-900 selection:bg-[#F59E0B] selection:text-[#1C0B09]">
      <Outlet />
    </div>
  )
}
