
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  X,
  ArrowUpRight,
  ArrowDownRight,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  CalendarDays,
  ChevronRight,
  CircleDollarSign,
  PiggyBank,
  Target,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Lightbulb,
  Activity,
  Sparkles,
  Clock3,
  WalletCards,
  MoveUpRight,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/useAuth'

const currency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)

const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const transactionCategories = [
  'Food',
  'Shopping',
  'Transport',
  'Bills',
  'Entertainment',
  'Health',
  'Education',
  'Salary',
  'Freelance',
  'Other',
]

const getInitialTransactionForm = () => ({
  title: '',
  amount: '',
  type: 'expense',
  category: 'Food',
  transaction_date: getLocalDateKey(),
  notes: '',
})

const formatDate = (value) => {
  if (!value) return 'Date unavailable'

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const getAmount = (item) => Number(item.amount) || 0

const quickActions = [
  {
    title: 'Transactions',
    subtitle: 'Review every entry',
    icon: ReceiptText,
    path: '/transactions',
    color: 'blue',
  },
  {
    title: 'Budgets',
    subtitle: 'Keep spending on track',
    icon: Target,
    path: '/budgets',
    color: 'violet',
  },
  {
    title: 'Analytics',
    subtitle: 'Understand your habits',
    icon: BarChart3,
    path: '/analytics',
    color: 'emerald',
  },
  {
    title: 'Savings Goals',
    subtitle: 'Make progress count',
    icon: PiggyBank,
    path: '/savings-goals',
    color: 'amber',
  },
  {
    title: 'Monthly History',
    subtitle: 'Explore previous months',
    icon: CalendarDays,
    path: '/monthly-history',
    color: 'indigo',
  },
]

const categoryColors = [
  '#3985E8',
  '#9572E8',
  '#24B58C',
  '#F0AD45',
  '#EA7188',
]

export default function Dashboard() {
  const { user } = useAuth()

  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false)
  const [transactionForm, setTransactionForm] = useState(getInitialTransactionForm)
  const [savingTransaction, setSavingTransaction] = useState(false)
  const [transactionModalError, setTransactionModalError] = useState('')
  const [transactionNotice, setTransactionNotice] = useState('')

  const today = new Date()
  const todayKey = getLocalDateKey(today)
  const currentYear = today.getFullYear()
  const currentMonth = today.getMonth()

  const monthStart = getLocalDateKey(
    new Date(currentYear, currentMonth, 1),
  )

  const nextMonthStart = getLocalDateKey(
    new Date(currentYear, currentMonth + 1, 1),
  )

  const previousMonthStart = getLocalDateKey(
    new Date(currentYear, currentMonth - 1, 1),
  )

  const firstName =
    user?.user_metadata?.full_name?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'there'

  const displayName = firstName
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase()
    .replace(/^./, (char) => char.toUpperCase())

  const greeting =
    today.getHours() < 12
      ? 'Good morning'
      : today.getHours() < 17
        ? 'Good afternoon'
        : 'Good evening'

  const monthName = today.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })

  const fullDate = today.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  useEffect(() => {
    let active = true

    async function loadTransactions() {
      if (!user?.id) {
        setTransactions([])
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const { data, error: fetchError } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', user.id)
          .order('transaction_date', { ascending: false })

        if (!active) return
        if (fetchError) throw fetchError

        setTransactions(data || [])
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load transactions.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadTransactions()

    return () => {
      active = false
    }
  }, [user])

  function openTransactionModal() {
    setTransactionForm(getInitialTransactionForm())
    setTransactionModalError('')
    setIsTransactionModalOpen(true)
  }

  function closeTransactionModal() {
    if (savingTransaction) return

    setIsTransactionModalOpen(false)
    setTransactionModalError('')
  }

  function handleTransactionFormChange(event) {
    const { name, value } = event.target

    setTransactionForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleAddTransaction(event) {
    event.preventDefault()

    if (!user?.id) {
      setTransactionModalError('Please sign in to add a transaction.')
      return
    }

    if (!transactionForm.title.trim()) {
      setTransactionModalError('Please enter a transaction title.')
      return
    }

    const amount = Number(transactionForm.amount)

    if (
      !transactionForm.amount ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setTransactionModalError('Please enter a valid amount.')
      return
    }

    if (!transactionForm.transaction_date) {
      setTransactionModalError('Please select a transaction date.')
      return
    }

    setSavingTransaction(true)
    setTransactionModalError('')

    const transactionData = {
      title: transactionForm.title.trim(),
      amount,
      type: transactionForm.type,
      category: transactionForm.category,
      transaction_date: transactionForm.transaction_date,
      notes: transactionForm.notes.trim() || null,
      user_id: user.id,
    }

    try {
      const { data, error: insertError } = await supabase
        .from('transactions')
        .insert([transactionData])
        .select()
        .single()

      if (insertError) throw insertError

      setTransactions((previous) =>
        [data, ...previous].sort((a, b) =>
          String(b.transaction_date || '').localeCompare(
            String(a.transaction_date || ''),
          ),
        ),
      )

      setIsTransactionModalOpen(false)
      setTransactionForm(getInitialTransactionForm())
      setTransactionNotice('Transaction added successfully.')

      window.setTimeout(() => setTransactionNotice(''), 3500)
    } catch (err) {
      setTransactionModalError(
        err.message || 'Unable to save transaction. Please try again.',
      )
    } finally {
      setSavingTransaction(false)
    }
  }

  async function handleRefresh() {
    if (!user?.id || refreshing) return

    setRefreshing(true)
    setError('')

    try {
      const { data, error: fetchError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('transaction_date', { ascending: false })

      if (fetchError) throw fetchError

      setTransactions(data || [])
    } catch (err) {
      setError(err.message || 'Unable to refresh dashboard.')
    } finally {
      setRefreshing(false)
    }
  }

  // Current calendar month's transactions, including future-dated entries.
  const currentMonthTransactions = transactions.filter((item) => {
    const date = item.transaction_date
    return date && date >= monthStart && date < nextMonthStart
  })

  const previousMonthTransactions = transactions.filter((item) => {
    const date = item.transaction_date
    return date && date >= previousMonthStart && date < monthStart
  })

  // Carry-forward balance excludes transactions dated after today.
  const balance = transactions
    .filter((item) => item.transaction_date && item.transaction_date <= todayKey)
    .reduce((total, item) => {
      const amount = getAmount(item)
      return total + (item.type === 'income' ? amount : -amount)
    }, 0)

  const monthlyIncome = currentMonthTransactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + getAmount(item), 0)

  const monthlyExpenses = currentMonthTransactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + getAmount(item), 0)

  const previousMonthExpenses = previousMonthTransactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + getAmount(item), 0)

  const savings = monthlyIncome - monthlyExpenses

  const savingsRate =
    monthlyIncome > 0 ? (savings / monthlyIncome) * 100 : null

  const spendingChange =
    previousMonthExpenses > 0
      ? ((monthlyExpenses - previousMonthExpenses) /
          previousMonthExpenses) *
        100
      : null

  const spendingAlert =
    spendingChange !== null && spendingChange > 20

  const expensesRecordedSoFar = currentMonthTransactions
    .filter(
      (item) =>
        item.type === 'expense' &&
        item.transaction_date <= todayKey,
    )
    .reduce((sum, item) => sum + getAmount(item), 0)

  const daysInMonth = new Date(
    currentYear,
    currentMonth + 1,
    0,
  ).getDate()

  const forecastExpenses =
    today.getDate() > 0
      ? (expensesRecordedSoFar / today.getDate()) * daysInMonth
      : 0

  const categorySpending = currentMonthTransactions
    .filter((item) => item.type === 'expense')
    .reduce((result, item) => {
      const category = item.category || 'Uncategorized'
      result[category] = (result[category] || 0) + getAmount(item)
      return result
    }, {})

  const allCategoryData = Object.entries(categorySpending)
    .sort((a, b) => b[1] - a[1])

  const categoryData = allCategoryData.slice(0, 5)
  const topCategory = categoryData[0]

  const totalCategorySpending = allCategoryData.reduce(
    (sum, item) => sum + item[1],
    0,
  )

  const trendData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(currentYear, currentMonth - 5 + index, 1)
    const start = getLocalDateKey(date)
    const end = getLocalDateKey(
      new Date(date.getFullYear(), date.getMonth() + 1, 1),
    )

    const records = transactions.filter(
      (item) =>
        item.transaction_date &&
        item.transaction_date >= start &&
        item.transaction_date < end,
    )

    return {
      month: date.toLocaleDateString('en-IN', { month: 'short' }),
      income: records
        .filter((item) => item.type === 'income')
        .reduce((sum, item) => sum + getAmount(item), 0),
      expenses: records
        .filter((item) => item.type === 'expense')
        .reduce((sum, item) => sum + getAmount(item), 0),
    }
  })

  const hasTrendData = trendData.some(
    (item) => item.income > 0 || item.expenses > 0,
  )

  const recentTransactions = [...currentMonthTransactions]
    .sort((a, b) =>
      String(b.transaction_date || '').localeCompare(
        String(a.transaction_date || ''),
      ),
    )
    .slice(0, 6)

  const incomeExpenseRatio =
    monthlyIncome + monthlyExpenses > 0
      ? (monthlyIncome / (monthlyIncome + monthlyExpenses)) * 100
      : 50

  return (
    <main className="finance-dashboard min-h-screen bg-[#F3F8FF] text-[#172B43]">
      <style>{`
        @keyframes fd-enter {
          from { opacity: 0; transform: translateY(22px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fd-soft-in {
          from { opacity: 0; transform: scale(.975); }
          to { opacity: 1; transform: scale(1); }
        }

        @keyframes fd-progress {
          from { width: 0; }
        }

        @keyframes fd-orbit {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes fd-button-glow {
          0%, 100% { box-shadow: 0 9px 22px rgba(48, 112, 220, .22); }
          50% { box-shadow: 0 13px 30px rgba(48, 112, 220, .34); }
        }

        .fd-enter {
          animation: fd-enter .65s cubic-bezier(.2,.7,.2,1) both;
        }

        .fd-soft-in {
          animation: fd-soft-in .5s ease both;
        }

        .fd-delay-1 { animation-delay: .08s; }
        .fd-delay-2 { animation-delay: .16s; }
        .fd-delay-3 { animation-delay: .24s; }
        .fd-delay-4 { animation-delay: .32s; }
        .fd-delay-5 { animation-delay: .4s; }

        .fd-panel {
          transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease;
        }

        .fd-panel:hover {
          transform: translateY(-3px);
          box-shadow: 0 18px 42px rgba(25,65,115,.09);
          border-color: #BDD8F8;
        }

        .fd-progress {
          animation: fd-progress 1.1s cubic-bezier(.2,.7,.2,1) both;
        }

        .fd-balance-orbit {
          animation: fd-orbit 48s linear infinite;
          transform-origin: center;
        }

        .fd-input {
          width: 100%;
          border: 1px solid #D7E5F6;
          border-radius: 13px;
          background: #F7FAFF;
          padding: 12px 14px;
          color: #172B43;
          font-size: 13px;
          outline: none;
          transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
        }

        .fd-input::placeholder { color: #9AAFC6; }

        .fd-input:focus {
          border-color: #3985E8;
          background: white;
          box-shadow: 0 0 0 4px rgba(57,133,232,.13);
        }

        .fd-backdrop {
          animation: fd-soft-in .2s ease both;
        }

        .fd-modal {
          animation: fd-soft-in .25s cubic-bezier(.2,.7,.2,1) both;
        }

        .fd-primary-button {
          background: linear-gradient(115deg, #438FF0 0%, #2876DF 52%, #1D60C5 100%);
          box-shadow: 0 10px 24px rgba(48, 112, 220, .25);
          animation: fd-button-glow 4s ease-in-out infinite;
          transition: transform .25s ease, box-shadow .25s ease, filter .25s ease;
        }

        .fd-primary-button:hover {
          transform: translateY(-2px);
          filter: brightness(1.07);
          box-shadow: 0 15px 32px rgba(48, 112, 220, .35);
        }

        .fd-primary-button:active {
          transform: translateY(0) scale(.98);
        }

        .fd-primary-button:disabled {
          animation: none;
          opacity: .6;
          cursor: not-allowed;
          transform: none;
        }

        .fd-toolbar {
          background: linear-gradient(145deg, #FFFFFF 0%, #F7FAFF 100%);
          box-shadow: 0 12px 32px rgba(37, 83, 140, .07);
        }

        @media (max-width: 640px) {
          .fd-primary-button {
            justify-content: center;
            width: 100%;
            min-height: 48px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .finance-dashboard *,
          .finance-dashboard *::before,
          .finance-dashboard *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 sm:py-7 xl:px-9">
        {/* Header and action frame */}
        <header className="fd-enter mb-7 flex flex-col gap-5 rounded-[28px] border border-[#DCE9F9] bg-white/90 p-5 shadow-[0_12px_35px_rgba(37,83,140,.055)] backdrop-blur-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:p-7">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#6484A9]">
              <span className="h-2 w-2 rounded-full bg-[#24B58C] shadow-[0_0_0_4px_rgba(36,181,140,.12)]" />
              Personal finance workspace
            </div>

            <h1 className="text-3xl font-black tracking-[-.055em] text-[#172B43] sm:text-[38px]">
              {greeting},{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3985E8] to-[#2365C8]">
                {displayName}
              </span>
            </h1>

            <p className="mt-2 text-sm text-[#8194AB]">
              Here's your financial picture for {monthName}.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 lg:w-auto lg:min-w-[340px] lg:items-end">
            <div className="hidden items-center gap-2 text-[11px] font-semibold text-[#7188A4] lg:flex">
              <CalendarDays size={15} className="text-[#3985E8]" />
              {fullDate}
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
  {/* Refresh */}
  <button
    type="button"
    onClick={handleRefresh}
    disabled={refreshing || loading}
    aria-label="Refresh dashboard"
    title="Refresh dashboard"
    className="inline-flex h-12 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#DCE7F4] bg-white text-[#4775A9] shadow-sm transition hover:-translate-y-0.5 hover:border-[#B8D0EE] hover:bg-[#F1F7FF] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:gap-2.5 sm:px-4"
  >
    <RefreshCw
      size={25}
      className={refreshing ? 'animate-spin' : ''}
    />
    <span className="hidden text-sm font-bold sm:inline">
      {refreshing ? 'Refreshing...' : 'Refresh'}
    </span>
  </button>

  {/* New transaction */}
  <button
    type="button"
    onClick={openTransactionModal}
    className="group inline-flex min-h-12 flex-1 items-center justify-center gap-4 rounded-2xl bg-gradient-to-r from-[#3978D5] via-[#397FDF] to-[#2F69C5] px-3 py-3 text-sm font-extrabold text-white shadow-[0_12px_28px_rgba(57,120,213,.28)] ring-1 ring-white/20 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_17px_34px_rgba(57,120,213,.36)] active:translate-y-0 sm:flex-none sm:gap-2.5 sm:px-5"
  >
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/15 transition group-hover:rotate-90">
      <Plus size={20} />
    </span>
    <span className="whitespace-nowrap text-lg">Add transaction</span>
    <ArrowUpRight size={15} className="hidden opacity-75 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:block" />
  </button>
</div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="fd-soft-in mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertTriangle size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">Dashboard could not be loaded</p>
              <p className="mt-1 text-xs">{error}</p>
            </div>
          </div>
        )}

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* Main dashboard grid */}
            <section className="grid gap-5 xl:grid-cols-[1.55fr_.85fr]">
              {/* Balance feature panel */}
              <div className="fd-enter relative min-h-[350px] overflow-hidden rounded-[30px] bg-gradient-to-br from-[#24558A] via-[#286BB0] to-[#3789DC] p-6 text-white shadow-[0_22px_55px_rgba(35,100,175,.22)] sm:p-8 lg:p-10">
                <div className="pointer-events-none absolute -right-28 -top-36 h-[440px] w-[440px] rounded-full border border-white/[.13]" />
                <div className="pointer-events-none absolute -right-12 -top-20 h-[320px] w-[320px] rounded-full border border-white/[.13]" />
                <div className="fd-balance-orbit pointer-events-none absolute -right-16 bottom-[-220px] h-[420px] w-[420px] rounded-full border border-dashed border-white/[.15]" />
                <div className="pointer-events-none absolute -bottom-28 left-[35%] h-64 w-64 rounded-full bg-[#79C7FF]/30 blur-[90px]" />

                <div className="relative flex h-full flex-col justify-between gap-10">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner">
                        <Wallet size={21} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">
                          Total available balance
                        </p>
                        <p className="mt-1 text-[10px] text-blue-100/80">
                          Your carried-forward balance
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/30 bg-emerald-200/15 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.13em] text-emerald-100">
                      <ShieldCheck size={12} />
                      Balance active
                    </span>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[.2em] text-blue-100/80">
                      Current balance
                    </p>
                    <h2 className="mt-3 break-all text-[38px] font-black tracking-[-.055em] text-white sm:text-5xl lg:text-[58px]">
                      {currency(balance)}
                    </h2>
                    <p className="mt-3 max-w-md text-xs leading-6 text-blue-50/85">
                      Your balance carries forward from previous months.
                      Future-dated transactions are excluded until their date arrives.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to="/analytics"
                      className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-5 py-3 text-xs font-bold text-white shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white/25"
                    >
                      Financial analytics
                      <MoveUpRight size={14} />
                    </Link>
                  </div>
                </div>

                <div className="pointer-events-none absolute bottom-6 right-7 hidden text-right sm:block">
                  <p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/65">
                    Transactions tracked
                  </p>
                  <p className="mt-1 text-2xl font-black text-white">
                    {transactions.length.toString().padStart(2, '0')}
                  </p>
                </div>
              </div>

              {/* Monthly cashflow panel */}
              <div className="fd-enter fd-delay-1 flex flex-col rounded-[30px] border border-[#DFEAF7] bg-white p-6 shadow-[0_8px_28px_rgba(23,63,110,.045)] sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#8298B2]">
                      Monthly cash flow
                    </p>
                    <h2 className="mt-2 text-xl font-black tracking-tight text-[#172B43]">
                      {monthName}
                    </h2>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E8F3FF] text-[#3985E8]">
                    <WalletCards size={19} />
                  </div>
                </div>

                <div className="mt-7 space-y-6">
                  <CashFlowLine
                    label="Money received"
                    amount={monthlyIncome}
                    icon={TrendingUp}
                    tone="income"
                  />
                  <CashFlowLine
                    label="Money spent"
                    amount={monthlyExpenses}
                    icon={TrendingDown}
                    tone="expense"
                  />
                </div>

                <div className="mt-7 border-t border-[#EAF1F9] pt-6">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#8298B2]">
                        Net monthly savings
                      </p>
                      <p className={`mt-2 break-all text-2xl font-black tracking-tight ${savings >= 0 ? 'text-[#159B75]' : 'text-[#D9576B]'}`}>
                        {currency(savings)}
                      </p>
                    </div>

                    <div className={`rounded-xl px-3 py-2 text-[10px] font-extrabold ${savings >= 0 ? 'bg-[#E4F8F0] text-[#159B75]' : 'bg-[#FFF0F2] text-[#D9576B]'}`}>
                      {savingsRate === null ? 'No income yet' : `${savingsRate.toFixed(1)}% rate`}
                    </div>
                  </div>

                  <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-[#EFF3F8]">
                    <div
                      className="h-full rounded-full bg-[#27B58B] transition-all duration-700"
                      style={{ width: `${incomeExpenseRatio}%` }}
                    />
                    <div
                      className="h-full bg-[#F07889] transition-all duration-700"
                      style={{ width: `${100 - incomeExpenseRatio}%` }}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[9px] font-semibold text-[#91A3B8]">
                    <span>Income share</span>
                    <span>Expense share</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Four key figures */}
            <section className="fd-enter fd-delay-2 mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <OverviewTile
                label="Monthly income"
                value={currency(monthlyIncome)}
                note="Total money received"
                icon={ArrowDownRight}
                color="green"
              />
              <OverviewTile
                label="Monthly expenses"
                value={currency(monthlyExpenses)}
                note="Total money spent"
                icon={ArrowUpRight}
                color="red"
              />
              <OverviewTile
                label="Net savings"
                value={currency(savings)}
                note={savingsRate === null ? 'Record income to calculate' : `${savingsRate.toFixed(1)}% savings rate`}
                icon={PiggyBank}
                color="blue"
              />
              <OverviewTile
                label="Expense forecast"
                value={currency(forecastExpenses)}
                note="Estimated month-end spending"
                icon={CalendarDays}
                color="purple"
              />
            </section>

            {/* Performance section */}
            <section className="fd-enter fd-delay-3 mt-7 grid items-start gap-5 xl:grid-cols-[1.65fr_.8fr]">
              <div className="fd-panel min-w-0 overflow-hidden rounded-[28px] border border-[#DFEAF7] bg-white shadow-[0_8px_28px_rgba(23,63,110,.045)]">
                <div className="flex flex-wrap items-center justify-between gap-4 px-5 pb-3 pt-6 sm:px-7">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#8298B2]">
                      Your financial activity
                    </p>
                    <h2 className="mt-2 text-xl font-black tracking-tight text-[#172B43]">
                      Income vs expenses
                    </h2>
                    <p className="mt-1 text-xs text-[#91A3B8]">
                      A six-month view of your cash flow
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-[#EAF4FF] px-3 py-2 text-[10px] font-bold text-[#5E789A]">
                    <Activity size={14} className="text-[#3985E8]" />
                    6 month trend
                  </div>
                </div>

                {hasTrendData ? (
                  <>
                    <div className="mt-3 h-[280px] w-full px-1 sm:h-[340px] sm:px-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={trendData}
                          margin={{ top: 12, right: 14, left: -15, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="fdIncomeFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#3985E8" stopOpacity={0.28} />
                              <stop offset="100%" stopColor="#3985E8" stopOpacity={0.015} />
                            </linearGradient>
                            <linearGradient id="fdExpenseFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#F07889" stopOpacity={0.25} />
                              <stop offset="100%" stopColor="#F07889" stopOpacity={0.015} />
                            </linearGradient>
                          </defs>

                          <CartesianGrid
                            stroke="#EAF1F9"
                            strokeDasharray="3 6"
                            vertical={false}
                          />

                          <XAxis
                            dataKey="month"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#91A3B8', fontSize: 11 }}
                            dy={12}
                          />

                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            width={58}
                            tick={{ fill: '#91A3B8', fontSize: 10 }}
                            tickFormatter={(value) =>
                              value >= 1000
                                ? `₹${(value / 1000).toFixed(0)}k`
                                : `₹${value}`
                            }
                          />

                          <Tooltip
                            formatter={(value, name) => [
                              currency(value),
                              name === 'income' ? 'Income' : 'Expenses',
                            ]}
                            contentStyle={{
                              borderRadius: 14,
                              border: '1px solid #DCE9F8',
                              fontSize: 12,
                              boxShadow: '0 12px 30px rgba(23,43,67,.1)',
                            }}
                          />

                          <Area
                            type="monotone"
                            dataKey="income"
                            name="income"
                            stroke="#3985E8"
                            strokeWidth={3}
                            fill="url(#fdIncomeFill)"
                            activeDot={{ r: 5, fill: '#3985E8', stroke: '#fff', strokeWidth: 2 }}
                            isAnimationActive
                            animationDuration={1100}
                          />

                          <Area
                            type="monotone"
                            dataKey="expenses"
                            name="expenses"
                            stroke="#F07889"
                            strokeWidth={3}
                            fill="url(#fdExpenseFill)"
                            activeDot={{ r: 5, fill: '#F07889', stroke: '#fff', strokeWidth: 2 }}
                            isAnimationActive
                            animationDuration={1300}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EAF1F9] px-5 py-4 sm:px-7">
                      <div className="flex items-center gap-5">
                        <ChartLegend color="#3985E8" label="Income" />
                        <ChartLegend color="#F07889" label="Expenses" />
                      </div>
                      <Link
                        to="/analytics"
                        className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-[#347FE4] transition hover:text-[#1857BD]"
                      >
                        View detailed analytics
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    icon={BarChart3}
                    title="Your chart is waiting"
                    description="Add transactions to see how your income and expenses change over time."
                    onAddTransaction={openTransactionModal}
                    linkText="Add your first transaction"
                  />
                )}
              </div>

              {/* Forecast card */}
              <div className="fd-panel rounded-[28px] border border-[#DFEAF7] bg-white p-5 shadow-[0_8px_28px_rgba(23,63,110,.045)] sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#8298B2]">
                      Spending outlook
                    </p>
                    <h2 className="mt-2 text-lg font-black text-[#172B43]">
                      Monthly forecast
                    </h2>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F0EDFF] text-[#8069D8]">
                    <Activity size={19} />
                  </div>
                </div>

                <div className="mt-7 rounded-[22px] border border-[#E6EFFF] bg-gradient-to-br from-[#EDF5FF] via-[#F4F8FF] to-[#F5F2FF] p-5">
                  <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#8298B2]">
                    Estimated expenses
                  </p>
                  <p className="mt-3 break-all text-[27px] font-black tracking-tight text-[#172B43]">
                    {currency(forecastExpenses)}
                  </p>
                  <p className="mt-2 text-[10px] leading-5 text-[#8195AD]">
                    Based on your expenses recorded through today.
                  </p>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#788DA7]">
                      Recorded so far
                    </span>
                    <span className="text-xs font-extrabold text-[#172B43]">
                      {currency(expensesRecordedSoFar)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#788DA7]">
                      Days elapsed
                    </span>
                    <span className="text-xs font-extrabold text-[#172B43]">
                      {today.getDate()} / {daysInMonth}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#EDF2F8]">
                    <div
                      className="fd-progress h-full rounded-full bg-gradient-to-r from-[#8B78E8] to-[#B09AF8]"
                      style={{ width: `${(today.getDate() / daysInMonth) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E8E2FF] bg-[#F8F6FF] p-4">
                  <Lightbulb size={17} className="mt-0.5 shrink-0 text-[#8069D8]" />
                  <p className="text-[10px] leading-5 text-[#72668F]">
                    {forecastExpenses > monthlyExpenses && expensesRecordedSoFar > 0
                      ? 'Your forecast is higher than your current monthly expenses. Keep an eye on upcoming spending.'
                      : 'Keep recording your expenses to make your monthly forecast more useful.'}
                  </p>
                </div>
              </div>
            </section>

            {/* Category spending */}
            <section className="fd-enter fd-delay-4 mt-7 rounded-[28px] border border-[#DFEAF7] bg-white p-5 shadow-[0_8px_28px_rgba(23,63,110,.045)] sm:p-7">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#8298B2]">
                    Understand your spending
                  </p>
                  <h2 className="mt-2 text-xl font-black tracking-tight text-[#172B43]">
                    Where your money goes
                  </h2>
                  <p className="mt-1 text-xs text-[#91A3B8]">
                    Your top spending categories for {monthName}.
                  </p>
                </div>

                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#CFE2FA] bg-[#EFF6FF] px-4 py-2.5 text-[10px] font-extrabold text-[#347FE4] transition hover:bg-[#E3F0FF]"
                >
                  All categories
                  <MoveUpRight size={13} />
                </Link>
              </div>

              {categoryData.length > 0 ? (
                <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                  {categoryData.map(([category, amount], index) => {
                    const percentage =
                      totalCategorySpending > 0
                        ? (amount / totalCategorySpending) * 100
                        : 0

                    return (
                      <div
                        key={category}
                        className="fd-panel rounded-[20px] border border-[#E5EEF9] bg-gradient-to-br from-white to-[#F7FAFF] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: categoryColors[index] }}
                          />
                          <span className="text-[10px] font-bold text-[#91A3B8]">
                            {percentage.toFixed(1)}%
                          </span>
                        </div>

                        <p className="mt-5 truncate text-xs font-bold text-[#7489A2]">
                          {category}
                        </p>
                        <p className="mt-1 break-all text-lg font-black tracking-tight text-[#172B43]">
                          {currency(amount)}
                        </p>

                        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#E9F0F8]">
                          <div
                            className="fd-progress h-full rounded-full"
                            style={{
                              width: `${percentage}%`,
                              backgroundColor: categoryColors[index],
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={CircleDollarSign}
                  title="No spending to break down yet"
                  description="Your category spending will appear here after you add expenses."
                  onAddTransaction={openTransactionModal}
                  linkText="Add an expense"
                />
              )}

              {categoryData.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAF1F9] pt-5">
                  <p className="text-[10px] font-semibold text-[#91A3B8]">
                    Showing top {categoryData.length} of {allCategoryData.length} categories
                  </p>
                  <div className="text-right">
                    <p className="text-[9px] font-bold uppercase tracking-[.14em] text-[#91A3B8]">
                      Total monthly spending
                    </p>
                    <p className="mt-1 text-lg font-black text-[#172B43]">
                      {currency(totalCategorySpending)}
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Insights and shortcuts */}
            <section className="fd-enter fd-delay-5 mt-7 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
              <div className="rounded-[28px] border border-[#DFEAF7] bg-white p-5 shadow-[0_8px_28px_rgba(23,63,110,.045)] sm:p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF4E5] text-[#D99A3E]">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#C18A3A]">
                      A closer look
                    </p>
                    <h2 className="mt-1 text-lg font-black text-[#172B43]">
                      Financial insights
                    </h2>
                  </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <InsightTile
                    label="Top spending category"
                    value={topCategory ? topCategory[0] : 'No data yet'}
                    description={
                      topCategory
                        ? `${currency(topCategory[1])} spent this month`
                        : 'Add expenses to identify your top category.'
                    }
                    icon={Target}
                  />

                  <InsightTile
                    label="Compared to last month"
                    value={
                      spendingChange === null
                        ? 'N/A'
                        : `${spendingChange > 0 ? '+' : ''}${spendingChange.toFixed(1)}%`
                    }
                    description="Change in monthly expenses"
                    icon={spendingChange !== null && spendingChange > 0 ? TrendingUp : TrendingDown}
                    positive={spendingChange !== null && spendingChange <= 0}
                    negative={spendingChange !== null && spendingChange > 0}
                  />
                </div>

                <div className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 ${
                  spendingAlert
                    ? 'border-rose-100 bg-rose-50'
                    : 'border-[#D7E8FC] bg-[#F1F7FF]'
                }`}>
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    spendingAlert
                      ? 'bg-rose-100 text-rose-600'
                      : 'bg-white text-[#3985E8]'
                  }`}>
                    {spendingAlert ? <AlertTriangle size={17} /> : <Lightbulb size={17} />}
                  </div>
                  <div>
                    <p className={`text-xs font-extrabold ${
                      spendingAlert ? 'text-rose-700' : 'text-[#355F91]'
                    }`}>
                      {spendingAlert ? 'Spending is higher this month' : 'Your monthly observation'}
                    </p>
                    <p className={`mt-1 text-[11px] leading-5 ${
                      spendingAlert ? 'text-rose-700/80' : 'text-[#6F86A3]'
                    }`}>
                      {spendingAlert
                        ? `Your expenses are ${spendingChange.toFixed(1)}% higher than last month. Review your spending to identify possible savings.`
                        : topCategory
                          ? `${topCategory[0]} is your highest spending category this month. Keep monitoring it to stay on track.`
                          : 'Start recording transactions to receive useful financial observations here.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[28px] border border-[#DFEAF7] bg-white p-5 shadow-[0_8px_28px_rgba(23,63,110,.045)] sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#8298B2]">
                      Your workspace
                    </p>
                    <h2 className="mt-2 text-lg font-black text-[#172B43]">
                      Go to a section
                    </h2>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF3FF] text-[#3985E8]">
                    <WalletCards size={19} />
                  </div>
                </div>

                <div className="mt-5 grid gap-2">
                  {quickActions.map((action) => {
                    const Icon = action.icon

                    const iconStyles = {
                      blue: 'bg-blue-50 text-blue-600',
                      violet: 'bg-violet-50 text-violet-600',
                      emerald: 'bg-emerald-50 text-emerald-600',
                      amber: 'bg-amber-50 text-amber-600',
                      indigo: 'bg-indigo-50 text-indigo-600',
                    }

                    return (
                      <Link
                        key={action.path}
                        to={action.path}
                        className="group flex items-center gap-3 rounded-2xl border border-transparent px-3 py-3 transition hover:border-[#DCE9F8] hover:bg-[#F3F8FF]"
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyles[action.color]}`}>
                          <Icon size={18} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-extrabold text-[#263C55]">
                            {action.title}
                          </span>
                          <span className="mt-1 block text-[10px] text-[#91A3B8]">
                            {action.subtitle}
                          </span>
                        </span>

                        <ChevronRight
                          size={16}
                          className="shrink-0 text-[#B1BDCA] transition group-hover:translate-x-1 group-hover:text-[#3985E8]"
                        />
                      </Link>
                    )
                  })}
                </div>
              </div>
            </section>

            {/* Recent transactions */}
            <section className="fd-enter mt-7 overflow-hidden rounded-[28px] border border-[#DFEAF7] bg-white shadow-[0_8px_28px_rgba(23,63,110,.045)]">
              <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF3FF] text-[#3985E8]">
                    <ReceiptText size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#8298B2]">
                      Your activity
                    </p>
                    <h2 className="mt-1 text-lg font-black text-[#172B43]">
                      Recent transactions
                    </h2>
                    <p className="mt-1 text-[10px] text-[#91A3B8]">
                      Latest entries for {monthName}
                    </p>
                  </div>
                </div>

                <Link
                  to="/transactions"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#CFE2FA] bg-[#EFF6FF] px-4 py-2.5 text-[10px] font-extrabold text-[#347FE4] transition hover:bg-[#E3F0FF]"
                >
                  View all transactions
                  <ArrowRight size={13} />
                </Link>
              </div>

              {recentTransactions.length === 0 ? (
                <EmptyState
                  icon={ReceiptText}
                  title="Nothing recorded this month"
                  description="Your recent transactions will appear here once you add them."
                  onAddTransaction={openTransactionModal}
                  linkText="Add transaction"
                />
              ) : (
                <>
                  <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(110px,.8fr)_minmax(120px,.8fr)_minmax(130px,.7fr)] gap-4 border-y border-[#EAF1F9] bg-[#F5F9FF] px-7 py-3 text-[9px] font-extrabold uppercase tracking-[.15em] text-[#91A3B8] sm:grid">
                    <span>Transaction details</span>
                    <span>Category</span>
                    <span>Date</span>
                    <span className="text-right">Amount</span>
                  </div>

                  <div className="divide-y divide-[#EDF2F8]">
                    {recentTransactions.map((item) => {
                      const isIncome = item.type === 'income'

                      return (
                        <div
                          key={item.id}
                          className="grid grid-cols-1 items-center gap-3 px-4 py-4 transition hover:bg-[#F8FBFF] sm:grid-cols-[minmax(0,1.6fr)_minmax(110px,.8fr)_minmax(120px,.8fr)_minmax(130px,.7fr)] sm:gap-4 sm:px-7"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                              isIncome
                                ? 'bg-[#E4F8F0] text-[#159B75]'
                                : 'bg-[#FFF0F2] text-[#D9576B]'
                            }`}>
                              {isIncome ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-[#263C55] sm:text-sm">
                                {item.title || 'Untitled transaction'}
                              </p>
                              <p className="mt-1 text-[10px] text-[#91A3B8] sm:hidden">
                                {item.category || 'Uncategorized'} · {formatDate(item.transaction_date)}
                              </p>
                              <p className="mt-1 hidden text-[10px] text-[#91A3B8] sm:block">
                                {isIncome ? 'Income received' : 'Expense recorded'}
                              </p>
                            </div>
                          </div>

                          <div className="hidden sm:block">
                            <span className="inline-flex max-w-full truncate rounded-lg bg-[#F0F5FB] px-3 py-1.5 text-[10px] font-bold text-[#7188A4]">
                              {item.category || 'Uncategorized'}
                            </span>
                          </div>

                          <div className="hidden items-center gap-2 text-[11px] font-medium text-[#8296AE] sm:flex">
                            <Clock3 size={13} />
                            {formatDate(item.transaction_date)}
                          </div>

                          <div className="flex items-center justify-between sm:justify-end">
                            <span className={`text-[9px] font-extrabold uppercase tracking-wider sm:hidden ${
                              isIncome ? 'text-[#159B75]' : 'text-[#D9576B]'
                            }`}>
                              {item.type}
                            </span>

                            <div className="text-right">
                              <p className={`text-sm font-black ${
                                isIncome ? 'text-[#159B75]' : 'text-[#263C55]'
                              }`}>
                                {isIncome ? '+' : '-'}{currency(item.amount)}
                              </p>
                              <p className={`mt-1 text-[9px] font-bold uppercase tracking-wider ${
                                isIncome ? 'text-[#159B75]' : 'text-[#D9576B]'
                              }`}>
                                {item.type}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAF1F9] bg-[#F5F9FF] px-5 py-4 sm:px-7">
                <p className="text-[10px] font-medium text-[#91A3B8]">
                  Showing {recentTransactions.length} of {currentMonthTransactions.length} current-month records
                </p>
                <Link
                  to="/transactions"
                  className="text-[10px] font-extrabold text-[#347FE4] transition hover:text-[#1857BD]"
                >
                  Manage transactions
                </Link>
              </div>
            </section>

            {/* Footer */}
            <footer className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#DDE9F7] py-6 text-center sm:flex-row sm:text-left">
              <div>
                <p className="text-[10px] font-bold text-[#7188A4]">
                  © {new Date().getFullYear()} Smart Expense
                </p>
                <p className="mt-1 text-[10px] text-[#A0B0C2]">
                  Designed and developed by Mutahir Showket
                </p>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-semibold text-[#8FA1B6]">
                <ShieldCheck size={14} className="text-[#24A780]" />
                Your finances, organized with confidence.
              </div>
            </footer>
          </>
        )}
      </div>

      {/* Success toast */}
      {transactionNotice && (
        <div
          role="status"
          className="fd-soft-in fixed right-4 top-4 z-[80] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-[#D9EFE6] bg-white px-5 py-4 text-sm font-bold text-[#238D6D] shadow-[0_15px_45px_rgba(16,40,30,.13)]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F8F1]">
            <ShieldCheck size={17} />
          </span>
          {transactionNotice}
        </div>
      )}

      {/* Add transaction modal */}
      {isTransactionModalOpen && (
        <div
          className="fd-backdrop fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#0B1B2D]/65 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeTransactionModal()
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="fd-transaction-title"
            className="fd-modal my-auto w-full max-w-2xl overflow-hidden rounded-[26px] border border-white/60 bg-white shadow-[0_30px_100px_rgba(0,0,0,.25)]"
          >
            <div className="relative overflow-hidden bg-gradient-to-br from-[#24558A] via-[#286BB0] to-[#3789DC] px-5 py-6 text-white sm:px-7">
              <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full border border-white/15" />
              <div className="pointer-events-none absolute -right-2 -top-12 h-32 w-32 rounded-full border border-white/15" />

              <div className="relative flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15">
                    <CircleDollarSign size={23} />
                  </div>
                  <div>
                    <h2
                      id="fd-transaction-title"
                      className="text-lg font-black sm:text-xl"
                    >
                      Add new transaction
                    </h2>
                    <p className="mt-1 text-xs text-blue-100/85">
                      Record income or expenses in your account.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeTransactionModal}
                  disabled={savingTransaction}
                  aria-label="Close transaction form"
                  className="rounded-xl p-2 text-blue-100/80 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <form onSubmit={handleAddTransaction} className="p-5 sm:p-7">
              {transactionModalError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
                >
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  {transactionModalError}
                </div>
              )}

              <div className="mb-6 rounded-2xl bg-[#EDF4FD] p-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setTransactionForm((previous) => ({
                        ...previous,
                        type: 'expense',
                      }))
                    }
                    className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-extrabold transition ${
                      transactionForm.type === 'expense'
                        ? 'bg-white text-[#D9576B] shadow-sm'
                        : 'text-[#879BB2] hover:text-[#536D8B]'
                    }`}
                  >
                    <TrendingDown size={16} />
                    Expense
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTransactionForm((previous) => ({
                        ...previous,
                        type: 'income',
                      }))
                    }
                    className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-extrabold transition ${
                      transactionForm.type === 'income'
                        ? 'bg-white text-[#159B75] shadow-sm'
                        : 'text-[#879BB2] hover:text-[#536D8B]'
                    }`}
                  >
                    <TrendingUp size={16} />
                    Income
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Transaction title">
                  <input
                    name="title"
                    value={transactionForm.title}
                    onChange={handleTransactionFormChange}
                    placeholder="e.g. Grocery shopping"
                    required
                    maxLength={100}
                    className="fd-input"
                  />
                </FormField>

                <FormField label="Amount (₹)">
                  <input
                    type="number"
                    name="amount"
                    value={transactionForm.amount}
                    onChange={handleTransactionFormChange}
                    placeholder="Enter amount"
                    min="0.01"
                    step="0.01"
                    required
                    className="fd-input"
                  />
                </FormField>

                <FormField label="Category">
                  <select
                    name="category"
                    value={transactionForm.category}
                    onChange={handleTransactionFormChange}
                    className="fd-input"
                  >
                    {transactionCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Transaction date">
                  <input
                    type="date"
                    name="transaction_date"
                    value={transactionForm.transaction_date}
                    onChange={handleTransactionFormChange}
                    required
                    className="fd-input"
                  />
                </FormField>

                <FormField label="Notes (optional)" className="sm:col-span-2">
                  <textarea
                    name="notes"
                    value={transactionForm.notes}
                    onChange={handleTransactionFormChange}
                    placeholder="Add additional details..."
                    maxLength={500}
                    rows={3}
                    className="fd-input resize-none"
                  />
                </FormField>
              </div>

              <div className="mt-7 flex flex-col-reverse gap-3 border-t border-[#EAF1F9] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeTransactionModal}
                  disabled={savingTransaction}
                  className="rounded-xl border border-[#DCE8F6] px-6 py-3 text-xs font-extrabold text-[#687F99] transition hover:bg-[#F2F7FE] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingTransaction}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#438FF0] to-[#2468D2] px-6 py-3 text-xs font-extrabold text-white shadow-lg shadow-[#3985E8]/25 transition hover:-translate-y-0.5 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingTransaction ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  ) : (
                    <Plus size={16} />
                  )}
                  {savingTransaction ? 'Saving transaction...' : 'Save transaction'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

function CashFlowLine({ label, amount, icon: Icon, tone }) {
  const isIncome = tone === 'income'

  return (
    <div className="flex items-center gap-3">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
        isIncome ? 'bg-[#E4F8F0] text-[#159B75]' : 'bg-[#FFF0F2] text-[#D9576B]'
      }`}>
        <Icon size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-[#8296AE]">{label}</p>
        <p className={`mt-1 break-all text-lg font-black tracking-tight ${
          isIncome ? 'text-[#159B75]' : 'text-[#D9576B]'
        }`}>
          {currency(amount)}
        </p>
      </div>

      <span className={`rounded-lg px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider ${
        isIncome ? 'bg-[#E4F8F0] text-[#159B75]' : 'bg-[#FFF0F2] text-[#D9576B]'
      }`}>
        {isIncome ? 'In' : 'Out'}
      </span>
    </div>
  )
}

function OverviewTile({ label, value, note, icon: Icon, color }) {
  const themes = {
    green: {
      icon: 'bg-[#E4F8F0] text-[#159B75]',
      line: 'bg-[#27B58B]',
      dot: 'bg-[#27B58B]',
    },
    red: {
      icon: 'bg-[#FFF0F2] text-[#D9576B]',
      line: 'bg-[#F07889]',
      dot: 'bg-[#F07889]',
    },
    blue: {
      icon: 'bg-[#EAF3FF] text-[#3985E8]',
      line: 'bg-[#3985E8]',
      dot: 'bg-[#3985E8]',
    },
    purple: {
      icon: 'bg-[#F2EEFF] text-[#8069D8]',
      line: 'bg-[#8069D8]',
      dot: 'bg-[#8069D8]',
    },
  }

  const theme = themes[color]

  return (
    <div className="fd-panel relative overflow-hidden rounded-[22px] border border-[#DFEAF7] bg-white p-5 shadow-[0_6px_22px_rgba(23,63,110,.04)]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-[#8298B2]">
          {label}
        </p>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${theme.icon}`}>
          <Icon size={19} />
        </span>
      </div>

      <p className="mt-5 break-all text-[22px] font-black tracking-tight text-[#172B43]">
        {value}
      </p>

      <div className="mt-3 flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
        <p className="truncate text-[10px] font-semibold text-[#91A3B8]">
          {note}
        </p>
      </div>

      <div className={`absolute bottom-0 left-0 h-[3px] w-full ${theme.line}`} />
    </div>
  )
}

function InsightTile({
  label,
  value,
  description,
  icon: Icon,
  positive = false,
  negative = false,
}) {
  return (
    <div className="rounded-2xl border border-[#E5EEF9] bg-[#F7FAFF] p-4">
      <div className="flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[.13em] text-[#91A3B8]">
        <Icon size={13} />
        {label}
      </div>
      <p className={`mt-3 truncate text-xl font-black ${
        positive ? 'text-[#159B75]' : negative ? 'text-[#D9576B]' : 'text-[#263C55]'
      }`}>
        {value}
      </p>
      <p className="mt-1 text-[10px] text-[#91A3B8]">{description}</p>
    </div>
  )
}

function ChartLegend({ color, label }) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-extrabold text-[#8194AA]">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </div>
  )
}

function FormField({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-xs font-extrabold text-[#647B96]">
        {label}
      </span>
      {children}
    </label>
  )
}

function EmptyState({
  icon: Icon,
  title,
  description,
  link,
  linkText,
  onAddTransaction,
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center px-5 py-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-[20px] border border-[#D3E5FB] bg-[#EDF5FF] text-[#3985E8]">
        <Icon size={25} />
      </div>

      <h3 className="mt-4 text-sm font-black text-[#263C55]">{title}</h3>
      <p className="mt-1 max-w-xs text-xs leading-5 text-[#91A3B8]">
        {description}
      </p>

      {onAddTransaction ? (
        <button
          type="button"
          onClick={onAddTransaction}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#438FF0] to-[#2468D2] px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-blue-200/60 transition hover:-translate-y-0.5 hover:brightness-105"
        >
          {linkText}
          <Plus size={14} />
        </button>
      ) : (
        <Link
          to={link}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#438FF0] to-[#2468D2] px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-blue-200/60 transition hover:-translate-y-0.5 hover:brightness-105"
        >
          {linkText}
          <ArrowRight size={14} />
        </Link>
      )}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-5 xl:grid-cols-[1.55fr_.85fr]">
        <div className="h-[350px] animate-pulse rounded-[30px] bg-[#DCEBFC]" />
        <div className="h-[350px] animate-pulse rounded-[30px] bg-white" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-36 animate-pulse rounded-[22px] bg-white" />
        ))}
      </div>

      <div className="h-[390px] animate-pulse rounded-[28px] bg-white" />
      <div className="h-[240px] animate-pulse rounded-[28px] bg-white" />
    </div>
  )
}
