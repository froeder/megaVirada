import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { products, yields, type ProductKey } from '../lib/finance'
import { brl, brlCompact } from '../utils/format'

/** Rendimento líquido aproximado do saldo que sobrou depois do carrinho. */
export default function RemainingYield({ compact = false }: { compact?: boolean }) {
  const { remaining, balance, rates } = useApp()
  const [key, setKey] = useState<ProductKey>('cdi')
  const ps = products(rates)
  const p = ps.find((x) => x.key === key)!
  const base = Math.max(0, remaining)
  const y = yields(base, p.annual)
  const full = yields(balance, p.annual)
  const lost = full.month - y.month

  return (
    <div className="rounded-2xl border border-emerald-400/20 bg-ink-900/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-gold-300">Rendimento do que sobrou ({brlCompact(base)})</h3>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Tipo de investimento">
          {ps.map((x) => (
            <button
              key={x.key}
              onClick={() => setKey(x.key)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${key === x.key ? 'border-gold-400 bg-gold-400 text-ink-950' : 'border-emerald-400/20 hover:bg-emerald-400/10'}`}
            >
              {x.label.split(' /')[0]}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-[11px] text-emerald-100/50">{p.detail}</p>
      {remaining <= 0 ? (
        <p className="mt-2 text-sm text-amber-300">Sem saldo sobrando — nada rende.</p>
      ) : (
        <dl className={`mt-3 grid gap-2 text-center ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
          {([['Ano', y.year], ['Mês', y.month], ['Dia', y.day], ['Hora', y.hour]] as const).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-ink-800 py-2">
              <dt className="text-[10px] uppercase tracking-wider text-emerald-200/55">{k}</dt>
              <dd className="text-sm font-extrabold tabular-nums">{brl(v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {lost > 0.005 && <p className="mt-2 text-[11px] text-emerald-100/55">As compras reduziram sua renda mensal em {brl(lost)} neste investimento.</p>}
    </div>
  )
}
