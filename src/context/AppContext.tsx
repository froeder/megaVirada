import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_RATES, products, type Rates } from '../lib/finance'
import { fetchOfficialRates, type OfficialRates } from '../lib/bcb'
import { lsGet, lsSet } from '../lib/storage'
import { maxAffordable } from '../lib/cart'

export type Tier = 'sena' | 'quina' | 'quadra'

export const TIERS: { id: Tier; label: string; hits: string; defaultValue: number; estimate: boolean }[] = [
  { id: 'sena', label: 'Sena', hits: '6 acertos', defaultValue: 1_000_000_000, estimate: true },
  { id: 'quina', label: 'Quina', hits: '5 acertos', defaultValue: 65_000, estimate: true },
  { id: 'quadra', label: 'Quadra', hits: '4 acertos', defaultValue: 1_100, estimate: true },
]

export interface CartLine {
  id: string
  name: string
  category: string
  price: number
  qty: number
  /** id do catálogo (foto em /images/catalog/<id>.jpg); ausente em itens personalizados */
  photo?: string
}

interface Persisted {
  tier: Tier
  values: Record<Tier, number>
  people: number
  reservePct: number
  rates: Rates
  cart: CartLine[]
  lockOver: boolean
  /** true quando o usuário editou as taxas à mão (não sobrescrever com as oficiais) */
  ratesManual: boolean
}

export type RatesSource = { status: 'loading' | 'ok' | 'error'; data?: OfficialRates }

const DEFAULTS: Persisted = {
  tier: 'sena',
  values: { sena: 1_000_000_000, quina: 65_000, quadra: 1_100 },
  people: 1,
  reservePct: 0,
  rates: DEFAULT_RATES,
  cart: [],
  lockOver: false,
  ratesManual: false,
}

interface Ctx extends Persisted {
  setTier: (t: Tier) => void
  setValue: (t: Tier, v: number) => void
  setPeople: (n: number) => void
  setReservePct: (n: number) => void
  setRates: (r: Rates) => void
  ratesSource: RatesSource
  /** busca e aplica as taxas oficiais do BCB (descarta ajustes manuais) */
  applyOfficial: () => Promise<void>
  setLockOver: (b: boolean) => void
  /** valor da faixa ÷ pessoas (antes da reserva) */
  share: number
  /** "Seu Saldo Final" */
  balance: number
  spent: number
  remaining: number
  usedPct: number
  /** rendimento mensal líquido (CDI) sobre o saldo / sobre o gasto */
  monthlyCdi: number
  monthlyLost: number
  monthlyLeft: number
  scenario: string
  addToCart: (line: Omit<CartLine, 'qty'>, qty: number) => void
  setQty: (id: string, qty: number) => void
  removeLine: (id: string) => void
  clearCart: () => void
}

const AppCtx = createContext<Ctx | null>(null)
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

const balanceOf = (s: Persisted) => (s.values[s.tier] / clamp(Math.round(s.people) || 1, 1, 100)) * (1 - s.reservePct / 100)
const spentOf = (cart: CartLine[]) => cart.reduce((sum, l) => sum + l.price * l.qty, 0)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(() => {
    const s = lsGet<Partial<Persisted>>('app', {})
    return {
      ...DEFAULTS,
      ...s,
      values: { ...DEFAULTS.values, ...s.values },
      rates: { ...DEFAULT_RATES, ...s.rates },
    }
  })
  useEffect(() => lsSet('app', state), [state])

  const patch = useCallback((p: Partial<Persisted>) => setState((s) => ({ ...s, ...p })), [])

  const [ratesSource, setRatesSource] = useState<RatesSource>({ status: 'loading' })
  const applyData = useCallback((d: OfficialRates, force: boolean) => {
    setRatesSource({ status: 'ok', data: d })
    setState((s) => (force || !s.ratesManual ? { ...s, ratesManual: false, rates: { ...s.rates, cdiAA: d.cdiAA, poupancaAA: d.poupancaAA } } : s))
  }, [])
  const applyOfficial = useCallback(async () => {
    setRatesSource({ status: 'loading' })
    try {
      applyData(await fetchOfficialRates(true), true)
    } catch {
      setRatesSource({ status: 'error' })
    }
  }, [applyData])
  useEffect(() => {
    fetchOfficialRates().then((d) => applyData(d, false)).catch(() => setRatesSource({ status: 'error' }))
  }, [applyData])

  const value = useMemo<Ctx>(() => {
    const raw = state.values[state.tier]
    const people = clamp(Math.round(state.people) || 1, 1, 100)
    const share = raw / people
    const balance = balanceOf(state)
    const spent = spentOf(state.cart)
    const cdi = products(state.rates).find((p) => p.key === 'cdi')!
    const rate = Math.pow(1 + cdi.annual, 1 / 12) - 1
    const tierLabel = TIERS.find((t) => t.id === state.tier)!.label
    return {
      ...state,
      people,
      share,
      balance,
      spent,
      remaining: balance - spent,
      usedPct: balance > 0 ? (spent / balance) * 100 : 0,
      monthlyCdi: balance * rate,
      monthlyLost: spent * rate,
      monthlyLeft: Math.max(0, balance - spent) * rate,
      scenario: `${tierLabel} • ${people === 1 ? 'Sozinho' : `Dividido por ${people} pessoas`}`,
      setTier: (tier) => patch({ tier }),
      setValue: (t, v) => setState((s) => ({ ...s, values: { ...s.values, [t]: Math.max(0, v || 0) } })),
      setPeople: (n) => patch({ people: clamp(Math.round(n) || 1, 1, 100) }),
      setReservePct: (n) => patch({ reservePct: clamp(n || 0, 0, 50) }),
      setRates: (rates) => patch({ rates, ratesManual: true }),
      ratesSource,
      applyOfficial,
      setLockOver: (lockOver) => patch({ lockOver }),
      addToCart: (line, qty) =>
        setState((s) => {
          if (s.lockOver && qty > maxAffordable(line.price, balanceOf(s) - spentOf(s.cart))) return s
          const exists = s.cart.find((l) => l.id === line.id)
          const cart = exists
            ? s.cart.map((l) => (l.id === line.id ? { ...l, qty: l.qty + qty } : l))
            : [...s.cart, { ...line, qty }]
          return { ...s, cart }
        }),
      setQty: (id, qty) =>
        setState((s) => {
          if (qty <= 0) return { ...s, cart: s.cart.filter((l) => l.id !== id) }
          const cart = s.cart.map((l) => {
            if (l.id !== id) return l
            // com a trava, aumentar só até onde o saldo alcança; diminuir é sempre permitido
            const limit = s.lockOver ? l.qty + maxAffordable(l.price, balanceOf(s) - spentOf(s.cart)) : Infinity
            return { ...l, qty: Math.min(qty, limit) }
          })
          return { ...s, cart }
        }),
      removeLine: (id) => setState((s) => ({ ...s, cart: s.cart.filter((l) => l.id !== id) })),
      clearCart: () => patch({ cart: [] }),
    }
  }, [state, patch, ratesSource, applyOfficial])

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp(): Ctx {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp fora do AppProvider')
  return c
}
