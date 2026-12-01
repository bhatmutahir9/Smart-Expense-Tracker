
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Repeat,
  Pencil,
  Trash2,
  Pause,
  Play,
  X,
  CalendarDays,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  Clock3,
  Search,
  Check,
  History,
  RefreshCw,
  Wallet,
  Sparkles,
  ShieldCheck,
  CalendarCheck,
  AlertCircle,
} from 'lucide-react'

import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabase'

const today = () => {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .split('T')[0]
}

const expenseCategories = [
  'Food',
  'Shopping',
  'Transport',
  'Bills',
  'Entertainment',
  'Health',
  'Education',
  'Other',
]

const incomeCategories = [
  'Salary',
  'Freelance',
  'Other',
]

const normalizeCategory = (value) => {
  const normalized = String(value || '').trim().toLowerCase()

  if (normalized === 'rent') return 'Bills'

  const allCategories = [...expenseCategories, ...incomeCategories]

  return (
    allCategories.find(
      (category) => category.toLowerCase() === normalized
    ) || String(value || '').trim()
  )
}

const initialForm = {
  title: '',
  amount: '',
  type: 'expense',
  category: 'Food',
  description: '',
  frequency: 'monthly',
  start_date: today(),
  end_date: '',
}

const currency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount || 0))

const dateFormat = (date) => {
  if (!date) return 'Not scheduled'

  const parsedDate = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsedDate.getTime())) return 'Invalid date'

  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

async function fetchRecurringData(userId) {
  const { error: syncError } = await supabase.rpc(
    'sync_recurring_payments'
  )

  if (syncError) throw syncError

  const [rulesResult, paymentsResult] = await Promise.all([
    supabase
      .from('recurring_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),

    supabase
      .from('recurring_transaction_payments')
      .select('*')
      .eq('user_id', userId)
      .order('due_date', { ascending: false }),
  ])

  if (rulesResult.error) throw rulesResult.error
  if (paymentsResult.error) throw paymentsResult.error

  return {
    rules: rulesResult.data || [],
    payments: paymentsResult.data || [],
  }
}

export default function RecurringTransactions() {
  const { user } = useAuth()
  const userId = user?.id

  const [rules, setRules] = useState([])
  const [payments, setPayments] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingPayment, setUpdatingPayment] = useState(null)
  const [syncing, setSyncing] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [form, setForm] = useState(initialForm)

  const ruleById = useMemo(
    () => Object.fromEntries(rules.map((rule) => [rule.id, rule])),
    [rules]
  )

  // Initial data loading and user changes.
useEffect(() => {
  let cancelled = false

  const loadData = async () => {
    if (!userId) return

    try {
      const data = await fetchRecurringData(userId)

      if (cancelled) return

      setRules(data.rules)
      setPayments(data.payments)
      setError('')
    } catch (err) {
      if (!cancelled) {
        setError(err.message || 'Failed to load recurring transactions.')
      }
    } finally {
      if (!cancelled) {
        setLoading(false)
      }
    }
  }

  loadData()

  return () => {
    cancelled = true
  }
}, [userId])

  // Refresh data.
  const refreshData = useCallback(async (showSyncMessage = false) => {
    if (!userId) return false

    setSyncing(true)

    try {
      const data = await fetchRecurringData(userId)

      setRules(data.rules)
      setPayments(data.payments)
      setError('')

      if (showSyncMessage) {
        setSuccess('Payment records refreshed successfully.')
      }

      return true
    } catch (err) {
      console.error('Recurring refresh failed:', err)
      setError(err.message || 'Could not refresh recurring payments.')
      return false
    } finally {
      setLoading(false)
      setSyncing(false)
    }
  }, [userId])

  const handleRefresh = () => {
    if (!syncing) refreshData(true)
  }

  // Form controls.
  const updateField = (event) => {
    const { name, value } = event.target

    setForm((previous) => {
      if (name === 'type') {
        return {
          ...previous,
          type: value,
          category: value === 'income' ? 'Salary' : 'Food',
        }
      }

      return {
        ...previous,
        [name]: value,
      }
    })
  }

  const openCreateModal = () => {
    setEditingId(null)
    setForm({
      ...initialForm,
      start_date: today(),
    })
    setError('')
    setSuccess('')
    setModalOpen(true)
  }

  const openEditModal = (rule) => {
    setEditingId(rule.id)

    setForm({
      title: rule.title || '',
      amount: String(rule.amount),
      type: rule.type,
      category: normalizeCategory(rule.category),
      description: rule.description || '',
      frequency: rule.frequency,
      start_date: rule.start_date,
      end_date: rule.end_date || '',
    })

    setError('')
    setSuccess('')
    setModalOpen(true)
  }

  const closeModal = () => {
    if (saving) return

    setModalOpen(false)
    setEditingId(null)
    setError('')
  }

  // Create or update recurring rule.
  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!userId) {
      setError('Please log in again.')
      return
    }

    if (!form.title.trim() || !form.category.trim()) {
      setError('Title and category are required.')
      return
    }

    if (
      !Number.isFinite(Number(form.amount)) ||
      Number(form.amount) <= 0
    ) {
      setError('Enter a valid amount greater than zero.')
      return
    }

    if (form.end_date && form.end_date < form.start_date) {
      setError('End date cannot be before start date.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    const payload = {
      title: form.title.trim(),
      amount: Number(form.amount),
      type: form.type,
      category: normalizeCategory(form.category),
      description: form.description.trim() || null,
      frequency: form.frequency,
      start_date: form.start_date,
      end_date: form.end_date || null,
    }

    try {
      if (editingId) {
        const { error: updateError } = await supabase
          .from('recurring_transactions')
          .update(payload)
          .eq('id', editingId)
          .eq('user_id', userId)

        if (updateError) throw updateError

        setSuccess('Recurring transaction updated.')
      } else {
        const { error: insertError } = await supabase
          .from('recurring_transactions')
          .insert({
            ...payload,
            user_id: userId,
            next_due_date: form.start_date,
          })

        if (insertError) throw insertError

        setSuccess('Recurring transaction created.')
      }

      setModalOpen(false)
      setEditingId(null)
      setForm({
        ...initialForm,
        start_date: today(),
      })

      await refreshData()
    } catch (err) {
      console.error('Recurring rule save failed:', err)
      setError(err.message || 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  // Mark income as received or expense as paid.
  const togglePayment = async (payment) => {
    if (!userId || updatingPayment !== null) return

    const rule = ruleById[payment.recurring_transaction_id]
    const isIncome = rule?.type === 'income'
    const isPaid = payment.payment_status === 'paid'

    setUpdatingPayment(payment.id)
    setError('')
    setSuccess('')

    try {
      const { error: rpcError } = await supabase.rpc(
        'set_recurring_payment_status',
        {
          p_payment_id: payment.id,
          p_mark_paid: !isPaid,
        }
      )

      if (rpcError) throw rpcError

      const refreshed = await refreshData()

      if (refreshed) {
        if (isPaid) {
          setSuccess(
            isIncome
              ? 'Income changed back to pending. Linked transaction removed.'
              : 'Payment changed back to pending. Linked transaction removed.'
          )
        } else {
          setSuccess(
            isIncome
              ? 'Income marked as received! Transaction added successfully.'
              : 'Payment marked as paid! Transaction added successfully.'
          )
        }
      }
    } catch (err) {
      console.error('Recurring payment update failed:', err)
      setError(
        err.message || 'Could not update payment. Please try again.'
      )
    } finally {
      setUpdatingPayment(null)
    }
  }

  // Pause or resume a recurring rule.
  const toggleStatus = async (rule) => {
    if (!userId) return

    setError('')
    setSuccess('')

    const { error: updateError } = await supabase
      .from('recurring_transactions')
      .update({
        is_active: !rule.is_active,
      })
      .eq('id', rule.id)
      .eq('user_id', userId)

    if (updateError) {
      setError(updateError.message)
      return
    }

    await refreshData()

    setSuccess(
      rule.is_active
        ? 'Recurring rule paused.'
        : 'Recurring rule resumed.'
    )
  }

  // Delete rule and payment history.
  const deleteRule = async (id) => {
    if (!userId) return

    if (
      !window.confirm(
        'Delete this recurring transaction and its payment history?'
      )
    ) {
      return
    }

    setError('')
    setSuccess('')

    const { error: deleteError } = await supabase
      .from('recurring_transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    await refreshData()
    setSuccess('Recurring transaction deleted.')
  }

  // Latest payment for each recurring rule.
  const latestPaymentByRule = useMemo(() => {
    const latest = {}

    payments.forEach((payment) => {
      const existing = latest[payment.recurring_transaction_id]

      if (!existing || payment.due_date > existing.due_date) {
        latest[payment.recurring_transaction_id] = payment
      }
    })

    return latest
  }, [payments])

  const pendingPayments = useMemo(
    () => payments.filter(
      (payment) => payment.payment_status === 'pending'
    ),
    [payments]
  )

  const paidPayments = useMemo(
    () => payments.filter(
      (payment) => payment.payment_status === 'paid'
    ),
    [payments]
  )

  // Average monthly equivalent for each frequency.
  const getMonthlyEquivalent = (rule) => {
    const amount = Number(rule.amount || 0)

    switch (String(rule.frequency || '').trim().toLowerCase()) {
      case 'daily':
        return amount * (365.25 / 12)
      case 'weekly':
        return amount * (52.1775 / 12)
      case 'monthly':
        return amount
      case 'yearly':
        return amount / 12
      default:
        return 0
    }
  }

  // Active rules only, with start and end dates respected.
  const activeRules = useMemo(() => {
    const currentDate = today()

    return rules.filter((rule) => {
      if (!rule.is_active) return false
      if (rule.start_date && rule.start_date > currentDate) return false

      if (rule.end_date && rule.end_date < currentDate) return false

      return true
    })
  }, [rules])

  const monthlyExpenses = useMemo(
    () =>
      activeRules
        .filter(
          (rule) =>
            String(rule.type || '').trim().toLowerCase() === 'expense'
        )
        .reduce(
          (total, rule) => total + getMonthlyEquivalent(rule),
          0
        ),
    [activeRules]
  )

  const monthlyIncome = useMemo(
    () =>
      activeRules
        .filter(
          (rule) =>
            String(rule.type || '').trim().toLowerCase() === 'income'
        )
        .reduce(
          (total, rule) => total + getMonthlyEquivalent(rule),
          0
        ),
    [activeRules]
  )

  // Search and filtering.
  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const matchesSearch =
        String(rule.title || '')
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        String(rule.category || '')
          .toLowerCase()
          .includes(search.toLowerCase())

      const latestPayment = latestPaymentByRule[rule.id]

      const matchesFilter =
        filter === 'all' ||
        (
          filter === 'pending' &&
          latestPayment?.payment_status === 'pending'
        ) ||
        (
          filter === 'paid' &&
          latestPayment?.payment_status === 'paid'
        ) ||
        (
          filter === 'paused' &&
          !rule.is_active
        )

      return matchesSearch && matchesFilter
    })
  }, [rules, search, filter, latestPaymentByRule])

  const sortedPendingPayments = useMemo(
    () =>
      [...pendingPayments].sort(
        (a, b) => a.due_date.localeCompare(b.due_date)
      ),
    [pendingPayments]
  )

  const netMonthly = monthlyIncome - monthlyExpenses

  return (
    <main className="min-h-screen overflow-hidden bg-[#F5F8FD] px-3 py-5 text-[#1B426A] sm:px-5 sm:py-7 lg:px-8">
      <style>{`
        @keyframes recurringEnter {
          from {
            opacity: 0;
            transform: translateY(13px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes recurringGlow {
          0%, 100% {
            opacity: .35;
            transform: scale(1);
          }
          50% {
            opacity: .65;
            transform: scale(1.08);
          }
        }

        .recurring-enter {
          animation: recurringEnter .5s ease-out both;
        }

        .recurring-glow {
          animation: recurringGlow 7s ease-in-out infinite;
        }

        .recurring-delay-1 { animation-delay: 70ms; }
        .recurring-delay-2 { animation-delay: 140ms; }
        .recurring-delay-3 { animation-delay: 210ms; }

        @media (prefers-reduced-motion: reduce) {
          .recurring-enter,
          .recurring-glow {
            animation: none;
          }
        }
      `}</style>

      <div className="mx-auto max-w-[1450px] space-y-6">

        {/* Header */}
        <header className="recurring-enter flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#D9E9FA] bg-white px-3 py-1.5 shadow-sm">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#EAF4FF] text-[#347BC5]">
                <Repeat size={13} />
              </span>

              <span className="text-[10px] font-extrabold uppercase tracking-[1.6px] text-[#477AAE]">
                Financial management
              </span>

              <span className="h-1 w-1 rounded-full bg-[#79A9D7]" />

              <span className="text-[10px] font-semibold text-[#91A3B8]">
                Automated records
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-[-1.2px] text-[#183B60] sm:text-4xl">
              Recurring Transactions
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#7D91A9]">
              Manage your regular bills, subscriptions and recurring income
              from one organized financial space.
            </p>
          </div>

          <div className="flex w-full gap-2 sm:w-auto">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={syncing}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#DCE8F5] bg-white px-3.5 text-sm font-bold text-[#45617F] shadow-sm transition hover:-translate-y-0.5 hover:border-[#B9D0ED] hover:bg-[#F4F8FF] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none sm:px-4"
            >
              <RefreshCw
                size={16}
                className={syncing ? 'animate-spin text-[#4388CC]' : 'text-[#4388CC]'}
              />
              <span>{syncing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="group inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#3978D5] via-[#397FDF] to-[#2F69C5] px-3.5 text-sm font-extrabold text-white shadow-[0_10px_25px_rgba(57,120,213,.25)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(57,120,213,.34)] active:translate-y-0 sm:flex-none sm:px-5"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/15 transition group-hover:rotate-90">
                <Plus size={17} />
              </span>
              <span className="whitespace-nowrap">Add Recurring</span>
            </button>
          </div>
        </header>

        {/* Alerts */}
        {error && (
          <Alert
            type="error"
            message={error}
            onClose={() => setError('')}
          />
        )}

        {success && (
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess('')}
          />
        )}

        {/* Hero overview */}
        <section className="recurring-enter recurring-delay-1 relative isolate overflow-hidden rounded-[25px] bg-gradient-to-br from-[#173D66] via-[#245C93] to-[#367FC3] p-5 text-white shadow-[0_17px_42px_rgba(37,91,145,0.18)] sm:p-7 lg:p-8">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -right-24 -top-36 h-80 w-80 rounded-full border border-white/[0.08]" />
            <div className="absolute -right-10 -top-24 h-60 w-60 rounded-full border border-white/[0.10]" />
            <div className="absolute -bottom-36 left-[35%] h-72 w-72 rounded-full bg-[#6DB5F4]/15 blur-[70px]" />
            <div className="recurring-glow absolute right-[20%] top-8 h-36 w-36 rounded-full bg-[#8DC9FF]/15 blur-[60px]" />
            <div className="absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/[0.07]" />
          </div>

          <div className="relative grid gap-7 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-md">
                <Sparkles size={13} className="text-[#B9DEFF]" />
                <span className="text-[10px] font-extrabold uppercase tracking-[1.5px] text-blue-100">
                  Recurring financial overview
                </span>
              </div>

              <h2 className="mt-5 max-w-lg text-2xl font-black tracking-tight sm:text-3xl">
                Stay ahead of your regular payments.
              </h2>

              <p className="mt-2 max-w-lg text-xs leading-6 text-blue-100/75 sm:text-sm">
                Keep your recurring income and expenses organized.
                Track payment cycles and maintain a clearer picture
                of your monthly commitments.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-[10px] font-bold text-white/90">
                  <ShieldCheck size={13} className="text-[#B7E5D1]" />
                  Payment tracking
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-[10px] font-bold text-white/90">
                  <CalendarCheck size={13} className="text-[#B9DEFF]" />
                  Scheduled cycles
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <HeroMetric
                label="Active rules"
                value={activeRules.length}
                icon={<Repeat size={17} />}
              />

              <HeroMetric
                label="Pending cycles"
                value={pendingPayments.length}
                icon={<Clock3 size={17} />}
              />

              <HeroMetric
                label="Monthly income"
                value={currency(monthlyIncome)}
                icon={<TrendingUp size={17} />}
                green
              />

              <HeroMetric
                label="Monthly expenses"
                value={currency(monthlyExpenses)}
                icon={<TrendingDown size={17} />}
                red
              />
            </div>
          </div>
        </section>

        {/* Summary cards */}
        <section className="recurring-enter recurring-delay-1">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black tracking-tight text-[#1B426A]">
                Payment overview
              </h2>
              <p className="mt-1 text-xs text-[#8A9DB3]">
                A quick look at your recurring activity
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <SummaryCard
              title="Total Rules"
              value={rules.length}
              description="All saved recurring rules"
              icon={Repeat}
              color="blue"
            />

            <SummaryCard
              title="Pending"
              value={pendingPayments.length}
              description="Awaiting confirmation"
              icon={Clock3}
              color="amber"
            />

            <SummaryCard
              title="Completed"
              value={paidPayments.length}
              description="Paid or received cycles"
              icon={CheckCircle2}
              color="emerald"
            />

            <SummaryCard
              title="Net Monthly"
              value={currency(netMonthly)}
              description="Recurring income minus expenses"
              icon={Wallet}
              color="violet"
            />
          </div>
        </section>

        {/* Monthly income and expenses */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <MonthlyCard
            title="Monthly Recurring Income"
            amount={monthlyIncome}
            icon={TrendingUp}
            color="emerald"
            description="Estimated monthly value of active income rules"
          />

          <MonthlyCard
            title="Monthly Recurring Expenses"
            amount={monthlyExpenses}
            icon={TrendingDown}
            color="rose"
            description="Estimated monthly value of active expense rules"
          />
        </section>

        {/* Upcoming and pending */}
        <section className="recurring-enter recurring-delay-2 overflow-hidden rounded-[23px] border border-[#DFE9F4] bg-white shadow-[0_6px_25px_rgba(34,75,120,0.045)]">
          <div className="border-b border-[#EDF2F8] p-4 sm:p-5">
            <SectionHeading
              icon={<CalendarDays size={19} />}
              title="Upcoming & Pending"
              subtitle="Billing cycles waiting for confirmation"
              color="blue"
              count={pendingPayments.length}
            />
          </div>

          {loading ? (
            <LoadingState text="Loading payments..." />
          ) : sortedPendingPayments.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 size={27} />}
              title="You're all caught up!"
              description="No pending payment cycles found."
            />
          ) : (
            <div className="space-y-3 p-4 sm:p-5">
              {sortedPendingPayments.slice(0, 5).map((payment) => {
                const rule = ruleById[payment.recurring_transaction_id]
                const isIncome = rule?.type === 'income'

                return (
                  <div
                    key={payment.id}
                    className="group flex flex-col justify-between gap-3 rounded-2xl border border-[#E7EEF6] bg-gradient-to-br from-white to-[#F8FBFF] p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-[#C9DDF2] hover:shadow-md sm:flex-row sm:items-center sm:p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <TransactionIcon isIncome={isIncome} />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-[#315575]">
                          {rule?.title || 'Recurring transaction'}
                        </p>

                        <p className="mt-1 text-xs text-[#8A9DB3]">
                          {rule?.category || 'Transaction'}
                          <span className="mx-1.5 text-[#CBD6E2]">•</span>
                          Due {dateFormat(payment.due_date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="sm:text-right">
                        <p className={`text-sm font-black ${
                          isIncome ? 'text-[#23966A]' : 'text-[#D65C68]'
                        }`}>
                          {isIncome ? '+' : '-'}
                          {currency(payment.amount)}
                        </p>

                        <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#C28A31]">
                          <Clock3 size={11} />
                          Pending
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => togglePayment(payment)}
                        disabled={updatingPayment !== null}
                        className={`min-h-10 min-w-[125px] rounded-xl px-3 py-2 text-xs font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 ${
                          isIncome
                            ? 'bg-gradient-to-r from-[#24966A] to-[#32B27F] hover:shadow-[0_6px_16px_rgba(36,150,106,.22)]'
                            : 'bg-gradient-to-r from-[#3978D5] to-[#2F69C5] hover:shadow-[0_6px_16px_rgba(57,120,213,.22)]'
                        }`}
                      >
                        {updatingPayment === payment.id
                          ? 'Updating...'
                          : isIncome
                            ? 'Mark Received'
                            : 'Mark as Paid'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {!loading && sortedPendingPayments.length > 5 && (
            <div className="border-t border-[#EDF2F8] bg-[#F8FBFF] px-5 py-3 text-center text-[11px] font-semibold text-[#8198B1]">
              Showing 5 of {sortedPendingPayments.length} pending cycles.
              View the payment history below for all records.
            </div>
          )}
        </section>

        {/* Payment history */}
        <section className="recurring-enter recurring-delay-2 overflow-hidden rounded-[23px] border border-[#DFE9F4] bg-white shadow-[0_6px_25px_rgba(34,75,120,0.045)]">
          <div className="border-b border-[#EDF2F8] p-4 sm:p-5">
            <SectionHeading
              icon={<History size={19} />}
              title="Payment History"
              subtitle="A record of every recurring billing cycle"
              color="violet"
              count={payments.length}
            />
          </div>

          {loading ? (
            <LoadingState text="Loading history..." />
          ) : payments.length === 0 ? (
            <EmptyState
              icon={<History size={27} />}
              title="No payment history yet"
              description="Your billing cycles will appear here."
            />
          ) : (
            <div className="divide-y divide-[#EDF2F8]">
              {payments.map((payment) => {
                const rule = ruleById[payment.recurring_transaction_id]
                const isPaid = payment.payment_status === 'paid'
                const isIncome = rule?.type === 'income'

                return (
                  <div
                    key={payment.id}
                    className="flex flex-col justify-between gap-3 px-4 py-4 transition-colors hover:bg-[#F8FBFF] sm:flex-row sm:items-center sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <TransactionIcon isIncome={isIncome} small />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-[#315575]">
                          {rule?.title || 'Recurring transaction'}
                        </p>

                        <p className="mt-1 text-xs text-[#8A9DB3]">
                          {rule?.category || 'Transaction'}
                          <span className="mx-1.5 text-[#CBD6E2]">•</span>
                          {dateFormat(payment.due_date)}
                        </p>

                        {isPaid && payment.paid_at && (
                          <p className="mt-1 text-[10px] text-[#9AAABD]">
                            {isIncome ? 'Received' : 'Paid'} on{' '}
                            {new Date(payment.paid_at).toLocaleDateString('en-IN')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <p className={`text-sm font-black ${
                        isIncome ? 'text-[#23966A]' : 'text-[#315575]'
                      }`}>
                        {isIncome ? '+' : '-'}
                        {currency(payment.amount)}
                      </p>

                      <PaymentBadge
                        isPaid={isPaid}
                        isIncome={isIncome}
                      />

                      <button
                        type="button"
                        onClick={() => togglePayment(payment)}
                        disabled={updatingPayment !== null}
                        title={
                          isPaid
                            ? isIncome ? 'Undo received' : 'Undo paid'
                            : isIncome ? 'Mark received' : 'Mark paid'
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFE9F4] bg-white text-[#8197AD] transition hover:border-[#BBD6F0] hover:bg-[#EDF5FF] hover:text-[#347BC5] disabled:opacity-40"
                      >
                        {updatingPayment === payment.id ? (
                          <RefreshCw size={15} className="animate-spin" />
                        ) : isPaid ? (
                          <Clock3 size={15} />
                        ) : (
                          <Check size={15} />
                        )}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* All recurring rules */}
        <section className="recurring-enter recurring-delay-3 overflow-hidden rounded-[23px] border border-[#DFE9F4] bg-white shadow-[0_6px_25px_rgba(34,75,120,0.045)]">
          <div className="border-b border-[#EDF2F8] p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF4FF] text-[#347BC5]">
                    <Repeat size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-black text-[#1D4269]">
                      All Recurring Transactions
                    </h2>
                    <p className="mt-1 text-xs text-[#8A9DB3]">
                      Manage your recurring rules and schedules.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91A3B8]"
                  />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search transactions..."
                    aria-label="Search recurring transactions"
                    className="min-h-11 w-full rounded-xl border border-[#DFE9F4] bg-[#F8FAFD] py-2 pl-9 pr-3 text-xs font-medium text-[#315575] outline-none transition placeholder:text-[#A0AFBF] focus:border-[#80B4E5] focus:bg-white focus:ring-4 focus:ring-[#4388CC]/10 sm:w-56"
                  />
                </div>

                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  aria-label="Filter recurring transactions"
                  className="min-h-11 rounded-xl border border-[#DFE9F4] bg-[#F8FAFD] px-3 py-2 text-xs font-bold text-[#54718F] outline-none transition focus:border-[#80B4E5] focus:bg-white focus:ring-4 focus:ring-[#4388CC]/10"
                >
                  <option value="all">All transactions</option>
                  <option value="pending">Latest cycle pending</option>
                  <option value="paid">Latest cycle completed</option>
                  <option value="paused">Paused</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <LoadingState text="Loading recurring transactions..." />
          ) : filteredRules.length === 0 ? (
            <EmptyState
              icon={<Repeat size={27} />}
              title="No transactions found"
              description="Add a recurring rule or change your search filter."
            />
          ) : (
            <div className="divide-y divide-[#EDF2F8]">
              {filteredRules.map((rule) => {
                const latestPayment = latestPaymentByRule[rule.id]
                const isIncome = rule.type === 'income'

                return (
                  <div
                    key={rule.id}
                    className="group flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[#F8FBFF] sm:px-5 sm:py-4 lg:flex-row lg:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <TransactionIcon isIncome={isIncome} />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-sm font-extrabold text-[#315575]">
                            {rule.title}
                          </h3>

                          {latestPayment && (
                            <PaymentBadge
                              isPaid={latestPayment.payment_status === 'paid'}
                              isIncome={isIncome}
                            />
                          )}

                          {!latestPayment && (
                            <span className="rounded-full bg-[#F0F4F8] px-2.5 py-1 text-[10px] font-bold text-[#8193A7]">
                              No payment yet
                            </span>
                          )}

                          {!rule.is_active && (
                            <span className="rounded-full border border-[#E2E9F0] bg-[#F3F6F9] px-2.5 py-1 text-[10px] font-bold text-[#8193A7]">
                              Paused
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8A9DB3]">
                          <span>{rule.category}</span>
                          <span className="text-[#CBD6E2]">•</span>
                          <span className="capitalize">{rule.frequency}</span>
                          <span className="text-[#CBD6E2]">•</span>
                          <span>Next due: {dateFormat(rule.next_due_date)}</span>
                        </div>

                        {rule.description && (
                          <p className="mt-1.5 break-words text-[11px] text-[#9AAABD]">
                            {rule.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F8] pt-3 sm:justify-end sm:border-0 sm:pt-0">
                      <div className="sm:text-right">
                        <p className={`text-base font-black ${
                          isIncome ? 'text-[#23966A]' : 'text-[#315575]'
                        }`}>
                          {isIncome ? '+' : '-'}
                          {currency(rule.amount)}
                        </p>

                        <p className="mt-0.5 text-[10px] font-medium text-[#9AAABD]">
                          Per {rule.frequency}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <ActionButton
                          title="Edit"
                          onClick={() => openEditModal(rule)}
                        >
                          <Pencil size={15} />
                        </ActionButton>

                        <ActionButton
                          title={rule.is_active ? 'Pause' : 'Resume'}
                          onClick={() => toggleStatus(rule)}
                        >
                          {rule.is_active
                            ? <Pause size={15} />
                            : <Play size={15} />
                          }
                        </ActionButton>

                        <ActionButton
                          title="Delete"
                          danger
                          onClick={() => deleteRule(rule.id)}
                        >
                          <Trash2 size={15} />
                        </ActionButton>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {!loading && filteredRules.length > 0 && (
            <div className="flex flex-col justify-between gap-2 border-t border-[#EDF2F8] bg-[#F8FBFF] px-4 py-3 text-[10px] font-semibold text-[#8198B1] sm:flex-row sm:items-center sm:px-5">
              <span>
                Showing {filteredRules.length} of {rules.length} recurring rules
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={12} className="text-[#4388CC]" />
                Your financial records
              </span>
            </div>
          )}
        </section>

        {/* Create / Edit Modal */}
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#102A45]/55 p-3 backdrop-blur-sm sm:p-5"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal()
            }}
          >
            <div className="my-auto w-full max-w-xl overflow-hidden rounded-[24px] border border-white/70 bg-white shadow-[0_25px_80px_rgba(13,43,75,.25)]">
              {/* Modal header */}
              <div className="relative overflow-hidden bg-gradient-to-br from-[#173D66] via-[#245C93] to-[#367FC3] px-5 py-5 text-white sm:px-6">
                <div className="pointer-events-none absolute -right-12 -top-24 h-52 w-52 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -right-5 -top-20 h-36 w-36 rounded-full border border-white/10" />

                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                      {editingId ? <Pencil size={19} /> : <Plus size={20} />}
                    </div>

                    <div>
                      <h2 className="text-lg font-black">
                        {editingId ? 'Edit Recurring Rule' : 'New Recurring Rule'}
                      </h2>
                      <p className="mt-1 text-[11px] text-blue-100/80">
                        Set up your regular income or expense.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    aria-label="Close modal"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleSubmit}
                className="max-h-[calc(100dvh-145px)] space-y-4 overflow-y-auto p-5 sm:px-6 sm:py-6"
              >
                <div>
                  <label className="form-label" htmlFor="recurring-title">
                    Transaction Title
                  </label>

                  <input
                    id="recurring-title"
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    placeholder="e.g. House Rent"
                    className="form-input"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="form-label" htmlFor="recurring-amount">
                      Amount (₹)
                    </label>

                    <input
                      id="recurring-amount"
                      name="amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.amount}
                      onChange={updateField}
                      placeholder="5000"
                      className="form-input"
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label" htmlFor="recurring-type">
                      Transaction Type
                    </label>

                    <select
                      id="recurring-type"
                      name="type"
                      value={form.type}
                      onChange={updateField}
                      className="form-input"
                    >
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="form-label" htmlFor="recurring-category">
                    Category
                  </label>

                  <select
                    id="recurring-category"
                    name="category"
                    value={form.category}
                    onChange={updateField}
                    className="form-input"
                    required
                  >
                    {!([...expenseCategories, ...incomeCategories].includes(form.category)) && (
                      <option value={form.category}>
                        {form.category} (existing category)
                      </option>
                    )}

                    {(form.type === 'income'
                      ? incomeCategories
                      : expenseCategories
                    ).map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>

                  <p className="mt-1.5 text-[10px] leading-5 text-[#91A3B8]">
                    Use the same category as your transactions and budgets.
                    Rent is grouped under Bills.
                  </p>
                </div>

                <div>
                  <label className="form-label" htmlFor="recurring-frequency">
                    Frequency
                  </label>

                  <select
                    id="recurring-frequency"
                    name="frequency"
                    value={form.frequency}
                    onChange={updateField}
                    className="form-input"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="form-label" htmlFor="recurring-start">
                      Start Date
                    </label>

                    <input
                      id="recurring-start"
                      name="start_date"
                      type="date"
                      value={form.start_date}
                      onChange={updateField}
                      className="form-input"
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label" htmlFor="recurring-end">
                      End Date (Optional)
                    </label>

                    <input
                      id="recurring-end"
                      name="end_date"
                      type="date"
                      min={form.start_date}
                      value={form.end_date}
                      onChange={updateField}
                      className="form-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label" htmlFor="recurring-description">
                    Description (Optional)
                  </label>

                  <textarea
                    id="recurring-description"
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    placeholder="Add a note about this recurring transaction..."
                    rows={3}
                    className="form-input resize-none"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-col-reverse gap-2 border-t border-[#EDF2F8] pt-4 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="min-h-11 flex-1 rounded-xl border border-[#DFE9F4] bg-white text-sm font-bold text-[#627D98] transition hover:bg-[#F6F9FD] disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#3978D5] to-[#2F69C5] text-sm font-extrabold text-white shadow-[0_8px_18px_rgba(57,120,213,.23)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <RefreshCw size={15} className="animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check size={16} />
                        {editingId ? 'Save Changes' : 'Create Recurring Rule'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .form-label {
          display: block;
          margin-bottom: 7px;
          color: #426483;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .15px;
        }

        .form-input {
          width: 100%;
          min-height: 43px;
          border: 1px solid #DFE9F4;
          border-radius: 11px;
          background: #F8FAFD;
          padding: 10px 12px;
          color: #315575;
          outline: none;
          font-size: 13px;
          font-weight: 600;
          transition: border-color 160ms, box-shadow 160ms, background 160ms;
        }

        .form-input::placeholder {
          color: #A0AFBF;
          font-weight: 400;
        }

        .form-input:focus {
          border-color: #80B4E5;
          background: white;
          box-shadow: 0 0 0 4px rgb(67 136 204 / 10%);
        }

        .form-input option {
          background: white;
          color: #315575;
        }

        textarea.form-input {
          min-height: 85px;
        }
      `}</style>
    </main>
  )
}

/* --------------------------------
   Reusable UI components
--------------------------------- */

function HeroMetric({ label, value, icon, green, red }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/[0.10] p-3.5 backdrop-blur-md sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold text-blue-100/75">
          {label}
        </p>

        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ${
          green ? 'text-[#B7F0D4]' : red ? 'text-[#FFD0D0]' : 'text-blue-100'
        }`}>
          {icon}
        </span>
      </div>

      <p className={`mt-3 break-words text-lg font-black tracking-tight sm:text-xl ${
        green ? 'text-[#B7F0D4]' : red ? 'text-[#FFD0D0]' : 'text-white'
      }`}>
        {value}
      </p>
    </div>
  )
}

function SummaryCard({ title, value, description, icon: Icon, color }) {
  const styles = {
    blue: {
      icon: 'bg-[#EAF3FF] text-[#347BC5]',
      glow: 'bg-[#8DBEF0]/20',
      accent: 'bg-[#4388CC]',
    },
    amber: {
      icon: 'bg-[#FFF6E6] text-[#C18B32]',
      glow: 'bg-[#F5D79A]/25',
      accent: 'bg-[#D6A34A]',
    },
    emerald: {
      icon: 'bg-[#E9F8F0] text-[#26986B]',
      glow: 'bg-[#83D7AE]/20',
      accent: 'bg-[#32AC7A]',
    },
    violet: {
      icon: 'bg-[#F0EDFF] text-[#7869C5]',
      glow: 'bg-[#B6A8F0]/20',
      accent: 'bg-[#8879D2]',
    },
  }

  const style = styles[color]

  return (
    <div className="group relative overflow-hidden rounded-[20px] border border-[#E0EAF5] bg-white p-4 shadow-[0_4px_18px_rgba(34,75,120,0.035)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C9DDF2] hover:shadow-[0_12px_28px_rgba(34,75,120,0.09)] sm:p-5">
      <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full ${style.glow} opacity-60 blur-2xl transition group-hover:opacity-100`} />

      <div className="relative flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#8295AA]">
          {title}
        </p>

        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.icon} transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105`}>
          <Icon size={19} />
        </div>
      </div>

      <p className="relative mt-4 break-words text-xl font-black tracking-tight text-[#1D4269] sm:text-2xl">
        {value}
      </p>

      <p className="relative mt-1.5 text-[10px] leading-5 text-[#9AAABD]">
        {description}
      </p>

      <div className={`absolute bottom-0 left-5 right-5 h-[3px] origin-left scale-x-0 rounded-full ${style.accent} transition-transform duration-300 group-hover:scale-x-100`} />
    </div>
  )
}

function MonthlyCard({ title, amount, icon: Icon, color, description }) {
  const styles = {
    emerald: {
      border: 'border-[#DDEFE5]',
      icon: 'bg-[#E9F8F0] text-[#26986B]',
      amount: 'text-[#23966A]',
      glow: 'bg-[#83D7AE]/15',
    },
    rose: {
      border: 'border-[#F4E0E2]',
      icon: 'bg-[#FFF0F0] text-[#D65F69]',
      amount: 'text-[#D65C68]',
      glow: 'bg-[#F5A9AD]/15',
    },
  }

  const style = styles[color]

  return (
    <div className={`group relative overflow-hidden rounded-[21px] border ${style.border} bg-white p-5 shadow-[0_4px_18px_rgba(34,75,120,0.035)] transition hover:-translate-y-1 hover:shadow-md sm:p-6`}>
      <div className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full ${style.glow} blur-3xl`} />

      <div className="relative flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#8295AA]">
            {title}
          </p>

          <p className={`mt-2 break-words text-2xl font-black tracking-tight sm:text-3xl ${style.amount}`}>
            {currency(amount)}
          </p>

          <p className="mt-2 text-[10px] leading-5 text-[#9AAABD]">
            {description}
          </p>
        </div>

        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${style.icon}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  )
}

function SectionHeading({ icon, title, subtitle, color, count }) {
  const colors = {
    blue: 'bg-[#EAF4FF] text-[#347BC5]',
    violet: 'bg-[#F0EDFF] text-[#7869C5]',
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}>
          {icon}
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-black text-[#244C73]">
            {title}
          </h2>

          <p className="mt-1 truncate text-[10px] text-[#8A9DB3] sm:text-xs">
            {subtitle}
          </p>
        </div>
      </div>

      {count !== undefined && (
        <span className="shrink-0 rounded-full border border-[#DFEAF6] bg-[#F7FAFE] px-2.5 py-1 text-[10px] font-extrabold text-[#6F8EAE]">
          {count}
        </span>
      )}
    </div>
  )
}

function TransactionIcon({ isIncome, small = false }) {
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-xl ${
      small ? 'h-9 w-9' : 'h-11 w-11'
    } ${
      isIncome
        ? 'bg-[#EAF8F1] text-[#23966A]'
        : 'bg-[#FFF0F0] text-[#D65E68]'
    }`}>
      {isIncome
        ? <TrendingUp size={small ? 17 : 19} />
        : <TrendingDown size={small ? 17 : 19} />
      }
    </div>
  )
}

function PaymentBadge({ isPaid, isIncome }) {
  const label = isPaid
    ? isIncome ? 'Received' : 'Paid'
    : 'Pending'

  return (
    <span className={`inline-flex min-w-[75px] items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[10px] font-extrabold ${
      isPaid
        ? 'border border-[#D4F0E2] bg-[#EFFAF4] text-[#25865F]'
        : 'border border-[#F6E6C7] bg-[#FFF8EA] text-[#B58232]'
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${
        isPaid ? 'bg-[#32AD79]' : 'bg-[#D6A34A]'
      }`} />
      {label}
    </span>
  )
}

function Alert({ type, message, onClose }) {
  const isError = type === 'error'

  return (
    <div className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold ${
      isError
        ? 'border-rose-200 bg-rose-50 text-rose-700'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
    }`}>
      <div className="flex min-w-0 items-start gap-2">
        {isError
          ? <AlertCircle size={15} className="mt-0.5 shrink-0" />
          : <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
        }

        <span className="break-words">{message}</span>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss message"
        className="shrink-0 opacity-70 transition hover:opacity-100"
      >
        <X size={15} />
      </button>
    </div>
  )
}

function LoadingState({ text }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4FF] text-[#4388CC]">
        <RefreshCw size={19} className="animate-spin" />
      </div>

      <p className="mt-3 text-xs font-semibold text-[#8196AC]">
        {text}
      </p>
    </div>
  )
}

function EmptyState({ icon, title, description }) {
  return (
    <div className="px-4 py-12 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] border border-[#E2EDF8] bg-gradient-to-br from-[#F0F7FF] to-[#E5F0FC] text-[#6D9BC8]">
        {icon}
      </div>

      <h3 className="mt-4 text-sm font-black text-[#315575]">
        {title}
      </h3>

      <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-[#91A3B8]">
        {description}
      </p>
    </div>
  )
}

function ActionButton({ children, title, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition duration-200 ${
        danger
          ? 'border-[#F0E1E2] bg-white text-[#B98B8E] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
          : 'border-[#DFE9F4] bg-white text-[#8197AD] hover:border-[#BBD6F0] hover:bg-[#EDF5FF] hover:text-[#347BC5]'
      }`}
    >
      {children}
    </button>
  )
}
