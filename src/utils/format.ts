const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brlFmt0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

export const brl = (v: number) => brlFmt.format(Number.isFinite(v) ? v : 0)
export const brl0 = (v: number) => brlFmt0.format(Number.isFinite(v) ? v : 0)

/** R$ 1,2 mi / R$ 3,4 bi — para espaços curtos. */
export function brlCompact(v: number): string {
  const a = Math.abs(v)
  const f = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  if (a >= 1e9) return `R$ ${f(v / 1e9)} bi`
  if (a >= 1e6) return `R$ ${f(v / 1e6)} mi`
  if (a >= 1e4) return `R$ ${f(v / 1e3)} mil`
  return brl0(v)
}

export const pct = (v: number, digits = 1) =>
  `${v.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: 0 })}%`

export const pad2 = (n: number) => String(n).padStart(2, '0')

export function formatDuration(days: number): string {
  if (!Number.isFinite(days)) return 'para sempre'
  const years = days / 365
  if (years >= 1000) return 'mais de 1.000 anos'
  if (years >= 2) return `${years.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} anos`
  if (days >= 60) return `${Math.round(days / 30)} meses`
  return `${Math.round(days)} dias`
}
