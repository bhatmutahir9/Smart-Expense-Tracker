
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ReceiptText,
  ChartNoAxesCombined,
  Wallet,
  Target,
  Repeat,
  CalendarDays,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react'

import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabase'

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Transactions', path: '/transactions', icon: ReceiptText },
  { label: 'Analytics', path: '/analytics', icon: ChartNoAxesCombined },
  { label: 'Budgets', path: '/budgets', icon: Wallet },
  { label: 'Savings Goals', path: '/savings-goals', icon: Target },
  { label: 'Recurring', path: '/recurring-transactions', icon: Repeat },
  { label: 'Monthly History', path: '/monthly-history', icon: CalendarDays },
]

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const { user } = useAuth()
  const navigate = useNavigate()

  const userEmail = user?.email || 'User'

  const userName =
    userEmail
      .split('@')[0]
      .replace(/[0-9]/g, '')
      .replace(/[._-]/g, ' ')
      .trim()
      .replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'User'

  const initials = userName.charAt(0).toUpperCase()

  const handleLogout = async () => {
    if (loggingOut) return

    setLoggingOut(true)

    try {
      const { error } = await supabase.auth.signOut()

      if (error) throw error

      setMobileMenuOpen(false)
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Logout failed:', error)
      alert(error.message || 'Unable to log out. Please try again.')
    } finally {
      setLoggingOut(false)
    }
  }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5 lg:px-7">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#DCEEFF]/55 to-transparent" />

      <div className="relative mx-auto max-w-[1600px]">
        <div className="relative flex min-h-[76px] items-center justify-between gap-3 rounded-[22px] border border-white/80 bg-white/90 px-4 shadow-[0_8px_35px_rgba(38,86,139,0.09),0_2px_7px_rgba(38,86,139,0.035)] backdrop-blur-2xl sm:px-6 lg:px-7">

          {/* Subtle glass highlight */}
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />

          {/* Brand */}
          <NavLink
            to="/dashboard"
            onClick={closeMobileMenu}
            className="group relative flex shrink-0 items-center gap-3"
          >
            <div className="relative">
              <div className="absolute -inset-1 rounded-[19px] bg-gradient-to-br from-[#66B5FF]/30 to-[#2868B5]/10 opacity-0 blur-md transition duration-300 group-hover:opacity-100" />

              <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-[17px] bg-gradient-to-br from-[#183F69] via-[#286BAE] to-[#4B9AE8] text-white shadow-[0_7px_18px_rgba(42,111,181,0.30)] ring-1 ring-white/50 transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_11px_24px_rgba(42,111,181,0.38)]">
                <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/10" />
                <div className="absolute -right-5 -top-5 h-12 w-12 rounded-full border border-white/15" />
                <div className="absolute -bottom-6 -left-4 h-12 w-12 rounded-full bg-white/10 blur-sm" />
                <Wallet size={22} strokeWidth={2.1} className="relative z-10 drop-shadow-sm" />
              </div>

              <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-[2.5px] border-white bg-[#65C4A0] shadow-[0_0_9px_rgba(101,196,160,0.65)]" />
            </div>

            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-[16px] font-black tracking-[-0.8px] text-[#173B60] sm:text-[17px]">
                Smart<span className="text-[#4388CC]">Expense</span>
              </h1>

              <div className="mt-1 flex items-center gap-1.5">
                <Sparkles size={10} className="text-[#478DD2]" />
                <p className="whitespace-nowrap text-[9px] font-extrabold uppercase tracking-[2px] text-[#91A4B9]">
                  Personal Finance
                </p>
              </div>
            </div>
          </NavLink>

          {/* Desktop floating navigation */}
          <nav className="hidden items-center gap-0.5 rounded-2xl border border-[#E7EFF8] bg-[#F5F8FC] p-1.5 shadow-inner shadow-[#DCE8F5]/40 xl:flex">
            {navItems.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-2 rounded-xl px-3 py-2.5 text-[11px] font-bold transition-all duration-300 ${
                      isActive
                        ? 'bg-gradient-to-br from-[#347CC3] to-[#2463A4] text-white shadow-[0_4px_12px_rgba(43,111,181,0.27)]'
                        : 'text-[#71849B] hover:bg-white hover:text-[#286DB4] hover:shadow-sm'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute inset-x-4 top-0 h-px bg-white/40" />
                      )}
                      <Icon
                        size={15}
                        strokeWidth={2.1}
                        className={`shrink-0 transition-transform duration-300 ${
                          isActive ? '' : 'group-hover:-translate-y-0.5'
                        }`}
                      />
                      <span className="whitespace-nowrap">{item.label}</span>
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>

          {/* Desktop account profile */}
          <div className="hidden shrink-0 items-center gap-3 xl:flex">
            <div className="mr-1 h-9 w-px bg-gradient-to-b from-transparent via-[#DCE7F2] to-transparent" />

            <div className="flex items-center gap-2.5 rounded-2xl border border-[#E6EEF7] bg-gradient-to-br from-white to-[#F5F9FE] py-1.5 pl-1.5 pr-3 shadow-sm">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#D9EDFF] to-[#B9D9F8] text-sm font-black text-[#2868A8] shadow-inner ring-1 ring-white">
                {initials}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400" />
              </div>

              <div className="max-w-[105px]">
                <p className="truncate text-xs font-extrabold text-[#1C4166]">
                  {userName}
                </p>
                <p className="mt-0.5 text-[9px] font-semibold text-[#93A4B8]">
                  Personal account
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Logout"
              aria-label="Logout"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EEF5] bg-white text-[#8497AD] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut size={17} />
            </button>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((previous) => !previous)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE9F7] bg-gradient-to-br from-white to-[#EDF5FF] text-[#286BAE] shadow-sm transition-all duration-200 hover:border-[#BBD7F3] hover:shadow-md xl:hidden"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile / tablet dropdown */}
        {mobileMenuOpen && (
          <div className="navbar-dropdown relative mt-2 overflow-hidden rounded-[22px] border border-[#E0EBF7] bg-white/95 p-4 shadow-[0_18px_45px_rgba(36,79,126,0.13)] backdrop-blur-2xl xl:hidden sm:p-5">

            {/* Profile card */}
            <div className="relative mb-5 overflow-hidden rounded-[18px] border border-[#D9E9F9] bg-gradient-to-br from-[#EAF5FF] via-[#F7FBFF] to-[#E6F2FF] p-4">
              <div className="absolute -right-7 -top-10 h-32 w-32 rounded-full bg-[#B7D9FF]/35 blur-2xl" />
              <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-[#A8CFF3] to-transparent" />

              <div className="relative flex items-center gap-3">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white bg-gradient-to-br from-[#D8EDFF] to-[#B6D9F9] text-lg font-black text-[#2868A8] shadow-md">
                  {initials}
                  <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-[2.5px] border-white bg-emerald-400" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-[#183F65]">
                    {userName}
                  </p>
                  <p className="mt-1 truncate text-[11px] font-medium text-[#8097B1]">
                    {userEmail}
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-full border border-emerald-100 bg-white/80 px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-600 shadow-sm">
                  <ShieldCheck size={11} />
                  Active
                </div>
              </div>
            </div>

            {/* Navigation heading */}
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="text-[10px] font-black uppercase tracking-[1.7px] text-[#91A3B8]">
                Workspace
              </p>
              <span className="rounded-full bg-[#EEF5FC] px-2.5 py-1 text-[9px] font-bold text-[#6C8EB2]">
                {navItems.length} sections
              </span>
            </div>

            {/* Navigation links */}
            <nav className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {navItems.map((item) => {
                const Icon = item.icon

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-2xl border px-3 py-3 transition-all duration-200 ${
                        isActive
                          ? 'border-[#CFE3F8] bg-gradient-to-r from-[#EAF4FF] to-[#F5F9FF] shadow-sm'
                          : 'border-[#EDF2F8] bg-white hover:border-[#D7E8F9] hover:bg-[#F7FAFE]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          isActive
                            ? 'bg-gradient-to-br from-[#347CC3] to-[#2463A4] text-white shadow-md shadow-blue-200'
                            : 'bg-[#EFF6FD] text-[#5386B8] group-hover:bg-[#E3F0FF]'
                        }`}>
                          <Icon size={18} strokeWidth={2.1} />
                        </span>

                        <span className={`flex-1 text-[13px] font-bold ${
                          isActive ? 'text-[#2868A8]' : 'text-[#637991]'
                        }`}>
                          {item.label}
                        </span>

                        <ChevronRight
                          size={16}
                          className={`transition-all duration-200 group-hover:translate-x-0.5 ${
                            isActive ? 'text-[#4389CA]' : 'text-[#B3C2D2]'
                          }`}
                        />
                      </>
                    )}
                  </NavLink>
                )
              })}
            </nav>

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-rose-100 bg-gradient-to-r from-rose-50 to-white px-4 py-3.5 text-sm font-extrabold text-rose-600 shadow-sm transition-all duration-200 hover:border-rose-200 hover:from-rose-100 hover:to-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut size={17} />
              {loggingOut ? 'Logging out...' : 'Logout'}
              {!loggingOut && <ArrowUpRight size={14} className="opacity-60" />}
            </button>

            <div className="mt-5 flex items-center justify-center gap-1.5">
              <Sparkles size={11} className="text-[#478DD2]" />
              <span className="text-[9px] font-bold uppercase tracking-[1.8px] text-[#A0B0C2]">
                Smart Expense Tracker
              </span>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes navbarDropdownIn {
          from {
            opacity: 0;
            transform: translateY(-9px) scale(0.99);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .navbar-dropdown {
          transform-origin: top center;
          animation: navbarDropdownIn 220ms ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .navbar-dropdown {
            animation: none;
          }
        }
      `}</style>
    </header>
  )
}
