
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  ReceiptText,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Clock3,
  Sparkles,
  ArrowRight,
  CalendarCheck,
  CircleDollarSign,
  ChartNoAxesCombined,
  ShieldCheck,
  History,
} from 'lucide-react'

import { supabase } from '../lib/supabase'
import { useAuth } from '../context/useAuth'

const currency = (amount = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)

const dateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatDate = (value) => {
  if (!value) return '—'

  const date = new Date(`${value}T00:00:00`)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const getAmount = (transaction) => Number(transaction.amount) || 0

export default function MonthlyHistory() {
  const { user } = useAuth()
  const userId = user?.id

  const [transactions, setTransactions] = useState([])
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const selectedYear = selectedMonth.getFullYear()
  const selectedMonthIndex = selectedMonth.getMonth()

  const monthStart = dateKey(
    new Date(selectedYear, selectedMonthIndex, 1),
  )

  const nextMonthStart = dateKey(
    new Date(selectedYear, selectedMonthIndex + 1, 1),
  )

  const monthLabel = selectedMonth.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })

  // Fetch transactions
  const fetchTransactions = useCallback(async () => {
    if (!userId) {
      setTransactions([])
      setLoading(false)
      setRefreshing(false)
      return
    }

    try {
      const { data, error: fetchError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('transaction_date', { ascending: false })

      if (fetchError) throw fetchError

      setTransactions(data || [])
      setError('')
    } catch (err) {
      console.error('Monthly history fetch error:', err)
      setError(err.message || 'Unable to load monthly history.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [userId])

  // Initial loading and user changes
  useEffect(() => {
    if (!userId) return

    let active = true

    const loadTransactions = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', userId)
          .order('transaction_date', { ascending: false })

        if (fetchError) throw fetchError

        if (active) {
          setTransactions(data || [])
          setError('')
        }
      } catch (err) {
        console.error('Monthly history fetch error:', err)

        if (active) {
          setError(err.message || 'Unable to load monthly history.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadTransactions()

    return () => {
      active = false
    }
  }, [userId])

  // Manual refresh
  const handleRefresh = async () => {
    if (!userId || refreshing) return

    setRefreshing(true)
    setError('')

    await fetchTransactions()
  }

  const monthTransactions = useMemo(() => {
    return transactions
      .filter((transaction) => {
        const date = transaction.transaction_date
        return date >= monthStart && date < nextMonthStart
      })
      .sort((a, b) =>
        String(b.transaction_date).localeCompare(
          String(a.transaction_date),
        ),
      )
  }, [transactions, monthStart, nextMonthStart])

  // Opening balance = all previous income - expenses
  const openingBalance = useMemo(() => {
    return transactions.reduce((total, transaction) => {
      if (
        !transaction.transaction_date ||
        transaction.transaction_date >= monthStart
      ) {
        return total
      }

      const amount = getAmount(transaction)

      return total + (
        transaction.type === 'income' ? amount : -amount
      )
    }, 0)
  }, [transactions, monthStart])

  const monthlyIncome = useMemo(
    () =>
      monthTransactions
        .filter((transaction) => transaction.type === 'income')
        .reduce((total, transaction) => total + getAmount(transaction), 0),
    [monthTransactions],
  )

  const monthlyExpenses = useMemo(
    () =>
      monthTransactions
        .filter((transaction) => transaction.type === 'expense')
        .reduce((total, transaction) => total + getAmount(transaction), 0),
    [monthTransactions],
  )

  const monthlySavings = monthlyIncome - monthlyExpenses
  const closingBalance = openingBalance + monthlySavings

  const changeMonth = (offset) => {
    setSelectedMonth((previous) =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + offset,
        1,
      ),
    )
  }

  const today = new Date()
  const currentMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    1,
  )

  const isCurrentMonth =
    selectedYear === today.getFullYear() &&
    selectedMonthIndex === today.getMonth()

  const isFutureMonth = selectedMonth > currentMonth

  const savingsRate =
    monthlyIncome > 0
      ? (monthlySavings / monthlyIncome) * 100
      : 0

  return (
    <main className="min-h-screen overflow-hidden bg-[#F5F8FD] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <style>{`
        @keyframes historyEnter {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes historyGlow {
          0%, 100% {
            opacity: .35;
            transform: scale(1);
          }
          50% {
            opacity: .65;
            transform: scale(1.08);
          }
        }

        .history-enter {
          animation: historyEnter .55s ease-out both;
        }

        .history-glow {
          animation: historyGlow 7s ease-in-out infinite;
        }

        .history-delay-1 { animation-delay: 80ms; }
        .history-delay-2 { animation-delay: 150ms; }
        .history-delay-3 { animation-delay: 220ms; }
        .history-delay-4 { animation-delay: 290ms; }

        @media (prefers-reduced-motion: reduce) {
          .history-enter,
          .history-glow {
            animation: none;
          }
        }
      `}</style>

      <div className="mx-auto max-w-[1450px] space-y-7">

        {/* Page heading */}
        <section className="history-enter flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#D9E9FA] bg-white px-3 py-1.5 shadow-sm">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#EAF4FF] text-[#347BC5]">
                <History size={13} />
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#477AAE]">
                Financial records
              </span>
              <span className="h-1 w-1 rounded-full bg-[#79A9D7]" />
              <span className="text-[10px] font-semibold text-[#91A3B8]">
                Monthly overview
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-[-1.2px] text-[#183B60] sm:text-4xl">
              Monthly History
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#7D91A9]">
              Your financial journey, organized month by month.
              Review your income, spending and carried-forward balance.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || !userId}
            className="group inline-flex min-h-11 items-center justify-center gap-2.5 self-start rounded-xl border border-[#DCE8F5] bg-white px-4 py-2.5 text-sm font-bold text-[#42678E] shadow-[0_3px_12px_rgba(40,78,120,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BBD6F1] hover:bg-[#F8FBFF] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 lg:self-auto"
          >
            <RefreshCw
              size={16}
              className={`text-[#4388CC] transition-transform ${
                refreshing ? 'animate-spin' : 'group-hover:rotate-45'
              }`}
            />
            {refreshing ? 'Refreshing...' : 'Refresh records'}
          </button>
        </section>

        {/* Month selector */}
        <section className="history-enter history-delay-1 relative overflow-hidden rounded-[22px] border border-[#DFEAF6] bg-white p-4 shadow-[0_5px_22px_rgba(34,75,120,0.045)] sm:p-5">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EAF4FF] to-[#DCEBFC] text-[#347BC5] shadow-inner">
                <CalendarDays size={22} />
              </div>

              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[1.6px] text-[#98A9BC]">
                  Selected reporting period
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-black tracking-tight text-[#1D4269] sm:text-2xl">
                    {monthLabel}
                  </h2>

                  {isCurrentMonth && (
                    <span className="rounded-full border border-[#CDE4FA] bg-[#EDF6FF] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-[#347BC5]">
                      Current month
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DFEAF6] bg-white text-[#52789E] transition hover:border-[#BBD7F3] hover:bg-[#F1F7FF] hover:text-[#286DB4]"
              >
                <ChevronLeft size={20} />
              </button>

              <button
                type="button"
                onClick={() => setSelectedMonth(currentMonth)}
                disabled={isCurrentMonth}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#DCE8F5] bg-[#F7FAFE] px-4 text-xs font-extrabold text-[#42678E] transition hover:border-[#BDD8F4] hover:bg-[#EDF5FF] disabled:cursor-default disabled:opacity-60 sm:flex-none sm:text-sm"
              >
                <CalendarCheck size={15} className="text-[#4388CC]" />
                This month
              </button>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                disabled={isFutureMonth}
                aria-label="Next month"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DFEAF6] bg-white text-[#52789E] transition hover:border-[#BBD7F3] hover:bg-[#F1F7FF] hover:text-[#286DB4] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
            <p className="text-sm font-medium text-rose-700">
              {error}
            </p>

            <button
              type="button"
              onClick={handleRefresh}
              className="shrink-0 text-sm font-extrabold text-rose-700 underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="space-y-5">
            <div className="h-[260px] animate-pulse rounded-[26px] bg-gradient-to-r from-[#DFEAF6] via-white to-[#DFEAF6]" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-36 animate-pulse rounded-2xl border border-[#E5EDF6] bg-white"
                />
              ))}
            </div>

            <div className="h-80 animate-pulse rounded-2xl border border-[#E5EDF6] bg-white" />
          </div>
        ) : (
          <>
            {/* Balance hero */}
            <section className="history-enter history-delay-1 relative isolate overflow-hidden rounded-[26px] bg-gradient-to-br from-[#173D66] via-[#245C93] to-[#367FC3] p-6 text-white shadow-[0_18px_45px_rgba(37,91,145,0.20)] sm:p-8 lg:p-9">
              <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div className="absolute -right-20 -top-36 h-[370px] w-[370px] rounded-full border border-white/[0.08]" />
                <div className="absolute -right-5 -top-24 h-[260px] w-[260px] rounded-full border border-white/[0.10]" />
                <div className="absolute -bottom-40 left-[35%] h-[350px] w-[350px] rounded-full bg-[#6DB5F4]/15 blur-[75px]" />
                <div className="history-glow absolute right-[18%] top-5 h-40 w-40 rounded-full bg-[#8DC9FF]/15 blur-[65px]" />
                <div className="absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/[0.08]" />
              </div>

              <div className="relative grid gap-9 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-md">
                    <Sparkles size={13} className="text-[#B9DEFF]" />
                    <span className="text-[10px] font-extrabold uppercase tracking-[1.5px] text-blue-100">
                      Monthly financial position
                    </span>
                  </div>

                  <p className="mt-6 text-sm font-semibold text-blue-100/90">
                    Closing Balance
                  </p>

                  <h2 className="mt-2 break-words text-4xl font-black tracking-[-1.8px] sm:text-5xl lg:text-[52px]">
                    {currency(closingBalance)}
                  </h2>

                  <p className="mt-3 max-w-lg text-xs leading-6 text-blue-100/75 sm:text-sm">
                    Your calculated balance at the end of {monthLabel},
                    based on your opening balance and recorded monthly activity.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-[10px] font-bold text-white/90">
                      <ShieldCheck size={13} className="text-[#B7E5D1]" />
                      Calculated from transactions
                    </span>

                    <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-[10px] font-bold text-white/80">
                      {monthTransactions.length} records
                    </span>
                  </div>
                </div>

                <div className="relative rounded-[22px] border border-white/15 bg-white/[0.10] p-5 shadow-lg backdrop-blur-xl sm:p-6">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-extrabold uppercase tracking-[1.5px] text-blue-100/80">
                      Balance breakdown
                    </p>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                      <Wallet size={17} />
                    </div>
                  </div>

                  <div className="mt-5 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-blue-100/75">
                          Opening balance
                        </p>

                        <p className="mt-1 text-xl font-extrabold">
                          {currency(openingBalance)}
                        </p>
                      </div>

                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-blue-100">
                        <Wallet size={18} />
                      </div>
                    </div>

                    <div className="h-px bg-white/15" />

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-blue-100/75">
                          Monthly net savings
                        </p>

                        <p className={`mt-1 text-xl font-extrabold ${
                          monthlySavings >= 0 ? 'text-[#B7F0D4]' : 'text-[#FFD0D0]'
                        }`}>
                          {monthlySavings >= 0 ? '+' : ''}
                          {currency(monthlySavings)}
                        </p>
                      </div>

                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                        <PiggyBank size={19} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl border border-white/10 bg-black/[0.10] p-3">
                    <p className="text-[10px] font-medium text-blue-100/75">
                      Balance formula
                    </p>

                    <p className="mt-1 text-xs font-bold text-white">
                      Opening balance + net savings
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Summary cards */}
            <section className="history-enter history-delay-2">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black tracking-tight text-[#1B426A]">
                    Financial overview
                  </h2>

                  <p className="mt-1 text-xs text-[#8A9DB3]">
                    Your key numbers for {monthLabel}
                  </p>
                </div>

                <span className="hidden items-center gap-1.5 rounded-full border border-[#DFEAF6] bg-white px-3 py-1.5 text-[10px] font-bold text-[#8297AE] sm:inline-flex">
                  <ChartNoAxesCombined size={13} className="text-[#4388CC]" />
                  Monthly report
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                  title="Opening Balance"
                  amount={openingBalance}
                  icon={Wallet}
                  color="blue"
                  description="Carried forward from earlier months"
                  index={1}
                />

                <SummaryCard
                  title="Monthly Income"
                  amount={monthlyIncome}
                  icon={TrendingUp}
                  color="emerald"
                  description="Total income recorded this month"
                  index={2}
                />

                <SummaryCard
                  title="Monthly Expenses"
                  amount={monthlyExpenses}
                  icon={TrendingDown}
                  color="rose"
                  description="Total expenses recorded this month"
                  index={3}
                />

                <SummaryCard
                  title="Closing Balance"
                  amount={closingBalance}
                  icon={PiggyBank}
                  color="violet"
                  description="Opening balance plus net savings"
                  index={4}
                />
              </div>
            </section>

            {/* Transactions */}
            <section className="history-enter history-delay-3 overflow-hidden rounded-[24px] border border-[#DFE9F4] bg-white shadow-[0_7px_28px_rgba(34,75,120,0.05)]">
              <div className="flex flex-col justify-between gap-4 border-b border-[#EDF2F8] p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#EAF4FF] to-[#DDEBFA] text-[#347BC5]">
                    <ReceiptText size={20} />
                  </div>

                  <div>
                    <h2 className="text-lg font-black tracking-tight text-[#1B426A]">
                      Monthly transactions
                    </h2>

                    <p className="mt-1 text-xs text-[#8A9DB3]">
                      {monthTransactions.length} transaction(s) in {monthLabel}
                    </p>
                  </div>
                </div>

                <Link
                  to="/transactions"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9E9FA] bg-[#F0F7FF] px-4 py-2.5 text-xs font-extrabold text-[#347BC5] transition hover:-translate-y-0.5 hover:border-[#B7D5F3] hover:bg-[#E5F1FF] hover:shadow-sm"
                >
                  Manage transactions
                  <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>

              {monthTransactions.length === 0 ? (
                <div className="px-5 py-16 text-center sm:py-20">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] border border-[#E2EDF8] bg-gradient-to-br from-[#F0F7FF] to-[#E5F0FC] text-[#6D9BC8] shadow-sm">
                    <ReceiptText size={27} />
                  </div>

                  <h3 className="mt-5 text-lg font-black text-[#264B70]">
                    No transactions found
                  </h3>

                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#91A2B6]">
                    There are no transactions recorded for {monthLabel}.
                    Select another month or add a transaction.
                  </p>

                  <Link
                    to="/transactions"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#347CC3] to-[#2869AC] px-5 py-3 text-sm font-extrabold text-white shadow-[0_7px_18px_rgba(52,124,195,0.22)] transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    View transactions
                    <ArrowRight size={16} />
                  </Link>
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[700px] text-left">
                      <thead>
                        <tr className="bg-[#F7FAFE] text-[10px] uppercase tracking-[1.2px] text-[#8A9DB3]">
                          <th className="px-6 py-4 font-extrabold">Transaction</th>
                          <th className="px-5 py-4 font-extrabold">Category</th>
                          <th className="px-5 py-4 font-extrabold">Date</th>
                          <th className="px-5 py-4 text-right font-extrabold">Amount</th>
                          <th className="px-6 py-4 text-center font-extrabold">Type</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#EDF2F8]">
                        {monthTransactions.map((transaction) => {
                          const isIncome = transaction.type === 'income'

                          return (
                            <tr
                              key={transaction.id}
                              className="group transition-colors duration-200 hover:bg-[#F8FBFF]"
                            >
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                    isIncome
                                      ? 'bg-[#EAF8F1] text-[#23966A]'
                                      : 'bg-[#FFF0F0] text-[#D65E68]'
                                  }`}>
                                    {isIncome
                                      ? <ArrowDownRight size={18} />
                                      : <ArrowUpRight size={18} />
                                    }
                                  </div>

                                  <div className="min-w-0">
                                    <p className="max-w-[230px] truncate text-sm font-extrabold text-[#315575]">
                                      {transaction.title || 'Untitled transaction'}
                                    </p>

                                    {transaction.notes && (
                                      <p className="mt-1 max-w-[230px] truncate text-[11px] text-[#9AAABD]">
                                        {transaction.notes}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>

                              <td className="px-5 py-4">
                                <span className="inline-flex rounded-lg border border-[#E7EEF6] bg-[#F7FAFD] px-2.5 py-1.5 text-[11px] font-bold text-[#6D8299]">
                                  {transaction.category || 'Other'}
                                </span>
                              </td>

                              <td className="whitespace-nowrap px-5 py-4 text-xs font-semibold text-[#8497AC]">
                                {formatDate(transaction.transaction_date)}
                              </td>

                              <td className={`whitespace-nowrap px-5 py-4 text-right text-sm font-black ${
                                isIncome ? 'text-[#20966A]' : 'text-[#D65C68]'
                              }`}>
                                {isIncome ? '+' : '-'}
                                {currency(getAmount(transaction))}
                              </td>

                              <td className="px-6 py-4 text-center">
                                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-extrabold ${
                                  isIncome
                                    ? 'border border-[#D4F0E2] bg-[#EFFAF4] text-[#25865F]'
                                    : 'border border-[#F8DEDF] bg-[#FFF4F4] text-[#C65C65]'
                                }`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${
                                    isIncome ? 'bg-[#32AD79]' : 'bg-[#DF727A]'
                                  }`} />
                                  {isIncome ? 'Income' : 'Expense'}
                                </span>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile transaction cards */}
                  <div className="space-y-3 p-4 md:hidden">
                    {monthTransactions.map((transaction) => {
                      const isIncome = transaction.type === 'income'

                      return (
                        <div
                          key={transaction.id}
                          className="rounded-2xl border border-[#E7EEF6] bg-gradient-to-br from-white to-[#F9FBFE] p-4 transition hover:border-[#D3E5F7]"
                        >
                          <div className="flex items-start gap-3">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                              isIncome
                                ? 'bg-[#EAF8F1] text-[#23966A]'
                                : 'bg-[#FFF0F0] text-[#D65E68]'
                            }`}>
                              {isIncome
                                ? <ArrowDownRight size={19} />
                                : <ArrowUpRight size={19} />
                              }
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-extrabold text-[#315575]">
                                {transaction.title || 'Untitled transaction'}
                              </p>

                              <p className="mt-1 text-[11px] text-[#92A3B7]">
                                {formatDate(transaction.transaction_date)}
                              </p>

                              {transaction.notes && (
                                <p className="mt-1 truncate text-[11px] text-[#9AAABD]">
                                  {transaction.notes}
                                </p>
                              )}
                            </div>

                            <p className={`shrink-0 text-sm font-black ${
                              isIncome ? 'text-[#20966A]' : 'text-[#D65C68]'
                            }`}>
                              {isIncome ? '+' : '-'}
                              {currency(getAmount(transaction))}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EDF2F8] pt-3">
                            <span className="rounded-lg bg-[#F0F5FA] px-2.5 py-1.5 text-[10px] font-bold text-[#70869E]">
                              {transaction.category || 'Other'}
                            </span>

                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                              isIncome
                                ? 'bg-[#EFFAF4] text-[#25865F]'
                                : 'bg-[#FFF4F4] text-[#C65C65]'
                            }`}>
                              {isIncome ? 'Income' : 'Expense'}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>

            {/* Monthly insights */}
            <section className="history-enter history-delay-4 grid gap-4 lg:grid-cols-2">
              <div className="rounded-[22px] border border-[#DDEAF7] bg-gradient-to-br from-white to-[#F0F7FF] p-5 shadow-[0_5px_20px_rgba(34,75,120,0.04)] sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E0EFFF] text-[#347BC5]">
                    <CircleDollarSign size={21} />
                  </div>

                  <div>
                    <h3 className="text-sm font-black text-[#244C73]">
                      Monthly savings position
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-[#8499B0]">
                      The difference between income and expenses for the selected month.
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A7BB]">
                      Net savings
                    </p>

                    <p className={`mt-1 text-2xl font-black tracking-tight ${
                      monthlySavings >= 0 ? 'text-[#23966A]' : 'text-[#D65C68]'
                    }`}>
                      {monthlySavings >= 0 ? '+' : ''}
                      {currency(monthlySavings)}
                    </p>
                  </div>

                  <div className={`rounded-xl px-3 py-2 text-xs font-extrabold ${
                    monthlySavings >= 0
                      ? 'bg-[#E8F7EF] text-[#25865F]'
                      : 'bg-[#FFF0F0] text-[#C65C65]'
                  }`}>
                    {monthlySavings >= 0 ? 'Positive savings' : 'Net deficit'}
                  </div>
                </div>

                {monthlyIncome > 0 && (
                  <div className="mt-5">
                    <div className="mb-2 flex justify-between text-[10px] font-bold text-[#8499B0]">
                      <span>Savings rate</span>
                      <span>{savingsRate.toFixed(1)}%</span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#DFEAF5]">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          monthlySavings >= 0
                            ? 'bg-gradient-to-r from-[#36B17B] to-[#65C99A]'
                            : 'bg-[#DC747C]'
                        }`}
                        style={{
                          width: `${Math.min(Math.max(savingsRate, 0), 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-[22px] border border-[#E2EAF4] bg-white p-5 shadow-[0_5px_20px_rgba(34,75,120,0.04)] sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0F3FA] text-[#617DA3]">
                    <Clock3 size={21} />
                  </div>

                  <div>
                    <h3 className="text-sm font-black text-[#244C73]">
                      How your balance works
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-[#8499B0]">
                      Your balance carries forward automatically between months.
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  <FormulaRow
                    number="01"
                    label="Opening balance"
                    description="All net transactions before this month"
                  />

                  <FormulaRow
                    number="02"
                    label="Monthly net savings"
                    description="Monthly income minus monthly expenses"
                  />

                  <FormulaRow
                    number="03"
                    label="Closing balance"
                    description="Opening balance plus monthly net savings"
                    last
                  />
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  )
}

function SummaryCard({
  title,
  amount,
  icon: Icon,
  color,
  description,
  index,
}) {
  const styles = {
    blue: {
      icon: 'bg-[#EAF3FF] text-[#347BC5]',
      glow: 'bg-[#8DBEF0]/20',
      accent: 'bg-[#4388CC]',
    },
    emerald: {
      icon: 'bg-[#E9F8F0] text-[#26986B]',
      glow: 'bg-[#83D7AE]/20',
      accent: 'bg-[#32AC7A]',
    },
    rose: {
      icon: 'bg-[#FFF0F0] text-[#D65F69]',
      glow: 'bg-[#F5A9AD]/20',
      accent: 'bg-[#DF747C]',
    },
    violet: {
      icon: 'bg-[#F0EDFF] text-[#7869C5]',
      glow: 'bg-[#B6A8F0]/20',
      accent: 'bg-[#8879D2]',
    },
  }

  const style = styles[color]

  return (
    <div
      className={`history-enter history-delay-${index} group relative overflow-hidden rounded-[20px] border border-[#E0EAF5] bg-white p-5 shadow-[0_4px_18px_rgba(34,75,120,0.035)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C9DDF2] hover:shadow-[0_12px_28px_rgba(34,75,120,0.09)]`}
    >
      <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full ${style.glow} opacity-60 blur-2xl transition group-hover:opacity-100`} />

      <div className="relative flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-[#8295AA]">
          {title}
        </p>

        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${style.icon} transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3`}>
          <Icon size={20} strokeWidth={2.1} />
        </div>
      </div>

      <div className="relative mt-5">
        <p className="break-words text-[25px] font-black tracking-[-0.9px] text-[#1D4269] sm:text-[27px]">
          {currency(amount)}
        </p>

        <p className="mt-2 text-[10px] font-medium leading-5 text-[#9AAABD]">
          {description}
        </p>
      </div>

      <div className={`absolute bottom-0 left-5 right-5 h-[3px] origin-left scale-x-0 rounded-full ${style.accent} transition-transform duration-300 group-hover:scale-x-100`} />
    </div>
  )
}

function FormulaRow({ number, label, description, last }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F0F6FC] text-[10px] font-black text-[#5284B5]">
        {number}
      </div>

      <div className={`min-w-0 flex-1 ${last ? '' : 'border-b border-[#EDF2F7] pb-3'}`}>
        <p className="text-xs font-extrabold text-[#426483]">
          {label}
        </p>

        <p className="mt-0.5 text-[10px] text-[#9AAABD]">
          {description}
        </p>
      </div>
    </div>
  )
}
