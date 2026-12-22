export interface Rates {
  /** Poupança, % a.a. (isenta de IR) */
  poupancaAA: number
  /** CDI / Selic, % a.a. */
  cdiAA: number
  /** Alíquota de IR sobre o CDI, % */
  irPct: number
  /** LCI/LCA como % do CDI (isenta de IR) */
  lciPctCdi: number
  /** FIIs: dividendos, % a.m. (isento) */
  fiiMes: number
}

export const DEFAULT_RATES: Rates = { poupancaAA: 8.3, cdiAA: 13.65, irPct: 15, lciPctCdi: 90, fiiMes: 0.85 }

export type ProductKey = 'poupanca' | 'cdi' | 'lci' | 'fii'

export interface Product {
  key: ProductKey
  label: string
  detail: string
  /** taxa líquida anual efetiva (fração, ex.: 0.12) */
  annual: number
}

export function products(r: Rates): Product[] {
  return [
    { key: 'poupanca', label: 'Poupança', detail: `${r.poupancaAA}% a.a. • isenta de IR`, annual: r.poupancaAA / 100 },
    {
      key: 'cdi',
      label: 'CDI / Tesouro Selic',
      detail: `100% CDI (${r.cdiAA}% a.a.) • IR ${r.irPct}%`,
      annual: (r.cdiAA / 100) * (1 - r.irPct / 100),
    },
    {
      key: 'lci',
      label: 'LCI / LCA',
      detail: `${r.lciPctCdi}% do CDI • isenta de IR`,
      annual: (r.cdiAA / 100) * (r.lciPctCdi / 100),
    },
    {
      key: 'fii',
      label: 'FIIs / Dividendos',
      detail: `${r.fiiMes}% a.m. • isento de IR`,
      annual: Math.pow(1 + r.fiiMes / 100, 12) - 1,
    },
  ]
}

export interface Yields {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

/** Rendimento líquido aproximado sobre `balance` (juros compostos, 365 dias). */
export function yields(balance: number, annual: number): Yields {
  const m = Math.pow(1 + annual, 1 / 12) - 1
  const d = Math.pow(1 + annual, 1 / 365) - 1
  return {
    year: balance * annual,
    month: balance * m,
    day: balance * d,
    hour: (balance * d) / 24,
    minute: (balance * d) / 1440,
  }
}

export const dailyRate = (annual: number) => Math.pow(1 + annual, 1 / 365) - 1

/** Quantos dias o saldo dura gastando `perDay` por dia, rendendo `annual`. Infinity se nunca zera. */
export function daysUntilBroke(balance: number, perDay: number, annual: number): number {
  if (perDay <= 0) return Infinity
  const d = dailyRate(annual)
  if (balance * d >= perDay) return Infinity
  let b = balance
  const MAX = 365 * 1000
  for (let day = 1; day <= MAX; day++) {
    b = b * (1 + d) - perDay
    if (b <= 0) return day
  }
  return Infinity
}

export function projection(balance: number, rates: Rates, months = 12) {
  const ps = products(rates)
  return Array.from({ length: months + 1 }, (_, m) => {
    const row: Record<string, number> = { mes: m }
    for (const p of ps) row[p.key] = Math.round(balance * Math.pow(1 + p.annual, m / 12) * 100) / 100
    return row
  })
}
